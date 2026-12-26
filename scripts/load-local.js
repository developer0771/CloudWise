import { createServer, Agent, request } from 'node:http'
import { handle } from '../handler.js'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'

// Issue all jobs at once but let a bounded connection pool queue excess work.
const server = createServer(handle)
await new Promise((resolve) => server.listen(0, '127.0.0.1', 1024, resolve))
const endpoint = 'http://127.0.0.1:' + server.address().port + '/api/estimate'
const agent = new Agent({ keepAlive: true, maxSockets: 64 })
const start = performance.now()
function submit(i) {
  return new Promise((resolve, reject) => {
    const input = {
      users: i + 1,
      storage: 100,
      out: 50,
      traffic: Array(24).fill(70),
      os: false,
      campus: false,
    }
    const req = request(
      endpoint,
      {
        agent,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let body = ''
        res.on('data', (chunk) => (body += chunk))
        res.on('error', reject)
        res.on('end', () => {
          try {
            assert.equal(res.statusCode, 200)
            assert.equal(JSON.parse(body).rows[3].total, (i + 1) * 150)
            resolve(performance.now() - start)
          } catch (err) {
            reject(err)
          }
        })
      },
    )
    req.on('error', reject)
    req.end(JSON.stringify(input))
  })
}
try {
  const runs = await Promise.allSettled(
    Array.from({ length: 800 }, (_, i) => submit(i)),
  )
  const passed = runs
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value)
    .sort((a, b) => a - b)
  console.log(
    'Local HTTP burst:',
    passed.length,
    '/ 800 passed in',
    Math.round(performance.now() - start),
    'ms. p95 completion',
    Math.round(passed[Math.ceil(0.95 * passed.length) - 1]),
    'ms',
  )
  if (passed.length !== 800)
    throw runs.find((r) => r.status === 'rejected').reason
} finally {
  agent.destroy()
  server.close()
}
