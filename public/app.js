import { describe } from './describe.js'
const $ = (id) => document.getElementById(id)
const cash = (n) =>
  '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
const hour = (n) => String(n).padStart(2, '0') + ':00'
const templates = [
  [
    8, 5, 4, 4, 6, 10, 30, 80, 220, 360, 290, 255, 190, 155, 210, 280, 180, 105,
    90, 55, 45, 32, 22, 12,
  ],
  [
    45, 20, 8, 5, 5, 15, 25, 40, 80, 110, 85, 150, 360, 440, 230, 100, 80, 110,
    260, 520, 610, 440, 165, 70,
  ],
  Array(24).fill(70),
]
const icons = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  compare: 'M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  save: 'M4 3h12l5 5v13H4zM8 3v6h7V3M8 21v-7h9v7',
  sliders:
    'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h4m4 0h10M8 4h4v4H8zM13 10h4v4h-4zM7 16h4v4H7z',
  spark: 'M10 4Q11 12 19 13 11 14 10 22 9 14 1 13 9 12 10 4ZM19 2v6m-3-3h6',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  pen: 'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  cloud: 'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9z',
  wallet: 'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v13q0 2 2 2h15V8M21 12h-6v5h6z',
  pulse: 'M2 13h5l4-10 4 18 3-8h4',
}
for (const el of document.querySelectorAll('[data-i]'))
  el.insertAdjacentHTML(
    'afterbegin',
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      icons[el.dataset.i] +
      '"/></svg>',
  )
let traffic = templates[0],
  rates,
  result,
  ticket = 0,
  saved = [],
  storageMode
async function api(path, body) {
  const res = await fetch(
    path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw Error(data.error || 'Request failed')
  return data
}
function row(table, values, head = false) {
  const tr = table.insertRow()
  for (const value of values) {
    const cell = document.createElement(head ? 'th' : 'td')
    cell.textContent = value
    tr.append(cell)
  }
  return tr
}
function table(id, head, rows) {
  const t = document.createElement('table')
  row(t, head, true)
  for (const values of rows) row(t, values)
  $(id).replaceChildren(t)
}
function profile(index, custom) {
  $('template').selectedIndex = index
  $('template').dataset.applied = index
  traffic = custom || templates[index]
  $('bars').replaceChildren(
    ...traffic.map((v, i) => {
      const bar = document.createElement('i')
      bar.style.height = (100 * v) / Math.max(1, ...traffic) + '%'
      bar.title = hour(i) + ' · ' + v + ' req/s'
      return bar
    }),
  )
}
function read() {
  if (!$('name').value.trim()) throw Error('Enter a scenario name.')
  if (!$('users').checkValidity())
    throw Error('Users must be a whole number from 1 to 1,000,000.')
  for (const [field, label] of [
    ['storage', 'Storage'],
    ['out', 'Data out'],
  ]) {
    if (!$(field).checkValidity())
      throw Error(label + ' must be between 0 and 1,000,000 GB.')
  }
  return {
    name: $('name').value.trim(),
    users: $('users').valueAsNumber,
    storage: $('storage').valueAsNumber,
    out: $('out').valueAsNumber,
    size: $('size').value,
    os: $('os').checked,
    campus: $('campus').checked,
    traffic,
  }
}
function apply(values) {
  for (const [key, v] of Object.entries(values)) {
    if (key === 'template') profile(v)
    else if (key === 'traffic') profile(3, v)
    else if (key === 'rps') profile(3, Array(24).fill(v))
    else if (['name', 'users', 'storage', 'out', 'size'].includes(key))
      $(key).value = v
    else if (['os', 'campus'].includes(key)) $(key).checked = v
  }
}
// Both charts use numeric data only. Scenario names always use textContent.
function plot(
  id,
  a,
  b,
  peak,
  step,
  breaches = [],
  horizon = 24,
  crossover = null,
) {
  const end = horizon
  const x = (i) => 62 + (i * 628) / end,
    y = (v) => 172 - (150 * v) / peak
  const label = (i, j, t) =>
    '<text x="' + i + '" y="' + j + '" text-anchor="middle">' + t + '</text>'
  let svg =
    '<svg class="plot" viewBox="0 0 716 207" role="img" aria-label="' +
    (step
      ? 'Hourly instances needed, running and fixed peak'
      : 'Cumulative costs in rupees by month') +
    '">'
  const count = step && peak <= 6 ? peak : 4
  for (let i = 0; i <= count; i++) {
    const v = step ? Math.round((i * peak) / count) : (i * peak) / count
    svg +=
      '<path stroke="#e3e9f3" d="M62 ' +
      y(v) +
      'H690"/>' +
      label(
        27,
        y(v) + 4,
        step
          ? v
          : new Intl.NumberFormat('en', {
              notation: 'compact',
              maximumFractionDigits: 1,
            }).format(v),
      )
  }
  const ticks = end > 999 ? 3 : 6
  for (let i = 0; i <= ticks; i++) {
    const pos = Math.round((i * end) / ticks)
    const month = new Intl.NumberFormat('en', { notation: 'compact' }).format(
      pos,
    )
    svg += label(x(pos), 198, step ? hour(pos) : 'M' + month)
  }
  if (step)
    svg +=
      '<path stroke="#8190aa" stroke-width="2" stroke-dasharray="6 5" d="M62 22H690"/>'
  for (const [index, series] of [a, b].entries()) {
    let d = 'M62 ' + y(series[0])
    series.forEach((v, i) => {
      d += step ? 'V' + y(v) + 'H' + x(i + 1) : 'L' + x(i * end) + ' ' + y(v)
    })
    if (!index && step) svg += '<path d="' + d + 'V172H62Z" fill="#315cff13"/>'
    svg +=
      '<path d="' +
      d +
      '" fill="none" stroke="' +
      (index ? '#0aad91' : '#315dfa') +
      '" stroke-width="' +
      (index ? 3 : 4) +
      '" ' +
      (step && index ? 'stroke-dasharray="7 4"' : '') +
      '/>'
  }
  if (crossover) {
    const cx = x(crossover)
    const cy = y(b[0] + ((b[1] - b[0]) * crossover) / end)
    svg +=
      '<path d="M' + cx + ' 20V172" stroke="#7951c9" stroke-dasharray="4 3"/>'
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="#7951c9"/>'
    svg += label(Math.max(135, Math.min(630, cx)), 13, 'Month ' + crossover)
  }
  for (const h of breaches)
    svg +=
      '<circle r="4" fill="#ec6538" cx="' +
      x(h + 0.5) +
      '" cy="' +
      y(b[h]) +
      '"/>'
  if (step)
    a.forEach(
      (v, h) =>
        (svg +=
          '<rect x="' +
          x(h) +
          '" y="12" width="26" height="162" fill="transparent"><title>' +
          hour(h) +
          ' · ' +
          v +
          ' needed · ' +
          b[h] +
          ' running</title></rect>'),
    )
  $(id).innerHTML = svg + '</svg>'
}
function simulate() {
  if (!result) return
  const key = $('simulation').value
  const { needed, active, peak, waste, savings, breaches, misses } = result[key]
  const cap = (key === 'vm' ? rates.sizes[$('size').value] : rates.paas)[0]
  $('metrics').replaceChildren()
  for (const [label, n] of [
    ['Peak instances', peak],
    ['Fixed waste', waste + '%'],
    ['Monthly savings', cash(savings)],
    ['SLA breaches', breaches.length + ' h'],
  ]) {
    const box = document.createElement('div'),
      num = document.createElement('strong')
    if (label === 'SLA breaches' && breaches.length) box.className = 'warning'
    num.textContent = n
    box.append(label, num)
    $('metrics').append(box)
  }
  plot('chart', needed, active, peak, true, breaches)
  $('alerts').textContent =
    (breaches.length
      ? 'SLA breaches at ' + breaches.map(hour).join(', ')
      : 'No SLA breaches') +
    '. Target misses at ' +
    (misses.map(hour).join(', ') || 'no hours') +
    '. Fixed compute ' +
    cash(result[key].fixed) +
    ' vs running compute ' +
    cash(result[key].compute) +
    '. Savings include shortfalls.'
  table(
    'hourly',
    ['Hour', 'Req/s', 'Needed', 'Running', 'Capacity', 'Status'],
    needed.map((n, h) => [
      hour(h),
      traffic[h],
      n,
      active[h],
      active[h] * cap,
      breaches.includes(h)
        ? 'SLA breach'
        : misses.includes(h)
          ? 'Target miss'
          : 'OK',
    ]),
  )
}
function draw(data) {
  result = data
  let printed = $('printed')
  if (!printed) {
    printed = document.createElement('p')
    printed.id = 'printed'
    $('inputs').after(printed)
  }
  const w = read()
  printed.textContent =
    w.name +
    ' · ' +
    w.users +
    ' users · ' +
    w.size +
    ' VM · ' +
    w.storage +
    ' GB storage · ' +
    w.out +
    ' GB out · OS access ' +
    (w.os ? 'required' : 'optional') +
    ' · Campus only ' +
    (w.campus ? 'yes' : 'no') +
    '. Hourly req/s from midnight — ' +
    traffic.join(', ')
  const { service, deployment, reason, rows, mix, breakEven, ownership } = data
  $('model').textContent = service
  $('deployment').lastChild.textContent = deployment + ' cloud'
  $('reason').textContent = reason
  $('costs').replaceChildren()
  const min = Math.min(...rows.map((x) => x.total)),
    max = Math.max(...rows.map((x) => x.total))
  for (const x of rows) {
    const tr = row($('costs'), [
      x.label,
      ...[x.compute, x.storage, x.transfer, x.total].map(cash),
    ])
    const bar = document.createElement('em'),
      fill = document.createElement('i'),
      total = document.createElement('span')
    fill.style.width = (100 * x.total) / max + '%'
    bar.append(fill)
    total.textContent = cash(x.total)
    tr.lastChild.replaceChildren(bar, total)
    if (x.total === min) tr.className = 'best'
  }
  $('note').textContent =
    'Green shows the lowest price before requirements. SaaS and on-premise include storage and transfer.'
  simulate()
  $('mix').textContent =
    'Reserve ' +
    mix.base +
    (mix.base === 1 ? ' VM' : ' VMs') +
    ' and schedule up to ' +
    mix.peakExtra +
    ' extra on demand. Planned compute costs ' +
    cash(mix.compute) +
    ' per month, or ' +
    cash(mix.total) +
    ' with storage and transfer. This plan anticipates peaks.'
  const { upfront, monthly, servers } = ownership
  $('payback').textContent =
    (breakEven
      ? 'On-premise becomes cheaper in month ' + breakEven + '.'
      : 'On-premise never becomes cheaper.') +
    ' Buying ' +
    servers +
    (servers === 1 ? ' server' : ' servers') +
    ' costs ' +
    cash(upfront) +
    ' plus ' +
    cash(monthly) +
    ' each month.'
  // Both cash flows are linear. Two endpoints suffice even for very late crossovers.
  const end = Math.max(rates.months, Math.ceil((breakEven || 0) * 1.25))
  const cloud = [0, end * rows[0].total]
  const own = [upfront, upfront + end * monthly]
  plot(
    'lines',
    cloud,
    own,
    Math.max(cloud[1], own[1]),
    false,
    [],
    end,
    breakEven,
  )
  $('projection').textContent =
    'Month ' +
    end +
    ' · ' +
    cash(cloud[1]) +
    ' cloud vs ' +
    cash(own[1]) +
    ' on-premise. Constant demand, no replacement.' +
    (breakEven > rates.months
      ? ' This theoretical crossover exceeds the hardware amortisation period.'
      : '')
  $('report').hidden = false
}
async function refresh() {
  const id = ++ticket
  $('notice').textContent = ''
  try {
    const input = read()
    const data = await api('/api/estimate', input)
    if (id !== ticket) return
    draw(data)
    return input
  } catch (e) {
    if (id === ticket) {
      $('notice').textContent = e.message
      $('report').hidden = true
    }
  }
}
$('inputs').oninput = (e) => {
  if (e.target.id !== 'template') refresh()
}
$('inputs').onsubmit = (e) => {
  e.preventDefault()
  refresh()
}
$('inputs').onreset = () =>
  setTimeout(() => {
    profile(0)
    refresh()
  })
$('simulation').onchange = simulate
for (const dialog of document.querySelectorAll('dialog'))
  dialog.querySelector('button').onclick = () => dialog.close()
function edit() {
  $('traffic').value = traffic.join(', ')
  $('curve').querySelector('p[role]').textContent = ''
  $('curve').showModal()
}
$('edit').onclick = edit
$('template').onchange = (e) => {
  const i = e.target.selectedIndex
  if (i === 3) {
    e.target.selectedIndex = Number(e.target.dataset.applied)
    edit()
    return
  }
  profile(i)
  $('name').value = e.target.value
  refresh()
}
$('apply').onclick = () => {
  const parts = $('traffic')
    .value.trim()
    .split(/\s*,\s*|\s+/)
  if (
    parts.length !== 24 ||
    parts.some((x) => !/^\d+(?:\.\d+)?$/.test(x) || Number(x) > 1e6)
  ) {
    $('curve').querySelector('p[role]').textContent =
      'Use exactly 24 numbers between 0 and 1,000,000.'
    return
  }
  profile(3, parts.map(Number))
  $('curve').close()
  refresh()
}
function preview() {
  const changes = describe($('prompt').value)
  const labels = Object.entries(changes).map(
    ([key, v]) =>
      key + ' → ' + (key === 'template' ? $('template').options[v].text : v),
  )
  $('preview').textContent = labels.length
    ? labels.join(' · ') + '. Other fields stay unchanged.'
    : 'No supported details found.'
  $('fill').disabled = !labels.length
  return changes
}
$('describe').onclick = () => {
  preview()
  $('smart').showModal()
}
$('prompt').oninput = preview
$('fill').onclick = () => {
  apply(preview())
  $('smart').close()
  refresh()
}
$('print').onclick = async () => {
  if (await refresh()) window.print()
}
function options() {
  for (const [i, key] of ['pickA', 'pickB'].entries()) {
    const pick = $(key),
      field = $(i ? 'second' : 'first')
    pick.replaceChildren(
      new Option('Choose a saved scenario', ''),
      ...saved.map(
        ([name, url]) =>
          new Option(name + ' · ' + url.split('/').pop().slice(0, 6), url),
      ),
    )
    pick.value = saved[i]?.[1] || ''
    field.value = pick.value
    pick.onchange = () => {
      field.value = pick.value
      $('comparison').replaceChildren()
    }
    field.oninput = () => {
      pick.value = ''
      $('comparison').replaceChildren()
    }
  }
}
function remember(name, url) {
  saved = [[name, url], ...saved.filter((x) => x[1] !== url)].slice(0, 50)
  try {
    localStorage.setItem('saved', JSON.stringify(saved))
  } catch {}
  options()
}
$('save').onclick = async () => {
  $('save').disabled = true
  try {
    const input = await refresh()
    if (!input) return
    const { url } = await api('/api/scenarios', input)
    $('url').value = location.origin + url
    remember(input.name, $('url').value)
    $('privacy').textContent =
      storageMode === 'local'
        ? 'Local preview. This link works only on this server.'
        : 'Anyone with this link can view the scenario.'
    $('copied').textContent = ''
    $('shared').showModal()
  } catch (e) {
    $('notice').textContent = e.message
  } finally {
    $('save').disabled = false
  }
}
$('copy').onclick = async () => {
  $('url').select()
  try {
    await navigator.clipboard.writeText($('url').value)
    $('copied').textContent = 'Copied'
  } catch {
    $('copied').textContent = 'Copy the selected URL manually.'
  }
}
function load(url) {
  const id = url.trim().split(/[?#]/)[0].replace(/\/$/, '').split('/').pop()
  if (!/^[0-9a-f-]{36}$/.test(id))
    throw Error('Choose or paste two saved scenario links.')
  return api('/api/scenarios/' + id)
}
$('run').onclick = async () => {
  try {
    const [a, b] = await Promise.all(
      ['first', 'second'].map((key) => load($(key).value)),
    )
    const rows = a.result.rows.map((v, i) => {
      const other = b.result.rows[i].total
      return [v.label, cash(v.total), cash(other), cash(other - v.total)]
    })
    for (const [label, fn] of [
      ['Recommendation', (x) => x.result.service + ' · ' + x.result.deployment],
      ['Users', (x) => x.workload.users],
      ['Storage (GB)', (x) => x.workload.storage],
      ['Outbound (GB)', (x) => x.workload.out],
      ['Peak req/s', (x) => Math.max(...x.workload.traffic)],
      ['OS access', (x) => (x.workload.os ? 'Required' : 'Optional')],
      ['Campus only', (x) => (x.workload.campus ? 'Yes' : 'No')],
      ['VM size', (x) => x.workload.size || 'Small'],
      ['Peak VMs', (x) => x.result.vm.peak],
      ['VM breaches', (x) => x.result.vm.breaches.length],
      ['Planned mix', (x) => cash(x.result.mix.total)],
    ])
      rows.push([label, fn(a), fn(b), '—'])
    table(
      'comparison',
      ['Monthly cost', a.workload.name || 'A', b.workload.name || 'B', 'B − A'],
      rows,
    )
  } catch (e) {
    $('comparison').textContent = e.message
  }
}
function navigate() {
  const page = ['#rules', '#compare'].includes(location.hash)
    ? location.hash
    : '#planner'
  for (const a of document.querySelectorAll('nav a:not(.brand)')) {
    a.classList.toggle('current', a.hash === page)
    $(a.hash.slice(1)).hidden = a.hash !== page
  }
  window.scrollTo(0, 0)
}
window.onhashchange = navigate
navigate()
async function init() {
  try {
    const recent = JSON.parse(localStorage.getItem('saved'))
    if (Array.isArray(recent))
      saved = recent.filter((x) => Array.isArray(x) && typeof x[1] === 'string')
  } catch {}
  options()
  profile(0)
  const [health, r] = await Promise.all([api('/health'), api('/api/rates')])
  rates = r
  $('period').textContent = r.days + ' days · INR'
  storageMode = health.storage
  $('status').textContent = {
    supabase: 'Cloud storage',
    local: 'Local preview',
    unconfigured: 'Storage offline',
  }[storageMode]
  $('status').classList.toggle('off', storageMode === 'unconfigured')
  table(
    'rates',
    ['Option', 'Capacity (req/s)', 'Rate'],
    [
      ...Object.entries(r.sizes).map(([name, [cap, cost]]) => [
        name +
          ' · ' +
          r.vmSpecs[name].vcpu +
          ' vCPU, ' +
          r.vmSpecs[name].ramGB +
          ' GB RAM',
        cap,
        cash(cost) + '/hour',
      ]),
      ['PaaS', r.paas[0], cash(r.paas[1]) + '/hour'],
      ['SaaS', 'Unlimited', cash(r.subscription) + '/user/month'],
      [
        'On-premise',
        r.sizes.Large[0],
        cash(r.hardware) +
          ' over ' +
          r.months +
          ' months + ' +
          cash(r.upkeep) +
          '/month',
      ],
    ],
  )
  $('math').textContent =
    'Required instances = max(' +
    r.minimum +
    ', round up(req/s ÷ (capacity × ' +
    r.target +
    '))). Scale-up takes ' +
    r.delay +
    ' hour(s). PaaS adds up to ' +
    r.paasStep +
    ' per hour. Reservations save ' +
    100 * r.reservedDiscount +
    '% for ' +
    24 * r.days +
    ' hours. Storage is ' +
    cash(r.storage) +
    '/GB-month and outbound traffic is ' +
    cash(r.transfer) +
    '/GB.'
  if (location.pathname.startsWith('/scenario/')) {
    const { workload } = await load(location.pathname)
    apply({ name: 'Untitled', size: 'Small', ...workload })
    remember($('name').value, location.origin + location.pathname)
  }
  await refresh()
}
init().catch((e) => {
  $('notice').textContent =
    e.message + ' · Reset the workload or reload to try again.'
})
