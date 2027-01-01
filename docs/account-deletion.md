# Account closure and orphan audit

An authenticated Continua admin, a deployment operator or a verified Clerk deletion event can initiate account closure. Each environment uses its own Clerk instance, signing secret, storage and cleanup key. A single program revocation leaves the account and other programs alone.

## Admin workflow

Open [Accounts](https://continua.sh/admin#accounts) in Admin. Use Staff to change a program assignment. Use Accounts for tester settings, a private student reset or closure across all programs.

1. Search by email, legal, preferred, former or staff name, phone (including the last four digits), Continua ID, account reference, date of birth (MM/DD/YYYY or YYYY-MM-DD), street, city or ZIP. Each deployment searches only its own Clerk identities. Full email lookup uses the email index. Other lookups scan the current issuer in pages and read linked profiles without creating a second directory. Only a phone suffix is displayed. Addresses and birth dates stay off the results list.
2. For multiple matches, compare account references and choose **View details** on one row. Review the role, creation date, profile, documents, drafts, submissions, signed packets and staff assignments. An account with inconsistent links or a preservation hold needs separate review.
3. Choose **Review deletion**. When several local accounts share an email, the required phrase includes the account reference. Type the confirmation shown and re-enter the admin code. This check uses the existing rate limiter and does not extend the session. The ten-minute approval covers the current session, exact identity and impact. Clerk must still show that verified primary address for the selected identity. Changed data requires a fresh review.
4. Keep the request number. The 25 most recent requests show Clerk confirmation, local cleanup, institutional retention and provider exceptions separately. After a lost response, check recent requests before trying again. **Account deleted** means Clerk confirmed login removal and Continua finished private cleanup. The current results refresh when a pending account disappears. A Reducto warning means at least one document cleanup task lacks confirmation. It counts separately from pending accounts. Do not repeat account deletion. Choose **View cleanup tasks** to inspect the linked queue. Do not include an applicant email or file in an issue.

Local completion does not establish vendor erasure. Reducto upload deletion and processing job deletion are separate operations. A rejected request stays in review with an encrypted reference if available. See [Reducto deletion semantics](https://docs.reducto.ai/workflows/deletion). Never re-upload a document to recover a missing handle.

## Provider cleanup

Open **Admin → Provider cleanup** or use **View cleanup tasks** in Accounts. The latter filters by receipt in memory. The dashboard reads all outstanding Reducto operations, including those without an account closure or outside the 25 most recent receipts. Counts are tasks, and one file can require both an upload deletion and a processing job deletion. The queue refreshes every minute while visible and when the page becomes visible. A failed read preserves the last successful view with a warning. Confirmed operations leave the queue.

1. Filter by request number or task suffix. Check the creation time and resource type before identifying a task in Convex. Short suffixes are display aids and must never authorize a change.
2. Expand the row for reference availability, retries, next check and guidance. Missing references can result from a reservation followed by an interrupted or unrecognized response. Such a row proves neither successful transfer nor deletion. Check the original operation with Reducto. Never resend the document.
3. A legacy row may lack a recorded reason. Verify plan eligibility and workspace access before considering an operator retry. A 404 or 422 does not prove deletion. Check the operator workflow below for confirmation criteria.
4. Only the admin session can read this queue in the app. The read never calls Reducto or modifies tasks. The worker records only a fixed diagnostic category for future failures. Avoid logging provider responses, handles, account identifiers or document content.

## Testing with the same login

Turn on **Testers only** in Accounts to list student and staff accounts marked Tester in this deployment. A search narrows that list. Clear the field to return to all testers, or turn the switch off to search all accounts again. **Refresh** reads the current list from Convex. The filter uses the Tester flag on each user, even when several accounts share an address.

1. Use a dedicated synthetic identity. Under [Accounts](https://continua.sh/admin#accounts) search for the login, check the exact account reference, then choose **Grant Tester status**. Enter the admin code. Tester is a database setting on that account. It grants no admin, program or other student access. A staff Tester retains the existing staff role and cannot reset staff work.
2. Student Testers can practice onboarding, check-in, uploads and drafts. Their regular student email sequence is suppressed. Their unsigned records appear only in **Applicant pool → Testers** for active staff marked Tester with the appropriate program assignment. Opening a profile still requires the usual record permissions. **Live** is the default and keeps previously signed applications. Testers remain excluded from active student and conversion reporting. Reads made while marked Tester retain their actual costs separately. Prior activity is not reclassified. Production Testers cannot submit applications. Use a development cohort for signing and decisions.
3. Choose **Reset test account**, check the counts, type the displayed account-specific phrase and re-enter the admin code. The server checks the current verified Clerk email, original identity, live admin session, approval, account status and linked records again before writing. Submit only for a known test profile. Signed applications, seat decisions, staff assignments, holds or ambiguous links prevent a reset.
4. The same Clerk login and user remain. Private drafts, uploads without another reference, grants, course history, attendance, queued messages, interests and the previous profile are cleared together. A fresh student ID and revision reopen personal information without signup emails. Close old student tabs before restarting. A rejected or oversized reset rolls back. Provider cleanup, prior emails, audit events and metered costs remain separate.
5. **Remove Tester status** restores normal treatment for that account. Check the remaining profile before doing this. Grant, removal and reset each record a pseudonymous admin event. No permission follows a reused email to a new identity.

## After manual removal

Completed deletion receipts are collapsed. Unresolved items stay visible. A receipt is a replay guard, not a login. Program assignments with a missing user are omitted from Staff and counted in Accounts. Suspended users remain visible as blocked. Run the read-only inventory below before repairing data. Never infer ownership of a remaining file from an email. Keep signed records, required institutional references and cleanup tasks intact.

## Read-only inventory

In a clean checkout with Node 24, installed dependencies and a signed-in Convex CLI, run `node scripts/account-audit.mjs both`. Choose `development` or `production` for one deployment. The script uses only the CLI's sandboxed inline query. It refuses deployment overrides, checks both the server URL and issuer on every page and disables optional CLI telemetry. No deployment or migration is needed.

A scan reads pages of rows and storage metadata, never PDF bytes. It replaces relationship IDs with run-specific digests before returning a page to the local process. Only aggregate numbers and fixed issue names are printed. There is one creation cutoff across pages of each scan. Concurrent edits can affect counts. Rerun before disposition. An interrupted scan provides no report for that environment.

| Output | Interpretation |
| --- | --- |
| A table and field under issues | A referenced parent is missing. One row may have multiple findings. |
| unreferenced | A stored object has no reference in the inventoried tables. New uploads can briefly appear here. |
| detachedOnly | All known references lead through a missing student or user. The count excludes files with any packet reference or other intact owner. |
| missingFiles | Unique file references without a stored object. |
| cleanupFailureRecorded | An attempt recorded a cleanup problem. Historical entries cannot prove current vendor retention. |
| retainedAnchors | Identity-free student or staff rows that keep institutional references intact. |
| requiresReview or providerReview | A closure or provider operation needs investigation. |

This is a database audit. It cannot establish whether a Clerk identity currently exists, whether a provider still has a copy, or whether disposal is authorized. Do not delete audit candidates automatically. Investigate historical records separately. Never infer ownership from a reused address, a name, a timestamp or a partial reader code.

## Configuration and release

1. Run the audit and the local checks. Use a separate release branch. Verify the target, issuer and provider account before any release. Test in development with a designated synthetic account.
2. Each deployment needs the existing Clerk secret and issuer plus its own `CLERK_INSTANCE_ID` and `CLERK_WEBHOOK_SIGNING_SECRET`. Configure the paired Clerk instance to send only `user.deleted` to the matching Convex site URL at `/clerk/events`. Validate delivery and replay with synthetic events. A missing user in a list never initiates deletion.
3. Set a strong independent `REDUCTO_CLEANUP_KEY` for each deployment before enabling reads. Keep it stable while work is outstanding. If absent, encryption derives from the existing Reducto API key. Drain outstanding work before changing key material. Keys belong in server configuration only.
4. Use the project checks and the synthetic scenarios in [the lifecycle suite](../tests/account-deletion.test.mjs). Verify provider responses and deletion permissions on the actual account. Test a missed response, webhook replay, re-registration, a held account and shared signed evidence. Check hosted storage again before a production release.
5. Confirm the college's retention, inspection and backup procedures before live use. The default preserves signed packets, submitted milestones, evidence, rule history and seat counts for institutional review. The service does not schedule disposal of institutional records. It does not create a backup deletion ledger. Reconcile any restored backup with the independent closure history and Clerk before restoring access.

## Operator workflow

For operational exceptions use protected internal Convex functions. Never use the database dashboard to delete individual user or student rows. This bypasses application logic. Do not place identifiers, provider responses or document details in logs or shell history.

- `accountDeletion:setHold` takes the exact deployment URL, local user ID, Clerk subject and a held flag. Apply any required preservation hold before requesting removal. A hold blocks subsequent destructive batches. It cannot reverse completed work or recall a provider request already in flight.
- `accountDeletion:request` takes `deployment`, `userId` and `clerkUserId`. Verify the specific identity and authority to close the account first. A signed deletion event uses the same intake. Access closes immediately. A missing local user on a valid event still creates a replay guard.
- `accountDeletion:status` takes the request ID. Local closure, Clerk confirmation, retained institutional references, historical reader uncertainty, possible mail delivery and outstanding provider work are separate signals. Closed means the local private cleanup finished. It does not guarantee erasure from all systems.
- `accountDeletion:retry` takes a request ID and deployment URL. Review the reason, resolve any hold, inconsistent links or configuration error and retry deliberately. Only a verified deletion receipt or a signed event permits the private cascade. A generic 404 is insufficient.
- `providerTasks:retry` takes a task ID and deployment URL. Retry only after addressing the cause. An upload receipt must identify that upload. A processing job requires a final 410 after asynchronous deletion. Denials, unrecognized responses and exhausted retries remain visible. Missing handles require provider investigation. No retry resends a PDF.

The two scheduled sweepers recover expired leases every two minutes. The account worker allows six consecutive failed attempts per batch. Provider work allows seven retries. Successful provider cleanup removes the encrypted handle. Requests lose their account link when local cleanup finishes. The replay guard remains for 30 days and longer while provider tasks remain open.

## Ownership boundaries

Private cleanup covers pending name checks, consent, forms, drafts, coursework and history, all visits, live and revoked grants, related private reviews and download history, interests, queued mail, file metadata and stored bytes after the final reference disappears. Usage counts and costs remain without the student's grouping code. An active hold stops this work.

Staff accounts lose all assignments, display names, copied reviewer names and linked invitations. Open program checks transfer to Admin. A paused actor reference preserves the role on historical events and rule versions. Removing a login does not withdraw an application or free a seat. The active pool excludes a retired profile. Retained packets remain accessible by receipt to authorized admissions staff under the existing program rules.

Expired attendance challenges have their own ten-minute cleanup. Unclaimed attendance, unaccepted invitations, free text in retained institutional records, prior exports, delivered mail, backups and provider history without confirmed handles need separate review. A signed application can still contain identifying information. A historical foreign key that was lost before this change cannot be reconstructed safely from an email match.
