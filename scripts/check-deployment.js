import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { estimate } from '../engine.js'

const [url, roll, previous] = process.argv.slice(2)
if (!url || !roll)
  throw Error(
    'Use npm run verify -- https://your-project.example ROLL_NO [saved-id]',
  )
const { origin, protocol } = new URL(url)
assert.equal(protocol, 'https:')
const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim()
async function get(path, body) {
  const response = await fetch(origin + path, {
    signal: AbortSignal.timeout(30000),
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}),
  })
  assert.equal(
    response.status,
    body && path === '/api/scenarios' ? 201 : 200,
    path + ' failed with ' + response.status,
  )
  return response.headers.get('content-type')?.includes('application/json')
    ? response.json()
    : response.text()
}
assert.match(await get('/'), /CloudWise/)
const health = await get('/health')
assert.equal(health.roll_no, roll)
assert.equal(health.problem, 2)
assert.equal(health.storage, 'supabase')
assert.equal(health.commit, commit)
assert.equal((await get('/api/rates')).target, 0.7)
const input = {
  name: 'Persistence check',
  users: 80,
  storage: 10,
  out: 5,
  traffic: Array(24).fill(70),
  size: 'Small',
  os: false,
  campus: false,
}
assert.deepEqual(await get('/api/estimate', input), estimate(input))
const id = previous || (await get('/api/scenarios', input)).id
assert.match(id, /^[a-f0-9-]{36}$/)
assert.match(await get('/scenario/' + id), /CloudWise/)
const saved = await get('/api/scenarios/' + id)
assert.deepEqual(saved.workload, input)
assert.deepEqual(saved.result, estimate(input))
console.log('Passed. Repeat with this ID after a pre-deadline redeploy:', id)
