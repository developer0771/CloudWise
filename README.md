# CloudWise

## Project overview

**Problem 2 · CloudWise** | Fundamental Cloud Computing (25VA302) | ABES Engineering College

**Student** Pending · **University roll number** Pending · **Section** Pending · **Assigned variant** Pending

Compare monthly cloud costs, simulate traffic spikes and choose a service and deployment model.

## System parameters

[config.js](config.js) is the source of the fictional ABES rate card. [engine.js](engine.js) reads it for every estimate. The dashboard reads the same configuration from the API.

| Option | Physical capacity | Price |
| --- | ---: | ---: |
| Small VM, 2 vCPU, 4 GB | 100 req/s | ₹4/hour |
| Medium VM, 4 vCPU, 8 GB | 200 req/s | ₹8/hour |
| Large VM, 8 vCPU, 16 GB | 400 req/s | ₹16/hour |
| Reserved VM | Same as selected size | 40% off for all 720 hours |
| PaaS | 150 req/s | ₹6/hour |
| SaaS | Unlimited | ₹150/user/month |
| On-premise | 400 req/s | ₹2,40,000 over 36 months + ₹3,000/month per server |
| Storage | Per GB-month | ₹2 |
| Outbound transfer | Per GB | ₹5 |

- For each of 24 hours, need = max(1, ceil(req/s ÷ (capacity × 0.70))). Repeat the day 30 times. Start warm at midnight. Scale up after one hour, with PaaS adding at most one instance per hour. Release excess immediately.
- An hour below the required count is a target miss. Demand above running count × physical capacity is an SLA breach. Both appear in the hourly details. A target miss alone need not drop traffic.
- Bill actual running hours for dynamic compute. Fixed waste = 100 × (1 − required instance-hours ÷ (24 × peak)). Savings compare dynamic compute with the same capacity kept at peak. Some savings can reflect temporarily insufficient capacity.
- Reserved VMs and on-premise servers cover peak requirements. Assume SaaS and on-premise include storage and transfer. Round components to paise. Other assumptions above are explicit where the brief leaves timing or billing open.
- The mixed plan anticipates demand and prices required hours. Test base counts of zero and each distinct hourly requirement. Between consecutive requirements the cost changes linearly, so an endpoint is optimal. The model can schedule capacity in advance.
- Cash break-even is the first whole month when upfront hardware plus cumulative upkeep costs strictly less than cumulative on-demand bills. No crossover if the cloud bill is at most upkeep. The plot marks the first strictly cheaper month and extends past it. Crossovers beyond the amortisation period are theoretical. Assume steady demand and no replacements. Monthly comparison uses amortisation instead.
- OS access selects IaaS. Otherwise campus-only workloads select PaaS. Otherwise choose SaaS when a suitable subscription costs at most PaaS, and PaaS when cheaper. Campus-only selects private hosting, otherwise public. Compare all five prices even when an option cannot meet the constraints.

## Technical architecture

![CloudWise architecture](docs/architecture.png)

| Layer | Service | Why |
| --- | --- | --- |
| Frontend | Vercel static hosting, PaaS | Delivers HTML, CSS, JS and SVG from one public origin. No VM administration. |
| API | Vercel Functions, serverless PaaS | Node validates JSON and computes estimates independently per request. |
| Persistent storage | Supabase Postgres, managed database (DBaaS/PaaS) | UUID lookups and JSONB keep inputs across restarts. No object store needed. |
| Source and CI | GitHub, SaaS | Public history and automated Node tests. |

The advisor runs on public cloud infrastructure when deployed. Its recommendations describe hypothetical customer workloads. Selecting a private cloud does not move this app or data to campus.

Production refuses to save without Supabase. Only server code uses the database secret. Row-level security and revoked anonymous grants restrict direct table access. URLs give read access to anyone who has them. Use fictional workloads only. Each save creates a fresh UUID. Reads recompute costs using current rates. Browser storage holds recent links for convenience. Local development alone can store files in ignored .local/.

## Proof of zero cost

The public GitHub repository hosts the source and test workflow. The Vercel workspace reports Hobby. The Supabase organisation reports Free and hosts CloudWise in Mumbai. No paid upgrade or card entry was used for this deployment. No external model subscription is needed.

## Scaling to 800 users

Static assets can be cached. Each estimate examines 24 hours and at most 25 candidate bases, independently of user count. Concurrent requests can run on multiple function instances. A burst may exhaust invocation limits or queue at connection admission. Simultaneous saves also compete for database throughput. Keep estimates independent of storage, debounce rapid edits, bound concurrency, rate-limit public writes and cache immutable inputs by ID if load grows.

Local Windows observation with Node 24.19.0: 232 of 800 simultaneous independent connections completed in the first burst. The client reported connection refusals. With 800 estimates queued over 64 keep-alive connections, 800 passed in 832 ms with 823 ms p95 completion from burst start. Run `node scripts/load-local.js` to repeat the pooled check. This exercises loopback estimates only. Cloud limits, independent browsers and database concurrency remain unmeasured.

## Setup and API

Use Node 24. No runtime packages are needed.

```sh
npm test
npm start
```

Open [the planner](http://127.0.0.1:3080). Changes recalculate automatically. Edit the curve or use **Describe your workload**. A small in-browser naive Bayes classifier in [describe.js](public/describe.js) chooses a template. Patterns extract numbers, units and flags. Review the proposed changes because it understands a limited vocabulary. No hosted AI API is called. To export, choose **Export PDF** then **Save as PDF** in the browser print dialog.

For cloud storage use [schema.sql](schema.sql) and the [deployment guide](docs/DEPLOY.md). For local configuration copy [.env.example](.env.example) to .env. ROLL_NO preserves leading zeros. COMMIT_SHA is a local fallback for VERCEL_GIT_COMMIT_SHA. SUPABASE_URL is the project origin. SUPABASE_SERVICE_ROLE_KEY holds a server secret. PORT defaults to 3080. Production mode disables disk persistence.

| Method and path | Input | Successful result |
| --- | --- | --- |
| GET /health or /api/health | None | roll_no, problem 2, commit and storage configuration mode |
| GET /api/rates | None | Public simulation parameters |
| POST /api/estimate | Workload JSON | Recommendation, all five costs, two simulations, mix and break-even |
| POST /api/scenarios | Same JSON | 201 with id and relative url |
| GET /api/scenarios/{id} | Lowercase UUID | workload and recalculated result |
| GET /scenario/{id} | Shared URL | Planner loading the saved inputs |

Example POST body for **application/json** (16 KiB maximum)

```json
{"name":"Lab","users":10,"size":"Small","storage":10,"out":5,"os":false,"campus":false,"traffic":[70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70,70]}
```

Use 1–1,000,000 whole users, non-negative storage and out in GB, 24 non-negative req/s numbers starting at midnight, and boolean os and campus. Numeric fields are capped at 1,000,000. Optional name defaults to Untitled (1–70 characters). Optional size defaults to Small, with Medium and Large also valid.

The example returns SaaS and Public. The five rows total ₹2,925, ₹1,773, ₹4,365, ₹1,500 and ₹9,666.67 respectively. Each row has label, compute, storage, transfer and total. vm and paas contain needed and active arrays, peak, breaches and misses (zero-based hours), fixed, waste (%), savings and compute. mix contains base, peakExtra, compute and total. ownership reports servers, upfront and monthly upkeep. breakEven is a month or null.

Errors return an error string with 400 for invalid data, 404 for unknown routes or IDs, 413 for large requests, 415 for wrong content type or 503 when storage is unavailable.

## Important links

- [Live planner](https://cloudwise-psi.vercel.app/) · [Health](https://cloudwise-psi.vercel.app/health) · [Public GitHub repository](https://github.com/developer0771/CloudWise)
- [Drive demo · 2 min 26 s](https://drive.google.com/file/d/1L0UHMfLFRXLSYZOfrCo5mrTU2QENMJq0/view?usp=drivesdk) · Anyone with the link can view. The recording shows the live build before personalisation.
- [Captioned MP4 backup](docs/CloudWise-demo.mp4) · [Diagram](docs/architecture.png) · [Editable diagram](docs/architecture.html)
- [100-mark audit](docs/AUDIT.md) · [Deployment and submission](docs/DEPLOY.md) · [Viva practice](docs/VIVA.md)

## Declaration

OpenAI ChatGPT/Codex generated and revised the starter code, application features, tests, interface, deployment files, documentation, diagram and captioned demo. The app also uses a small local classifier for text suggestions. Record any other tools and your actual contributions. The student must review the work, verify compliance with individual assessment rules and make only an accurate originality declaration. Personal variant implementation is pending the assigned rule.

