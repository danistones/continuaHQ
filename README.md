# ContinuaHQ

Continua connects nursing applicants and college admissions teams. The [landing page](https://continuahq.app/) opens an [interactive demo](https://continuahq.app/demo) with fictional records. The separate local sign-in page connects Clerk development sessions to a persistent Convex database. No student records or staff privileges carry over from the demo.

## Run locally

Use Node 24 on macOS or Linux. From the repository root, run

```sh
npm ci
npm run local
```

| URL | What to check |
| --- | --- |
| [localhost:3000](http://localhost:3000) | The public homepage and its demo button |
| [localhost:3000/demo](http://localhost:3000/demo) | The [role walkthrough and component gallery](DEMO.md) |
| [localhost:3000/local](http://localhost:3000/local) | Clerk sign-in and a private Convex account |

For a demo-only session, use `npm run dev` instead of `npm run local`. It requires no provider setup. All demo uploads, role changes and admissions decisions are simulations. Use fictional data throughout.

### Verify sign-in

1. Open the local sign-in page. Sign in with the synthetic address `continua-maya+clerk_test@example.com` and the Clerk development test code `424242`. These shared test accounts are only for fictional data.
2. Wait for **Connected to Convex** and note the account creation time. Refresh the page. Sign out and return as the same test user. The time should stay the same.
3. Sign out and repeat with `continua-jules+clerk_test@example.com`. This identity gets a separate record. The browser can neither select another account by ID nor assign a role.
4. Stop the process with Ctrl+C. Run `npm run local` again to confirm the same account survives a server restart. Restart after editing Convex functions to publish them to the local server.

### How it runs

The local launcher needs Bash, curl, unzip and shasum. It verifies a pinned official Convex release, starts a loopback-only database on ports 3210 and 3211, deploys the schema and functions, then starts Vite on port 3000. It keeps local data under `~/.continua/local` outside the repository. Clerk requires internet access. No cloud Convex project or production sign-in is enabled.

| Setting | Consumer |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | The launcher provides the public Clerk development key to Vite. Override it in the shell to use a different development instance with a Convex JWT template and audience `convex`. |
| `VITE_CONVEX_URL` | Vite receives the local database URL from the launcher. |
| `CLERK_JWT_ISSUER_DOMAIN` | The launcher derives the issuer from the development key and stores it on the local Convex server. |
| `CONVEX_SELF_HOSTED_URL` and `CONVEX_SELF_HOSTED_ADMIN_KEY` | Only the local Convex CLI subprocess receives these. Keep all secret keys out of Vite and Git. |

The launcher refuses to run over a configured Convex deployment. Use a clean checkout for the isolated database. The separate `npm run backend` command is for developers managing their own Convex environment. Configure its issuer before deploying the functions. The optional `.env.example` shows the public variables for a manually managed development setup.

## Release

Run `npm run check`, `npm test` and `npm run build`. Use `npm run preview` to inspect the compiled site at [localhost:4173](http://localhost:4173). The public build excludes the local sign-in route. Build the Vercel project `continuahq` from the repository root and serve `dist`.

Keep the original `continua-agents` project online. The rewrites in `vercel.json` preserve the ADN directory, college pages, map, supporting API and Next.js assets. After a release, check the homepage, demo, `/adn`, and `/v2` on both [continua.sh](https://continua.sh) and [continuahq.app](https://continuahq.app). Check the apex domain assignment if either project changes.

## Build order

1. Verify the public demo, localhost, sign-in and isolated persistent accounts.
2. Start with student onboarding and profile, then manual course entry, transcripts and document review.
3. Add colleges, program pages, pathways, cycle requirements and sources.
4. Connect a student's saved work to an application, submission snapshot and receipt.
5. Finish the school's staff workflows, including permissions, review, corrections and decisions.
