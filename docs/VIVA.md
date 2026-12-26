# Three-minute viva practice

## Walkthrough

**0:00–0:35** Open College ERP. Explain the 800 users, hourly request curve and 100 GB storage. PaaS wins against 800 SaaS subscriptions under the managed-service rule. The cheapest raw price in the table can differ from the recommendation.

**0:35–1:05** Save the example. Choose Food delivery and enable OS access and campus-only data. Explain why the result becomes private IaaS. Save and compare. Reopen a URL to show that the ID retrieves inputs from the API.

**1:05–1:45** Edit the curve using the values below and choose PaaS in the simulator.

```text
0,520,520,520,520,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10
```

150 × 0.70 = 105 req/s per target instance. Ceiling of 520 ÷ 105 is five. At hours 1–4 the active counts are 1, 2, 3, 4. Capacity is 150, 300, 450, 600. The first three hours breach the SLA. The fourth exceeds the utilisation target but still serves all requests. The next hour scales down immediately.

**1:45–2:15** Set outbound transfer to 5,000 GB. Show the mixed plan, break-even chart and PDF export. Explain why one figure uses upfront hardware while the monthly comparison spreads that cost over 36 months.

**2:15–3:00** Trace a save through the architecture diagram, show /health and the matching commit, then practise a small rate change.

## Know the code

| File | Explain it aloud |
| --- | --- |
| config.js | Where capacity, target, delay and prices are defined |
| engine.js | Input validation, sizing, delayed active capacity, five rows, recommendation, mix and crossover |
| handler.js | Request limits, health metadata, safe field selection, UUID and storage adapter |
| api/ and vercel.json | Entry points and rewrites for cloud requests |
| local.js | Loopback development server |
| schema.sql | UUID primary key, workload JSONB, server permissions and row-level security |
| public/app.js | Form input, stale response protection, charts, sharing, compare and print |
| public/describe.js | Token counts and smoothed class scores choose the closest template. Rules extract quantities. Unrecognised text can leave fields unchanged. |
| *.test.js | Boundary tests, HTTP validation, local save/read and mock cloud failure cases |

## Questions to practise

**Why use a ceiling?** A fractional VM cannot serve the remaining demand. A Small VM targets 70 req/s. At 71 req/s two are required even though one can physically serve 100.

**What is measured service?** Charge running instance-hours, GB-months and outbound GB. A continuously running Small VM costs 720 × ₹4 = ₹2,880. Reserving one costs ₹1,728. Its compute break-even is 432 hours, or 60% of the month.

**What is elasticity?** Capacity follows demand in both directions. A delay can leave shortfalls, so savings alone do not prove service quality. A planned mixed deployment can schedule capacity earlier.

**Why check only some reservation counts?** Between demand levels, every extra reservation replaces the same number of on-demand hours. The savings slope changes only at those levels. The tests compare against exhaustive search.

**Why can an idle workload cost money?** A minimum of one instance applies every hour. Storage and transfer are billed independently.

**How do service and deployment models differ?** A service model divides management responsibility. IaaS gives guest OS control, PaaS manages the runtime and SaaS supplies an application. Deployment describes who uses the infrastructure. Public is provider-operated for general customers, private serves one organisation, hybrid links distinct environments and community serves organisations with shared needs.

**Why a database?** Function instances can disappear between requests. The workload survives independently in Postgres. A browser remembers links only. A shared link grants read access, so never use real student data.

**What happens with 800 users?** Distinguish the simulated customer count from 800 visitors to CloudWise itself. Explain the pooled local test, possible admission limits, cold starts, database bottlenecks and free quotas. A successful local run cannot certify production capacity.

**What exactly did AI do?** Describe the generated components truthfully and identify what you personally checked or changed. The in-app classifier is separate from development assistance. Its vocabulary is small and suggestions need review.

## Live change drill

1. Run the tests. For a constant 70 req/s Small workload confirm one instance.
2. Temporarily change target from 0.70 to 0.60 in config.js. Restart the server and reload. The same workload now needs two instances, and on-demand compute doubles to ₹5,760. Show the config-driven rule text.
3. Explain why fixed examples for 70% would fail under the experimental setting. Restore 0.70, restart and rerun tests. Keep the assigned constants in the submitted build.
4. Try a second exercise without code changes. Enter 23 values, a negative rate and then a valid 24-hour workload. Explain both client and API validation.

