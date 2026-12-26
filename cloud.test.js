import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
process.env.NODE_ENV = 'production'
process.env.VERCEL_GIT_COMMIT_SHA = 'test-sha'
process.env.ROLL_NO = '00123'
process.env.SUPABASE_URL = 'https://example.invalid'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_mock'
const { handle } = await import('./handler.js')
const input = {
  name: 'Demo',
  users: 3,
  storage: 0,
  out: 1,
  traffic: Array(24).fill(0),
  os: false,
  campus: false,
}

test('Supabase request, read after module reload and graceful outage with mock transport', async (t) => {
  const real = global.fetch
  const server = createServer(handle)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    global.fetch = real
    server.close()
  })
  const origin = 'http://127.0.0.1:' + server.address().port
  let record
  global.fetch = async (url, init) => {
    assert.equal(init.headers.apikey, 'sb_secret_mock')
    assert.equal(init.headers.Authorization, undefined)
    if (init.method === 'POST') {
      assert.equal(url, 'https://example.invalid/rest/v1/scenarios')
      record = JSON.parse(init.body)
      return new Response(null, { status: 201 })
    }
    assert.ok(url.endsWith('?select=workload&id=eq.' + record.id))
    return Response.json([record])
  }
  const health = await (await real(origin + '/health')).json()
  assert.deepEqual(health, {
    roll_no: '00123',
    commit: 'test-sha',
    problem: 2,
    storage: 'supabase',
  })
  const res = await real(origin + '/api/scenarios', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, extra: 'ignored' }),
  })
  assert.equal(res.status, 201)
  const { id } = await res.json()
  const { handle: again } = await import('./handler.js?restart')
  server.removeListener('request', handle).on('request', again)
  const path = origin + '/api/scenarios/' + id
  assert.deepEqual((await (await real(path)).json()).workload, input)
  global.fetch = async () => new Response(null, { status: 403 })
  assert.equal((await real(path)).status, 503)
})
test('production cannot fall back to local disk', async () => {
  delete process.env.SUPABASE_URL
  delete process.env.SUPABASE_SERVICE_ROLE_KEY
  const { handle: unconfigured } = await import('./handler.js?offline')
  let status
  await unconfigured(
    Object.assign([], {
      url: '/api/scenarios',
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: input,
    }),
    {
      writeHead(s) {
        status = s
      },
      end() {},
    },
  )
  assert.equal(status, 503)
})
test('malformed, oversized and wrong content types', async () => {
  for (const [payload, type, expected] of [
    ['{', 'application/json', 400],
    [' '.repeat(16385), 'application/json', 413],
    ['{}', 'text/plain', 415],
  ]) {
    let status
    await handle(
      Object.assign([Buffer.from(payload)], {
        method: 'POST',
        url: '/api/estimate',
        headers: { 'content-type': type },
      }),
      {
        writeHead(s) {
          status = s
        },
        end() {},
      },
    )
    assert.equal(status, expected)
  }
})
