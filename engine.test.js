import test from 'node:test'
import assert from 'node:assert/strict'
import { estimate } from './engine.js'
const sample = {
  users: 10,
  storage: 10,
  out: 5,
  traffic: Array(24).fill(70),
  os: false,
  campus: false,
}
test('30 day costs, transfer and storage', () => {
  const result = estimate(sample)
  assert.deepEqual(
    result.rows.map((x) => x.total),
    [2925, 1773, 4365, 1500, 9666.67],
  )
  assert.equal(result.mix.base, 1)
  assert.equal(result.service, 'SaaS')
})
test('idle still bills one VM', () =>
  assert.equal(
    estimate({ ...sample, traffic: Array(24).fill(0) }).vm.compute,
    2880,
  ))
test('a target miss is distinct from a physical breach', () => {
  const traffic = [70, 71, 201, 201, ...Array(20).fill(0)]
  const { vm } = estimate({ ...sample, traffic })
  assert.deepEqual(vm.needed.slice(0, 5), [1, 2, 3, 3, 1])
  assert.deepEqual(vm.active.slice(0, 5), [1, 1, 2, 3, 1])
  assert.deepEqual(vm.breaches, [2])
  assert.deepEqual(vm.misses, [1, 2])
})
test('private VM rules', () => {
  const result = estimate({ ...sample, campus: true, os: true })
  assert.equal(result.deployment, 'Private')
  assert.equal(result.service, 'IaaS')
})
test('reject invalid data', () => {
  for (const patch of [
    { users: 0 },
    { out: -1 },
    { traffic: [1] },
    { size: 'constructor' },
    { os: 1 },
    { traffic: Array(24).fill(null) },
  ])
    assert.throws(() => estimate({ ...sample, ...patch }), RangeError)
})
