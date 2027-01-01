# Student onboarding release

The student client in src/onboarding/flow was recovered from the December 29 Auton build and integrated into the primary Vite app. It uses the production route guards, Clerk hooks, Convex client, PDF worker and student account from this checkout. No launcher, test identity or preview server is required. The release uses VITE_CONVEX_URL, VITE_CLERK_PUBLISHABLE_KEY and the public VITE_MAPBOX_ACCESS_TOKEN. Manual address entry works without a token.

The source maps for the deployed backend lack original TypeScript. This release promotes the exact development code and schema after comparing API signatures, schema changes, authentication and dependencies to production. The checked-in convex directory at the base commit predates those additions. Do not redeploy that older directory over either service. Restore the editable server sources or port the server changes and rerun the release checks before the next backend release. The program catalog, active cohort dates, student accounts, uploads and secrets belong to each environment independently.

Run `node scripts/document-package/check-release.mjs` from a signed-in Convex CLI account to check the December release fingerprint, schema fields, available functions and published program catalog. It reads deployment metadata and the public guide. Future code changes will change the fingerprint. Review differences before changing the expected value.

### PDF upload health

The release runner verifies the target, performs a dry run and checks for concurrent changes before publishing. For each hosted release, review the module transforms in [release.mjs](../backend/release.mjs) against the active runtime and preserve the `checkedPush` call. This release updates the synthetic reader check, redirects the cron job, adds the internal monitor and one status table, and adds an authenticated admin operation. Its source checks prevent replaying the patch over a different version.

- Use `npm run backend:release -- dev` for a dry run. Add `--publish` to deploy the reviewed changes and check the new runtime. Check development before using the corresponding `prod` command.
- Use `npm run backend:release -- prod --verify` or replace `prod` with `dev` to run just the internal check with a signed-in Convex CLI session.
- `npm run backend` checks each successful development rebuild. `npm run local` checks the isolated backend on startup. Keep the older local source tree isolated from hosted data.
- Direct deployments outside the runner bypass its immediate check. The **Check PDF uploads** job runs every five minutes in each deployment, including between releases. Inspect its run history under **Convex → Schedules → Cron Jobs** and filter logs by `pdfMonitor:run`.

In **/admin → Overview**, expand **PDF uploads** to see the checks and most recent incident. The monitor records failed check names and timestamps before reporting an error. One environment-local `pdfUploadStatus` row tracks the current result and last incident, without student data, filenames or raw exceptions. Only an active admin session can read the dashboard operation. A single reader failure shows Degraded. Check failed means the monitor could not run, and Failing means a validation check failed. After 11 minutes without a new result the status becomes Overdue. A dashboard refresh error displays Unavailable and retries automatically.

The first passing check ends the incident. Recovered remains visible across admin tabs for one hour unless another failure or delay intervenes. Results refresh every 30 seconds while visible and on reconnect or return. Recovery confirms that synthetic validation passed. It does not retry student uploads or resolve individual document tasks.

The action creates synthetic documents in memory. It checks PDF.js, 1 and 40 accepted pages, 41 rejected pages, invalid input and the fallback during a worker outage. It does not test provider availability, authorization or storage. A broken primary reader fails the check even when the fallback works.

A failing check exits the release command with an error. The push may already be live. Review the failed checks and correct the deployment before promoting it. The runner can retry the probe, never the deployment. It does not roll back unrelated changes.

### Historical localhost build

This client builds on Continua-Document-Package-Preview.zip from December 29. The GitHub main branch predates that unpublished Auton client. The recovered build still owns Clerk, the onboarding steps, file authorization, Convex saves, program gates and PDF rendering. The integration checks the original chunk digests and fails on version drift. It does not modify the input directory. There is no deployment step.

In a checkout of danistones/continuaHQ at ab74ebc with this change applied, use Node 24 and run the following from the repository root. If restoring from the local app, copy the three directories under Development source into the checkout and install the listed tools. Unzip the earlier launcher alongside the checkout.

```sh
npm ci
npm install --no-save prettier@3.10.3 esbuild@0.28.2
node --test tests/documentPackage.test.mjs tests/onboardingReview.test.mjs tests/portalArrival.test.mjs
node scripts/document-package/build.mjs ../Continua-Document-Package-Preview ../Continua-Portal-Welcome
```

Open Start Continua.command from the new output. The local server serves only site/. The development deployment remains abundant-crocodile-963. Do not push the older checkout's convex/ directory over the newer development functions. The main website builds directly from this repository.

## Verification

Use synthetic records. Select one science with a final grade, add a second on the same page, then change or defer one. Inspect the eye link, uploaded transcript menu, narrow-screen viewer, zoom, saved draft, page numbers and packaged report. Check the original PDFs in the archive against the uploaded bytes. Test a multi-column page, repeated courses, a scan without coordinates, two program releases, motion reduction and an external certificate. An unreadable or ambiguous row needs a page reference. No attempt to resolve it may silently pick another course.

The package is a planning estimate. Only the college can determine acceptance of transfer courses, labs, awards and independent claims. The published table controls points. No generated estimate changes an admission decision or eligibility check.


## Onboarding review

The launcher now opens ordinary development sign-in and resumes the saved checkpoint. Review edits that require document access use the real checkpoint. The client serializes the existing validation steps and revision numbers on the way back. Personal corrections use the draft mutation without rewinding the checkpoint. The profile, enrollment choices, course selections, uploads, rules and saved finish still come from development Convex. The three local check marks are conveniences. They provide no authorization and never stand in for a server validation. Use the same browser and port to retain them.

Test with an unfinished synthetic account at Review. Confirm all sections, reload, return from a no-op edit, change a name, and check only the first confirmation resets. Add a second college, choose a pathway, and return. Inspect a matched guide and an unavailable guide, compare the same documents in both views, then open a task and return. Check a declined save, reduced motion and keyboard navigation. Verify a successful finish opens the profile once, with no application submission.

## Portal welcome

On successful finish, the student shell keeps the signed-in portal mounted and inert under the welcome until dismissal. The existing server checkpoint and mutation result gate the success state. The profile summary reads the same programs and task checks used on the home screen. A normal portal visit has no timed interstitial. No new dependencies or hosted mutations are needed.

Use a synthetic profile to test a slow or rejected save. Run `npm run demo` and visit `http://localhost:3000/welcome-preview.html` for a replayable, isolated example. The preview is outside the deployment inputs. Check that success waits, an error returns to Review, and a retry sends one finish. Verify Skip intro, Open student portal, Tab, Escape, foreground time, a narrow viewport, reduced motion, and the portal entrance. The handoff should start without remounting the portal or repeating the welcome when data updates.
