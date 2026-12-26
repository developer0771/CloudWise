import test from 'node:test'
import assert from 'node:assert/strict'
import { estimate } from './engine.js'
import { describe } from './public/describe.js'
import { rates } from './config.js'

const input = {
  users: 100,
  traffic: Array(24).fill(70),
  storage: 0,
  out: 0,
  campus: false,
  os: false,
}
test('PaaS reaches a five-instance spike one step at a time', () => {
  const { paas } = estimate({ ...input, traffic: [0, ...Array(23).fill(520)] })
  assert.deepEqual(paas.active.slice(0, 6), [1, 1, 2, 3, 4, 5])
  assert.deepEqual(paas.breaches, [1, 2, 3])
  assert.deepEqual(paas.misses, [1, 2, 3, 4])
  assert.equal(paas.compute + paas.savings, paas.fixed)
})
test('target boundaries, fixed waste and immediate scale-down', () => {
  for (const [size, [capacity]] of Object.entries(rates.sizes)) {
    const edge = capacity * rates.target
    const { vm } = estimate({
      ...input,
      size,
      traffic: [edge, edge + 1, edge + 1, ...Array(21).fill(0)],
    })
    assert.deepEqual(vm.active.slice(0, 4), [1, 1, 2, 1])
    assert.equal(vm.waste, 45.83)
    assert.equal(vm.breaches.length, 0)
  }
})
test('recommendation priority, tie and subscription assumptions', () => {
  assert.equal(estimate(input).service, 'PaaS')
  assert.equal(estimate({ ...input, campus: true, users: 1 }).service, 'PaaS')
  assert.equal(estimate({ ...input, users: 30, storage: 90 }).service, 'SaaS')
  assert.equal(estimate({ ...input, os: true }).service, 'IaaS')
})
test('strict cash crossover excludes equal month', () => {
  assert.equal(estimate(input).breakEven, null)
  assert.equal(estimate({ ...input, storage: 3060 }).breakEven, 41)
})
test('planned mix agrees with exhaustive search across several curves', () => {
  for (let j = 0; j < 24; j++) {
    const { vm, mix } = estimate({
      ...input,
      traffic: Array.from({ length: 24 }, (_, i) => (i < j ? 480 : 71)),
    })
    const totals = Array.from(
      { length: vm.peak + 1 },
      (_, n) =>
        1728 * n + 120 * vm.needed.reduce((s, x) => s + Math.max(0, x - n), 0),
    )
    assert.equal(mix.compute, Math.min(...totals))
  }
})
test('text suggestions extract units, flags and profiles and abstain on unknown input', () => {
  assert.deepEqual(
    describe(
      'Food delivery for 1,200 users, 80 GB storage, 20 GB data out, requires OS access',
    ),
    { users: 1200, storage: 80, out: 20, os: true, template: 1 },
  )
  assert.deepEqual(describe('constant 10 rps, no OS access, on-campus'), {
    rps: 10,
    os: false,
    campus: true,
  })
  assert.deepEqual(describe('unknown'), {})
})
