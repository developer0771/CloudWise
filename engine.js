import { rates as r } from './config.js'
const money = (n) => Math.round(n * 100) / 100
const sum = (a) => a.reduce((x, y) => x + y, 0)
const valid = (n) => Number.isFinite(n) && n >= 0 && n <= 1000000
export function estimate(input) {
  const {
    users,
    traffic,
    storage,
    out,
    os,
    campus,
    size = 'Small',
    name = 'Untitled',
  } = input ?? {}
  if (
    !Number.isInteger(users) ||
    !valid(users) ||
    users < 1 ||
    !valid(storage) ||
    !valid(out) ||
    !Array.isArray(traffic) ||
    traffic.length !== 24 ||
    !traffic.every(valid) ||
    typeof os !== 'boolean' ||
    typeof campus !== 'boolean' ||
    typeof size !== 'string' ||
    !Object.hasOwn(r.sizes, size) ||
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 70
  )
    throw new RangeError(
      'Use a name, positive whole users, valid VM size, two flags, GB values and 24 hourly rates. Numbers must be between 0 and 1,000,000.',
    )
  function simulate([capacity, price], step = Infinity) {
    const needed = traffic.map((x) =>
      Math.max(r.minimum, Math.ceil(x / (capacity * r.target))),
    )
    // Start warm. Retain existing capacity when scaling down takes effect immediately.
    const active = []
    for (const [h, n] of needed.entries()) {
      const available = needed[Math.max(0, h - r.delay)]
      active.push(Math.min(n, available, (active[h - 1] ?? n) + step))
    }
    const peak = Math.max(...needed)
    const breaches = traffic.flatMap((v, h) =>
      v > active[h] * capacity ? [h] : [],
    )
    const misses = needed.flatMap((v, h) => (v > active[h] ? [h] : []))
    return {
      needed,
      active,
      peak,
      breaches,
      misses,
      fixed: peak * 24 * price * r.days,
      waste: money(100 * (1 - sum(needed) / (24 * peak))),
      savings: money((peak * 24 - sum(active)) * price * r.days),
      compute: money(sum(active) * price * r.days),
    }
  }
  const vm = simulate(r.sizes[size]),
    paas = simulate(r.paas, r.paasStep)
  const price = r.sizes[size][1],
    hours = r.days * 24
  const fixed = hours * price * (1 - r.reservedDiscount)
  const servers = simulate(r.sizes.Large).peak
  const monthly = servers * r.upkeep
  const rows = []
  function add(label, compute, extras = true) {
    const disk = extras ? money(storage * r.storage) : 0,
      transfer = extras ? money(out * r.transfer) : 0
    rows.push({
      label,
      compute: money(compute),
      storage: disk,
      transfer,
      total: money(money(compute) + disk + transfer),
    })
  }
  add('On-demand IaaS', vm.compute)
  add('Reserved IaaS', vm.peak * fixed)
  add('PaaS', paas.compute)
  add('SaaS', users * r.subscription, false)
  add('On-premise', (servers * r.hardware) / r.months + monthly, false)
  // Objective changes slope only at an hourly demand value.
  const mix = [0, ...new Set(vm.needed)]
    .map((base) => ({
      base,
      compute: money(
        base * fixed +
          sum(vm.needed.map((n) => Math.max(0, n - base))) * price * r.days,
      ),
    }))
    .sort((a, b) => a.compute - b.compute)[0]
  const service = os
    ? 'IaaS'
    : campus
      ? 'PaaS'
      : rows[3].total <= rows[2].total
        ? 'SaaS'
        : 'PaaS'
  const deployment = campus ? 'Private' : 'Public'
  const reason =
    (os
      ? 'OS access requires control of the VM.'
      : campus
        ? 'A managed runtime can stay on campus.'
        : service === 'SaaS'
          ? 'Per-user pricing is no higher than PaaS.'
          : 'Managed compute costs less than per-user billing.') +
    (campus
      ? ' Campus-only data requires a campus-hosted private environment.'
      : ' Data may leave campus, so public hosting is suitable.')
  // Subtract in paise so a cash-flow tie never counts as a cheaper month.
  const deltaPaise = Math.round(rows[0].total * 100) - monthly * 100
  mix.total = money(mix.compute + rows[0].storage + rows[0].transfer)
  mix.peakExtra = vm.peak - mix.base
  const upfront = servers * r.hardware
  return {
    service,
    deployment,
    reason,
    rows,
    vm,
    paas,
    mix,
    ownership: { servers, upfront, monthly },
    breakEven:
      deltaPaise > 0 ? Math.floor((upfront * 100) / deltaPaise) + 1 : null,
  }
}
