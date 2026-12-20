# ContinuaHQ

Continua connects nursing applicants and college admissions teams. The [landing page](https://continuahq.app/) opens an [interactive demo](https://continuahq.app/demo) with fictional records. The student sign-in and sign-up pages connect Clerk development sessions to a persistent local Convex database. No student records or staff privileges carry over from the demo.

## Run locally

Use Node 24 on macOS or Linux. From the repository root, run

```sh
npm ci
npm run dev
```

Keep the terminal running. Use the same hostname for all pages. The local homepage includes sign-in and sign-up links. The public homepage keeps its demo-only navigation.

| URL | What to check |
| --- | --- |
| [localhost:3000](http://localhost:3000) | Homepage with student links |
| [localhost:3000/sign-in](http://localhost:3000/sign-in) | Returning student sign-in |
| [localhost:3000/sign-up](http://localhost:3000/sign-up) | New student registration |
| [localhost:3000/student](http://localhost:3000/student) | Intentionally empty after authentication. Signed-out visitors go to sign-in. |
| [localhost:3000/local](http://localhost:3000/local) | Clerk development host, Convex status, creation time and sign-out control |
| [localhost:3000/demo](http://localhost:3000/demo) | Separate [demo and component gallery](DEMO.md) |

`npm run local` also starts the full development environment. Use `npm run demo` for just the Vite demo. All demo uploads, role changes and admissions decisions are simulations. Use fictional data throughout.

### Verify the student flow

1. Sign up with a unique fictional address such as `continua-test-01+clerk_test@example.com`. Use a unique test password and the Clerk development verification code `424242`. The app should land on an empty `/student` page.
2. Open `/local`. Look for **Connected to Convex** and note the creation time. Sign out, then sign in with the same student. The creation time should stay the same after a refresh and a server restart.
3. Test a second account. Each verified identity has one private account and one linked student. Returning students retain their existing data. The browser cannot supply an owner ID or a role.
4. Compare the development hostname on `/local` to the Frontend API in the Clerk dashboard. Select **Development** on that application to see its users. The original test instance contains `continua-maya+clerk_test@example.com` and `continua-jules+clerk_test@example.com`. These shared fixtures use the development email code. If you switch instances, register your own test users.
5. To use a different Clerk development app, enable its Convex integration and set `VITE_CLERK_PUBLISHABLE_KEY` in `.env.local`. Restart the server. This selects a separate local database for that issuer. No Clerk secret key is needed.

### Student schema

The Convex `accounts` table uniquely identifies each signed-in user by their verified token identifier. The `students` table links to that account through the `by_account` index. Version 1 reserves optional given, family and preferred names. Sign-in leaves them empty. The creation time comes from Convex. The `students.ensure` mutation creates missing records atomically and `students.me` returns only the current student's ID, schema version and creation time.

Add new fields as optional first. For required changes, support both versions while migrating existing records. Restart the local command after changing the schema or functions.

### How it runs

The local launcher needs Bash, curl, unzip and shasum. It verifies a pinned official Convex release, starts a loopback-only database on ports 3210 and 3211, deploys the schema and functions, then starts Vite on port 3000. It keeps local data under `~/.continua/local` outside the repository. Clerk requires internet access. No cloud Convex project or production sign-in is enabled.

| Setting | Consumer |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | The launcher provides the public Clerk development key to Vite. A shell override takes priority over `.env.local` and the bundled development default. |
| `VITE_CONVEX_URL` | Vite receives the local database URL from the launcher. |
| `CLERK_JWT_ISSUER_DOMAIN` | The launcher derives the issuer from the development key and stores it on the local Convex server. |
| `CONVEX_SELF_HOSTED_URL` and `CONVEX_SELF_HOSTED_ADMIN_KEY` | Only the local Convex CLI subprocess receives these. Keep all secret keys out of Vite and Git. |

The launcher refuses to run over a configured Convex deployment. Use a clean checkout for the isolated database. The separate `npm run backend` command is for developers managing their own Convex environment. Configure its issuer before deploying the functions. The optional `.env.example` shows the public variables for a manually managed development setup.

## Release

Run `npm run check`, `npm test` and `npm run build`. Use `npm run preview` to inspect the compiled site at [localhost:4173](http://localhost:4173). The public build excludes student authentication, diagnostics and the blank destination. Build the Vercel project `continuahq` from the repository root and serve `dist`.

Keep the original `continua-agents` project online. The rewrites in `vercel.json` preserve the ADN directory, college pages, map, supporting API and Next.js assets. After a release, check the homepage, demo, `/adn`, and `/v2` on both [continua.sh](https://continua.sh) and [continuahq.app](https://continuahq.app). Check the apex domain assignment if either project changes.

## Build order

1. Verify the public demo, localhost, sign-in and isolated persistent accounts.
2. Start with student onboarding and profile, then manual course entry, transcripts and document review.
3. Add colleges, program pages, pathways, cycle requirements and sources.
4. Connect a student's saved work to an application, submission snapshot and receipt.
5. Finish the school's staff workflows, including permissions, review, corrections and decisions.
