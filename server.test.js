import test from 'node:test'
import assert from 'node:assert/strict'
import { unlink } from 'node:fs/promises'
process.env.NODE_ENV = 'test'
for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RENDER'])
  delete process.env[key]
const { handle } = await import('./handler.js')
async function request(url, body, expected = 200) {
  const req = Object.assign(body ? [Buffer.from(JSON.stringify(body))] : [], {
    url,
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
  })
  let status, result
  await handle(req, {
    writeHead(code) {
      status = code
    },
    end(data) {
      result = data
    },
  })
  assert.equal(status, expected)
  return url.startsWith('/api') || url === '/health'
    ? JSON.parse(result)
    : result
}
test('health, validation, save, share and reload two distinct scenarios', async (t) => {
  assert.equal((await request('/health')).problem, 2)
  await request('/api/estimate', {}, 400)
  const totals = []
  for (const users of [10, 20]) {
    const data = {
      name: 'Case ' + users,
      users,
      storage: 10,
      out: 5,
      traffic: Array(24).fill(70),
      os: false,
      campus: false,
    }
    const estimate = await request('/api/estimate', data)
    const { id, url } = await request('/api/scenarios', data, 201)
    t.after(() => unlink('.local/' + id + '.json'))
    assert.match(await request(url), /CloudWise/)
    const saved = await request('/api/scenarios/' + id)
    assert.deepEqual(saved.workload, data)
    assert.deepEqual(saved.result, estimate)
    totals.push(saved.result.rows[3].total)
  }
  assert.deepEqual(totals, [1500, 3000])
})
