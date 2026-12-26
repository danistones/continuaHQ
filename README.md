# ContinuaHQ

Continua connects nursing applicants and college admissions teams. The [landing page](https://continuahq.app/) opens an [interactive demo](https://continuahq.app/demo) with fictional records. Production [sign-in](https://continua.sh/sign-in) and [registration](https://continua.sh/sign-up) use Clerk and Convex. Localhost uses separate development accounts and data. No student records or staff privileges carry over from the demo.

## Run locally

Use Node 24 and Git. For the first run on a Mac, paste this block into Terminal from any directory. The commands stop if cloning or installation fails.

```sh
mkdir -p "$HOME/Developer" &&
git clone --branch main https://github.com/danistones/continuaHQ.git "$HOME/Developer/continuaHQ" &&
cd "$HOME/Developer/continuaHQ" &&
npm ci &&
npm run dev
```

For later runs from the same checkout, use

```sh
cd "$HOME/Developer/continuaHQ" &&
git fetch origin main:refs/remotes/origin/main &&
git switch main &&
git pull --ff-only origin main &&
npm ci && npm run dev
```

Keep Terminal open while testing. Stop the server with Ctrl+C. The default command runs Vite on this computer and connects to the [ContinuaHQ development deployment](https://dashboard.convex.dev/d/abundant-crocodile-963). A fresh clone needs no secret keys or Convex CLI login. The local homepage includes student links. The public homepage links to the demo and production sign-in.

| URL | What to check |
| --- | --- |
| [localhost:3000](http://localhost:3000) | Homepage with student links |
| [localhost:3000/sign-in](http://localhost:3000/sign-in) | Returning student sign-in |
| [localhost:3000/sign-up](http://localhost:3000/sign-up) | New student registration |
| [localhost:3000/student](http://localhost:3000/student) | Open saved setup or the basic profile. Signed-out visitors go to sign-in. |
| [localhost:3000/local](http://localhost:3000/local) | Clerk and Convex hosts, record creation time and sign-out control |
| [School picker](http://localhost:3000/#/student/gallery/schools) | Try California ADN search and selection without signing in or saving records |
| [localhost:3000/demo](http://localhost:3000/demo) | Interactive student and staff demo with fictional records |
| [Component gallery](http://localhost:3000/#/student/gallery) | Isolated component previews |

Use `npm run local` to start a separate database on this computer. Local records stay on this computer. Use `npm run demo` to start Vite without the launcher. All demo uploads, role changes and admissions decisions are simulations. Use fictional data throughout.

### Verify the student flow

Both `/sign-in` and `/sign-up` start with one email field. Clerk verifies the address with a one-time code. In both Clerk environments, keep email required, enable email verification codes for registration and sign-in, and leave passwords and Google disabled. These settings live in Clerk and apply independently of a Vercel deployment.

1. Open `/sign-up` with a unique fictional address such as `continua-test-01+clerk_test@example.com`. Enter `424242` when prompted. This code is for Clerk development test addresses only. After verification, expect `/student/onboarding/personal-information`.
2. Open `/local`. Look for **Connected to Convex** and note the creation time. Sign out, then sign in with the same student. The creation time should stay the same after a refresh and a server restart.
3. Test a second account. Each student login has one private user and one linked student profile. Returning students retain their existing data. The browser cannot supply an owner ID or a role.
4. Compare the development hostname on `/local` to the Frontend API in the Clerk dashboard. Select **Development** on that application to see its users. The original test instance contains `continua-maya+clerk_test@example.com` and `continua-jules+clerk_test@example.com`. These shared fixtures use the development email code. If you switch instances, register your own test users.
5. To use a different Clerk development app, enable its Convex integration, copy the token claims described below and set `VITE_CLERK_PUBLISHABLE_KEY` in `.env.local`. Restart the server. In cloud mode, point `VITE_CONVEX_URL` at your own development deployment and ensure the issuer configured there matches. In local mode each issuer has a separate database.

### Onboarding acceptance checks

Use fictional information and sample PDFs only. Seed the [attended college directory](docs/student-plan.md#attended-college-directory) and program guide in a fresh development deployment.

1. Enter both legal names, optional preferred name, phone, birth date and mailing address. Confirm the verified email is read-only. Test both unit fields with separate mailing and physical addresses. Wait for Saved and refresh. Continue should stay disabled until you grant contact permission.
2. Select several schools and both pathways. Choose Sign out before continuing. Sign in again and verify the same step opens with the selections intact.
3. Search for an attended college outside the interest list. Try a duplicate, a custom name and a TEAS report in a transcript slot. Each should fail. Upload a synthetic transcript and a separate TEAS report. The limit is 5 MiB per file. Choose a college course and an external course. Link the first to its transcript and attach a certificate for the second. Supply any other required evidence. Check that Review stays blocked until required files are present.
4. Confirm each section in Review, select Complete, sign out and return to /student. Check the saved evidence results on /student/home. Edit personal details or interests and check that Cancel discards edits. Document changes save immediately.
5. Try a second account. It should begin on its own personal information page. The demo at /demo must remain independent.

### Student schema

Clerk verifies the email address. On the first hosted visit, Convex verifies the public signup with Clerk and creates the user and profile together. Staff and unassigned identities cannot enroll by following a student URL. See [portal access](docs/portal-access.md). Returning students keep their existing profile, progress and document links.

| Table | Purpose | Ownership |
| --- | --- | --- |
| `users` | Clerk ID, verified primary email, role, account status, registration, update and sign-in times | The server looks up the issuer and subject together. An email change keeps the same user. |
| `institutions` | College name, code and active status | Each college is a tenant. |
| `programs` | Program name, code and active status | Owned by one institution. |
| `studentEmails` | [Onboarding email sequence](docs/student-email.md), delivery state and scheduled time | Internal jobs for one student. |
| `programMemberships` | Program administrator, director, co-director, coordinator or counselor | The [owner](docs/owner-access.md) assigns one role across the reviewed pathways at a college. |
| `students` | Version 3 profile, contact permission, addresses, interests and onboarding progress | One student per `userId`. Each write checks ownership and the current revision. |
| `collegeDirectory` | Searchable IPEDS institutions | Public names and IDs, maintained by operators. |
| `transcripts` | An attended college and its PDF | Linked by `studentId` and directory UnitID. |
| `teasTranscripts` | One current exam PDF, independent of schools | Linked by `studentId`. |
| `supplementalDocuments` | Supporting PDFs | Linked by `studentId`, title and optional program requirement. |

Public enrollment creates active students only. A staff or inactive identity cannot open the student portal or call student functions. The app returns private document metadata without storage IDs or public links. See the [student build plan](docs/student-plan.md#student-ownership) for fields and operator provisioning.

In each Clerk instance, configure the **convex** JWT template with the following claims. Clerk also supplies the issuer and subject.

```json
{
  "aud": "convex",
  "email": "{{user.primary_email_address}}",
  "email_verified": "{{user.email_verified}}",
  "last_sign_in_at": "{{user.last_sign_in_at}}",
  "clerk_updated_at": "{{user.updated_at}}"
}
```

The student app explicitly requests the named `convex` template on sign-in and token refresh. Public signups get a student profile automatically. A five-minute recovery job checks recent verified public registrations that did not reach the app. See [identity and permissions](docs/student-plan.md#identity-and-permissions) for recovery and manual staff provisioning. Each ContinuaHQ cloud deployment also checks already linked users every 15 minutes using `clerkSync:refresh`. The background job runs only for a matched deployment, Clerk issuer and environment-specific key. It skips missing and unverified primary emails. Self-hosted development uses signed claims only.

Before opening a version 1 or 2 self-hosted database, read [student migration and verification](docs/student-plan.md#student-ownership). The shared development and production deployments use schema version 3.

Add new fields as optional first. For required changes, support both versions while migrating existing records. For a self-hosted database, restart `npm run local` after changes. For cloud development, deploy schema changes using the development deployment selector and Convex CLI. The frontend launcher never publishes functions or modifies production settings.

### How it runs

| Command | Frontend | Database |
| --- | --- | --- |
| `npm run dev` | Localhost | ContinuaHQ Convex Cloud development deployment |
| `npm run local` | Localhost | Self-hosted Convex with data under `~/.continua/local` |
| `npm run demo` | Localhost | Browser-local demo |

Only the self-hosted mode downloads the pinned Convex backend and binds ports 3210 and 3211. It requires Bash, curl, unzip and shasum on macOS or Linux. It refuses to run over a configured deployment. Both authenticated modes require an internet connection to Clerk.

### Environment settings

| Setting | Consumer |
| --- | --- |
| `VITE_CLERK_PUBLISHABLE_KEY` | The launcher supplies the public development key. A shell override takes priority over `.env.local` and the default. |
| `VITE_CONVEX_URL` | The cloud launcher accepts an HTTPS Convex development URL. Local loopback values from the self-hosted CLI are ignored in cloud mode. |
| `CLERK_JWT_ISSUER_DOMAIN` | Configured on the Convex development deployment. The local launcher derives it from the public key. |
| `CLERK_SECRET_KEY` | Server-only secret in each Convex deployment's environment settings for background identity refresh. Keep this out of the frontend and source control. |
| `CONVEX_SELF_HOSTED_URL` and `CONVEX_SELF_HOSTED_ADMIN_KEY` | Used only in the self-hosted Convex subprocess. Never expose them to the browser. |

This project uses Vite. Do not put a Clerk secret key or a deploy key in frontend settings. The separate `npm run backend` command is for developers with a configured Convex CLI. Confirm the target development deployment before publishing changes.

### Troubleshooting

If Git reports “not a git repository” or npm reports “Missing script: dev”, check `pwd` and `git remote get-url origin`. Both Git and npm must run inside the ContinuaHQ checkout. Running npm in your home directory can install an unrelated package. If port 3000 is occupied, stop the existing development server first.

## Release

Run `npm run check`, `npm test` and `npm run build`. Use `npm run preview` to inspect the compiled site at [localhost:4173](http://localhost:4173). The public build enables account routes on the landing and portal domains with matching production settings. The /local diagnostic stays on localhost. Build the Vercel project `continuahq` from the repository root and serve `dist`.

Keep the original `continua-agents` project online. The rewrites in `vercel.json` preserve the ADN directory, college pages, map, supporting API and Next.js assets. After a release, check the homepage, demo, `/adn`, and `/v2` on both [continua.sh](https://continua.sh) and [continuahq.app](https://continuahq.app). Check the apex domain assignment if either project changes.

The canonical Clerk host is clerk.continua.sh. Both websites use https://continua.sh for authentication. Set VITE_CLERK_PUBLISHABLE_KEY and VITE_CONVEX_URL in Vercel Production. Set CLERK_JWT_ISSUER_DOMAIN to https://clerk.continua.sh on production Convex and enable Convex in the production Clerk dashboard. Never copy development users or test credentials into production. Verify both domain aliases after deploying, including the alias for continua.sh.

## Build order

See the [student build plan](docs/student-plan.md) for scope and deferred work.


1. Verify the public demo, localhost, sign-in and isolated persistent accounts.
2. Start with student onboarding and profile, then manual course entry, transcripts and document review.
3. Add colleges, program pages, pathways, cycle requirements and sources.
4. Connect a student's saved work to an application, submission snapshot and receipt.
5. Finish the school's staff workflows, including permissions, review, corrections and decisions.
