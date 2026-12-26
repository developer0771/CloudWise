import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { estimate } from './engine.js'
import { rates } from './config.js'
const env = process.env
const cloud = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
const prod = env.NODE_ENV === 'production' || env.RENDER || env.VERCEL
async function store(id, workload) {
  if (!cloud) {
    if (prod || env.SUPABASE_URL || env.SUPABASE_SERVICE_ROLE_KEY)
      throw Error('Database configuration missing')
    await mkdir('.local', { recursive: true })
    const path = '.local/' + id + '.json'
    if (workload)
      return writeFile(path, JSON.stringify(workload), { flag: 'wx' })
    try {
      return JSON.parse(await readFile(path))
    } catch (e) {
      if (e.code === 'ENOENT') return null
      throw e
    }
  }
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  const response = await fetch(
    env.SUPABASE_URL +
      '/rest/v1/scenarios' +
      (workload ? '' : '?select=workload&id=eq.' + id),
    {
      method: workload ? 'POST' : 'GET',
      signal: AbortSignal.timeout(8000),
      headers: {
        apikey: key,
        ...(key.startsWith('sb_secret_')
          ? {}
          : { Authorization: 'Bearer ' + key }),
        'Content-Type': 'application/json',
      },
      body: workload ? JSON.stringify({ id, workload }) : undefined,
    },
  )
  if (!response.ok) throw Error('Storage unavailable')
  if (!workload) return (await response.json())[0]?.workload
}
const assets = new Map([
  ['/', 'index.html'],
  ['/app.js', 'app.js'],
  ['/describe.js', 'describe.js'],
  ['/style.css', 'style.css'],
  ['/stack.svg', 'stack.svg'],
])
const uuid = '[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}'
export async function handle(req, res) {
  function send(code, data, type = 'application/json') {
    res.writeHead(code, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(typeof data === 'string' ? data : JSON.stringify(data))
  }
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    if (req.method === 'GET') {
      if (path === '/api/rates') return send(200, rates)
      if (path === '/health' || path === '/api/health')
        return send(200, {
          roll_no: env.ROLL_NO || 'UNSET',
          problem: 2,
          commit:
            env.VERCEL_GIT_COMMIT_SHA ||
            env.RENDER_GIT_COMMIT ||
            env.COMMIT_SHA ||
            'local',
          storage: cloud
            ? 'supabase'
            : prod || env.SUPABASE_URL || env.SUPABASE_SERVICE_ROLE_KEY
              ? 'unconfigured'
              : 'local',
        })
      const match = path.match(new RegExp('^/api/scenarios/(' + uuid + ')$'))
      if (match) {
        const workload = await store(match[1])
        return workload
          ? send(200, { workload, result: estimate(workload) })
          : send(404, { error: 'Scenario not found' })
      }
      const file = new RegExp('^/scenario/' + uuid + '$').test(path)
        ? 'index.html'
        : assets.get(path)
      if (file)
        return send(
          200,
          await readFile('public/' + file, 'utf8'),
          file.endsWith('js')
            ? 'text/javascript'
            : file.endsWith('svg')
              ? 'image/svg+xml'
              : file.endsWith('css')
                ? 'text/css'
                : 'text/html',
        )
    }
    if (
      req.method === 'POST' &&
      ['/api/estimate', '/api/scenarios'].includes(path)
    ) {
      if (req.headers['content-type']?.split(';')[0] !== 'application/json')
        return send(415, { error: 'Expected JSON' })
      const chunks = []
      let bytes = 0
      for await (const c of req) {
        bytes += c.length
        if (bytes > 16384) return send(413, { error: 'Request too large' })
        chunks.push(c)
      }
      // Vercel may already have consumed the stream and parsed the JSON body.
      const raw = bytes
        ? Buffer.concat(chunks).toString()
        : (JSON.stringify(req.body) ?? '')
      if (Buffer.byteLength(raw) > 16384)
        return send(413, { error: 'Request too large' })
      const input = JSON.parse(raw)
      const result = estimate(input)
      if (path === '/api/estimate') return send(200, result)
      const id = randomUUID()
      const { users, traffic, storage, out, os, campus, size, name } = input
      await store(id, { users, traffic, storage, out, os, campus, size, name })
      return send(201, { id, url: '/scenario/' + id })
    }
    send(404, { error: 'Unknown route' })
  } catch (e) {
    if (e instanceof SyntaxError || e instanceof RangeError)
      return send(400, {
        error: e instanceof SyntaxError ? 'Invalid JSON' : e.message,
      })
    send(503, { error: 'Unable to access storage. Check database settings.' })
  }
}
