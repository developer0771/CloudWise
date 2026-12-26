# CloudWise submission audit · 26 December 2026

This checklist maps the 100 available marks to evidence. Only the evaluator can award points. Personal information and the assigned variant are deliberately pending.

| Criterion | Marks | Evidence and remaining risk |
| --- | ---: | --- |
| Live deployment | 15 | [Production](https://cloudwise-psi.vercel.app/) and [health](https://cloudwise-psi.vercel.app/health) respond publicly. Verify the final roll number and SHA after personalisation. Keep the site live for seven days after the deadline. |
| Cloud architecture and concepts | 20 | [Diagram](architecture.png), managed Postgres, Vercel static assets and stateless functions. Production has no disk fallback. Credentials are server-side. The browser stores only recent links. The README distinguishes simulated deployment choices from actual hosting. |
| Functionality and hidden tests | 20 | All seven base requirements exercised. The assigned variant and evaluator-only tests remain unknown. See checks below. |
| Code quality and GitHub | 10 | [Public history](https://github.com/developer0771/CloudWise/commits/main/) and [CI](https://github.com/developer0771/CloudWise/actions). README uses the required order. Existing commits are concentrated on one day. Leave the history intact. Complete personal fields and declaration. |
| Innovation and bonus | 10 | Strict cash crossover chart, optimised mixed reservations and browser PDF export. Plain-English suggestions use a local classifier and rules. No credit assumed for the optional hosted AI API. |
| UI and UX | 5 | Desktop and 390 px mobile checks, input validation, editable traffic, detailed hourly status, fixed peak and running counts. Tables scroll on small screens. |
| Documentation and demo | 10 | [README](../README.md), [deployment instructions](DEPLOY.md), [diagram](architecture.png) and [captioned production walkthrough](CloudWise-demo.mp4). Recording predates personalisation. Check the final video link without signing in. |
| Viva | 10 | [Practice guide](VIVA.md) includes scaling, file responsibilities and a parameter-change drill. Personal understanding and live performance cannot be verified in advance. |
| **Total available** | **100** | A dead link at evaluation caps the score at 40. Follow the actual submission window and individual-work requirements. |

## Reproduce the functional checks

1. Open the planner. College ERP has 800 users, 24 hourly values, 100 GB storage and 50 GB outbound. Check Small, Medium and Large. Reject negative GB and a 23-value curve. Cancel the curve editor and check the original profile remains selected.
2. Public PaaS is the default. OS access forces IaaS. Campus-only forces private hosting. Compare with the rules on [How we decide](https://cloudwise-psi.vercel.app/#rules).
3. Check five rows of compute, storage, transfer and totals. Small on-demand for College ERP costs ₹5,640 + ₹200 + ₹250 = ₹6,090. Reservations cover six VMs for 720 hours at 60% of list price.
4. Run the spike in [VIVA.md](VIVA.md). At 520 req/s, PaaS needs five instances. Physical breaches occur at 01:00, 02:00 and 03:00. At 04:00 the target is missed but four instances can serve the traffic.
5. Reopen [College ERP](https://cloudwise-psi.vercel.app/scenario/9d28ae6a-745e-48f9-a370-ce3708fc35b2) in another browser. The URL retrieves a Supabase record. An earlier saved workload was retrieved after a new production deployment.
6. Open [Food delivery](https://cloudwise-psi.vercel.app/scenario/983b0a1a-6ca1-4afe-8d7e-0c1702e2ad51) and compare both. Use the two links in Compare if the browser has no recent history.
7. Run `npm test` and the [production verifier](../scripts/check-deployment.js) as described in the deployment guide. The verifier checks the complete estimate response, deployment SHA, scenario page, saved workload and recalculated result. A green health response alone does not prove database access.

## Submission handoff

- Copy the live, health, repository and demo URLs from [Important links](../README.md#important-links). Upload the PNG separately.
- Cloud services used: Vercel Hobby for UI and Node functions, Supabase Free for Postgres, GitHub for source and CI. No object storage or evaluator login required.
- Supply your own roll number, name, section, assigned rule, AI disclosure and truthful declaration. Review the code yourself. Ask the coordinator if the extent of AI assistance affects eligibility.
- The announcement lists 27 December 2026. Confirm the precise cutoff because the brief also mentions a 48-hour window without a filled-in time. Use the college account, submit once and retain the receipt. Freeze production after submission. Check availability daily through the seven-day evaluation window.

