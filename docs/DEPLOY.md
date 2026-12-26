# Deployment and submission

## Existing deployment

[CloudWise](https://cloudwise-psi.vercel.app/) runs on Vercel Hobby. The [repository](https://github.com/developer0771/CloudWise) is public. The production project uses CLI deployments because GitHub account linking is pending. A push alone runs tests without publishing a new deployment. The Supabase project is CloudWise in Mumbai.

For an update, first run tests, push the intended revision, check the working tree is clean and confirm the local HEAD matches GitHub main. Use the linked Vercel project and its production environment variables. In PowerShell run the following before the submission freeze.

```powershell
$sha = git rev-parse HEAD
vercel.cmd deploy --prod --scope sudhanshu10 --env "COMMIT_SHA=$sha"
```

Verify [health](https://cloudwise-psi.vercel.app/health) and follow the checks below. The initial setup instructions are for a fresh checkout or a new installation. Skip repository creation and database provisioning for the existing deployment.

## Prepare the project

1. Confirm the roll-number variant with the coordinator. Add the rule, a boundary test and its explanation to How we decide and README. Fill in your name, section and roll number. The variant mapping was absent from the supplied brief.
2. Run `npm test`, `node scripts/load-local.js` and `npm start`. Open http://127.0.0.1:3080 and save two examples. Compare them, restart the process and reopen both URLs.
3. Review the code and declaration. Use your own GitHub account and real commit times. The local main branch is initialized. Check `git status --short` and `git diff --cached` before committing. Exclude .env, .local, keys, personal screenshots and private data.
4. After review, create an empty public GitHub repository named CloudWise and use your actual remote URL. Stage only the files below. Include subsequent work in genuine follow-up commits.

```sh
git add .env.example .github .gitignore .vercelignore api docs public scripts *.js package.json README.md schema.sql vercel.json
git diff --cached --stat
git diff --cached
git commit -m "Implement CloudWise workload planning and cost simulation"
git remote add origin https://github.com/YOUR-ACCOUNT/CloudWise.git
git push -u origin main
```

## Configure Supabase Free

- Use a dedicated free project under your college account. Stop if a provider asks for card details or a paid plan.
- In its SQL editor run [schema.sql](../schema.sql). Confirm public.scenarios has row-level security enabled. The REST API must expose the public schema. Leave anonymous table access revoked.
- Copy the project URL without a trailing slash and the server-only secret key (or legacy service_role JWT). Keep these only in server environment settings. Never send the secret to the browser or include it in screenshots. Rotate an exposed key immediately.
- For an optional local cloud check, put both values in ignored .env and restart. After saving a scenario, check that its UUID exists in the table. Local disk saves do not migrate automatically.

## Configure Vercel Hobby

Import the GitHub repository with the project root at the repository root, framework preset Other, no build step, output directory public and Node 24. The api directory contains Node functions. [vercel.json](../vercel.json) maps /health to /api/health and /scenario/{id} to the dashboard. See [Node runtime](https://vercel.com/docs/functions/runtimes/node-js) and [project configuration](https://vercel.com/docs/project-configuration/vercel-json).

| Environment variable | Value |
| --- | --- |
| ROLL_NO | Full university number as text |
| SUPABASE_URL | Project HTTPS origin |
| SUPABASE_SERVICE_ROLE_KEY | Server-only database secret |
| VERCEL_GIT_COMMIT_SHA | Use the automatic system variable from Git integration |
| COMMIT_SHA | Fallback only if system commit metadata is unavailable. Use the full real deployed SHA. |

Use production settings and Git integration. Do not expose secrets to untrusted preview branches. Deploy and open the production URL in a private browser. Evaluators need public access without a Vercel login.

## Verify before the deadline

1. Confirm /health returns the actual roll number, problem 2, current full Git SHA and storage supabase. Health reports configuration only. Verify storage separately.
2. From a checkout of the deployed revision run `npm run verify -- https://YOUR-PROJECT.vercel.app YOUR_ROLL`. This creates one fictional scenario, compares the estimate with local code, reads the saved input and checks the public page and commit. Keep the printed UUID.
3. After the next permitted deployment run `npm run verify -- https://YOUR-PROJECT.vercel.app YOUR_ROLL SAVED_UUID` using the previous check's ID to verify persistence. Do this before the cutoff.
4. Save College ERP and Food delivery in the public UI. Open both share links in another browser, compare them and export a report. Test the custom spike in the viva guide. Check the GitHub Actions run.
5. For a 503 inspect database configuration, schema and grants. A missing shared page suggests a rewrite or output-directory problem. A local commit value indicates missing Git metadata. Recheck after any configuration change.

## Submission record

The announcement lists **27 December 2026** as the deadline and evaluation by **30 December 2026**. Confirm the exact cutoff with the coordinator because the generic brief also mentions 48 hours. Finish before the applicable cutoff. Freeze production after submission, keep it available for seven days after the deadline and check it daily. Practise changes locally. Ask the evaluator how to handle any requested live change during the freeze.

- [ ] Full name, roll, section and verified personal variant
- [ ] Problem 2, CloudWise
- [x] Public frontend, /health and GitHub links in README
- [ ] Copy all final links into the submission form
- [ ] [Architecture PNG](architecture.png) uploaded
- [ ] Cloud services actually used and confirmed free-plan/no-card statement
- [ ] Test login field — public planner, no login required
- [x] [Live demo](https://drive.google.com/file/d/1L0UHMfLFRXLSYZOfrCo5mrTU2QENMJq0/view?usp=drivesdk) published with viewer access for anyone with the link. Review after adding the variant.
- [ ] AI disclosure including generated code, tests, documentation and media
- [ ] Personal originality statement only if true under the course rules
- [ ] Form submitted with college account and receipt retained

