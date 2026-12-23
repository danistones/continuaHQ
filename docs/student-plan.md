# Student build plan

## Release boundaries

- Sign-up and sign-in use one email field followed by a one-time code in both environments. Passwords and Google are disabled in Clerk.
- Production sign-in uses Clerk on continua.sh and the ContinuaHQ production Convex deployment. Authenticated students can resume onboarding or open their profile. The public demo stays separate.
- Use a feature branch and test on localhost before releasing to main. Start with personal details, multiple schools of interest, Generic ADN and LVN to RN, and optional transcripts for attended schools and TEAS. Save and resume a draft, then show a basic profile.
- Schools of interest and schools attended are independent. Choosing a school is private. Completing setup does not submit an application or share files with a school.

## Student ownership

Both databases use [schema version 3](../convex/schema.ts). Production remains separate. Use the matching branch for local review. Earlier builds use different field names and upload arguments.

| Table | Fields and rules |
| --- | --- |
| `users` | `tokenIdentifier` (issuer and subject), `clerkUserId`, verified `email`, `role` (student or staff), `status` (active, suspended or pending_deletion), `createdAt`, `updatedAt`, `lastSignInAt`, `clerkUpdatedAt`. A provisioned account can await its first verified email or sign-in. |
| `institutions` | Unique code, name and active status for a college. |
| `programs` | Institution ID, code unique within the college, name and active status. |
| `programMemberships` | `userId`, `programId`, `role`, `updatedAt`. Roles are `program_director`, `program_coordinator` or `counselor`. |
| `students` | `userId`, `schemaVersion`, `firstName`, `lastName`, `preferredFirstName`, `dateOfBirth`, `phone`, `mailing`, `physical`, `contactConsent`, `contactConsentAt`, `schools`, `pathways`, `responses`, `documentRequests`, `documentsDeferred`, `currentStep`, `revision`, `completedAt`. |
| `transcripts` | `studentId`, `school`, optional `file`. Each attended school can be saved before the PDF arrives. |
| `teasTranscripts` | `studentId`, `file`. One current exam PDF per student. |
| `supplementalDocuments` | `studentId`, `label`, `file`. Multiple PDFs with distinct titles. |
| `studentEmails` | One welcome, a five-minute checklist and one consent-based reminder after 48 hours of inactivity. Finishing setup cancels pending follow-ups. See [student email](student-email.md). |

Convex supplies each row's ID and creation time. Each file stores `storageId`, `name`, `size` and `uploadedAt`. The server derives ownership from the authenticated session. School interests and attendance are independent.

### Identity and permissions

Clerk is authoritative for identity. Use the [token template](../README.md#student-schema) for signed primary email, verification and timestamps. The app matches only the verified issuer and subject. Stale Clerk updates cannot overwrite a newer email. The client requests the named `convex` JWT on initial login and refresh, including when Clerk already puts the Convex audience on the default session. The server requires a verified primary email before creating or reading a profile. Missing email claims are reported separately from staff or inactive accounts. Every 15 minutes, each environment refreshes its linked users without changing roles or student progress.

Public registration always creates an active student with a linked profile. The app creates both in one transaction when a verified session connects. If the browser closes before connecting, a five-minute recovery job checks the last 24 hours of public registrations. Clerk's student registration source tag only selects candidates. The server verifies the primary address and status with Clerk and checks Convex ownership again before inserting. A client cannot assign a staff role. Existing profiles, consent and progress survive duplicate requests.

For a confirmed older public signup that predates the tag, an operator may run the internal `clerkSync:recoverSignups` action with that account's `legacySignupId`. This requires a signed-in, verified Clerk user and checks the existing Convex account. Never use this for staff. The future master admin dashboard will handle manual staff creation, program membership and role assignment.

Manual staff provisioning is separate. Authorized operators can provision a **separate** staff identity in Clerk and run the internal Convex mutation `users:assignStaff` with its `clerkUserId`, a registered Convex `programId` and one of the three staff roles. Assign that identity before first student sign-in. Repeat for another program or update an existing membership for the same program. The mutation rejects existing students. Staff members cannot access the student workflow. The [staff portal](portal-access.md) shows only assigned programs and roles. Applicant review and role-specific business actions remain future work.

### Onboarding rules

New students begin at `personal-information` with revision 0. Drafts autosave to Convex after a short pause. The server advances the checkpoint only after validation and rejects stale revisions. Contact permission starts off. Saving a draft is allowed without consent. Continuing requires the checkbox, and the server records the grant time. Withdrawing permission through the completed profile clears the timestamp. Never infer permission from a verified email, a phone number or past completion.

Both addresses support `street`, optional `unit`, `city`, `state` and `zip`. A null physical address follows the mailing address. The [shared validators](../convex/setup.ts) trim extra spaces, preserve name spelling, capitalize state codes, format ZIP+4 and store completed phone numbers with a country code. Dates of birth use YYYY-MM-DD. Partial drafts can contain incomplete values. A completed profile has `completedAt` and no `currentStep`.

### College and pathway intake

The student portal requests version 2 of the onboarding view over the existing version 3 student schema. The saved checkpoint controls routing. The older personal and schools routes remain valid entry points. Legacy checkpoint and pathway names are read in their current form and converted on the next save. There is no destructive migration. A browser running an old form must reload after a new form saves.

[Program intake](../convex/intake.ts) pairs each pathway with its college. The directory only establishes ADN availability. LBCC has a [Generic ADN rubric](https://www.lbcc.edu/pod/multicriteria-worksheet) and separate [bridge requirements](https://www.lbcc.edu/pod/lvn-rn-application-info). For lottery programs, configure required evidence and omit scoring questions. A trusted operator can use the internal mutation `onboarding:setDocumentRequests` with a student ID and the complete list of program and label pairs for selected pathways. The same document title is shared across programs. There is no staff-facing assignment screen yet.

Removing a track drops its answers and hides its requests. Uploaded files remain private and independently manageable. Skip marks Documents deferred. Continue saves partial answers. Only Finish setup on Review completes onboarding. Neither action submits an application.

### Reading and evidence

PDF.js reads text and Tesseract reads scans using locally hosted English assets. There is no vendor upload for extraction. The original private PDF and structured observations are uploaded to Convex together. Each current file may contain `reading` and `confirmedAt`. Page numbers start at one. Replacement clears prior confirmation. The student can undo confirmation, remove or replace a file. Existing files need re-upload to run this reader.

The pilot recognizes specific LBCC and LACCD layouts, selected UCLA totals and awards, and dated ATI TEAS 7 reports. It looks for supporting evidence without storing raw OCR text. A 40-page, 90-second and 5 MiB budget limits processing. Unsupported, mismatched, low-confidence or incomplete evidence needs review. Use synthetic records during this pilot.

The estimate is calculated from student-confirmed observations at render time. It uses the published Generic ADN rubric. A supplemental class can count once for two points, up to ten. The questionnaire alone earns no points. Matched evidence for a credential, volunteer hours, honorable discharge or foster care can support a provisional estimate. Ambiguous bands, language eligibility, financial aid categories, prior application timing, residence and other unverified criteria require review. These are untrusted student inputs. Admissions must independently verify source records before any official decision.

### Upgrading a version 1 deployment

This section applies to older databases that still have version 1 data. Never deploy the version 2-only schema directly over version 1 student records. Use the [migration commit](https://github.com/danistones/continuaHQ/commit/b878e1cc37f3d2b88319f3d800474fffa2056089) as an intermediate backend for each older database, including self-hosted development data.

1. Confirm the target and take a verified snapshot including files. Check the legacy identities, students and transcript links for conflicts or orphans.
2. Deploy the intermediate backend with both schema versions. Run its internal `accounts:migrate` mutation with `{"cursor":null}` and pass each `nextCursor` back as `cursor` until it returns null. It handles up to 50 rows at a time. On a self-hosted checkout, run this step against the same local instance and Clerk issuer as before.
3. Check that every original identity and creation date is preserved in `users`. Require every student to have version 2, a valid `userId` and no `accountId`. Compare profile IDs, revisions, completion status and file references. Repeating the migration should create and relink zero records.
4. Deploy the [strict version 2 schema](https://github.com/danistones/continuaHQ/commit/e91957502b7feec396438da9722545a98d1f7484), check a returning student's profile, and confirm all references to the old table have been removed from the running backend. Only then remove the old table in that environment and compare all active rows. Keep the backup and matching migration commit together for recovery.

### Upgrading a version 2 development database

1. Confirm the target, deployment type and matching Clerk issuer. Take a snapshot including file storage. For an isolated local database, stop the server and back up its entire data directory. The migration supports up to 100 users, 100 students and 1,000 transcript rows.
2. Run `bash migrations/v3/prepare.sh ../continua-v3-transition` from this repository with dependencies installed. In the new directory, use the target's existing development CLI configuration and run `npx convex dev --once --typecheck disable`. Do not start a different database. The temporary schema accepts both versions.
3. Run `npx convex run migrateV3:run '{}'` on the same deployment. The internal migration keeps the existing IDs and registration times, renames personal fields and moves TEAS references without copying the stored bytes. Unfinished students return to personal details to grant consent. Completed students keep their existing home route. Verify all ownership, file references and completion times and confirm that repeating the migration changes zero rows.
4. Deploy the strict version 3 backend from this checkout to the same development target. The temporary migration must disappear. For the shared development deployment, run `clerkSync:refresh` once and verify counts. Test the returning student flow in the browser. No production migration is included.

### Next student work

Student access uses custom Clerk email and verification forms with Axon blue styling and shared Ingot controls. The synthetic gallery has separate sign-in, sign-up and code states. See [interface decisions and acceptance checks](interface.md) for the interactive preview and the controls selected for each student step.

The updated landing page is live. The three [student emails](student-email.md) have been reviewed. The first two are one-time account messages. Only the reminder requires contact permission. Use verified addresses for delivery. The sender is outbound only until a monitored inbox is configured.

Personal details and the school picker use the same Axon palette as sign-in. Explicit contact consent is required to advance from personal details. Students can browse or search, save multiple ADN interests and edit the list from their profile.

Personal details and Schools of interest are usable in production as of December 20, 2026. Keep the existing directory and saved interests. The next pilot covers Long Beach City College only. Do not add another school's program data until the LBCC workflow is complete.

The [Generic ADN comparison](lbcc-program-review.md) now has a local record evaluator and a reusable read-only view. It compares classes, academic minimums and selection evidence. The default explorer is fictional. A separate private preview can read a limited set of text PDFs. Neither is a live student data service. The manual Selection calculator, Application checklist and Details remain independent. The local comparison now separates ranking and eligibility GPA scopes, detects missing transfer sources, reads posted credentials and estimates science points from completed work. Catalog agreements can resolve matches by school and term. Open questions copy as a complete email. Private answers narrow the draft and label provisional matches without changing the program catalog. The [C-ID pilot](lbcc-program-review.md#course-articulation-pilot) now powers Check a course, the Articulation tab after Details and the private comparison. The college page includes draft Generic ADN notes for combined anatomy and physiology and a campus-specific microbiology match. Estimate the selection GPA from posted prerequisite and supplemental grades, show the included courses and preserve the original all-college minimum. The pilot has no live program decisions. Continue with student onboarding before expanding the college directory.

The LBCC school entry and profile open the [Generic ADN guide](/programs/lbcc/adn/) in a separate tab. The guide can read supported PDFs in memory for a student-reviewed estimate. It has no access to the student account or stored uploads. Keep academic matches distinct from lab documentation and institutional approval.

1. Validate more layouts against redacted ground truth and reconcile transcript coverage, missing institutions and overlapping reports. Add field corrections and rescan existing files with permission.
2. Confirm remaining LBCC evidence rules and add staff verification and counselor assignments backed by scoped access. Pin comparisons to a reviewed cohort.
3. Finish Student Profile for personal information, preferences and interests. Build a separate Student Record for academic history, institution, term, course, units, grade, lab, evidence, corrections and repeat attempts. Feed confirmed records into the same comparison for students and authorized admissions staff.
4. Confirm which courses count toward LBCC ranking GPA, how repeats are counted and which documented equivalencies apply to which terms. Build a school question bank with student review before any delivery. Confirm the Generic ADN page and database map. Resolve scoring and official-record questions before publishing. Once approved, turn the 30-minute interview outline into a prefilled founder and staff form. Store reviews in development, limit staff to their program and keep the two approvals separate.
5. Use the reviewed LBCC program for the application and staff workflow before expanding to another school.

### California school directory

The [BRN NCLEX-RN pass rates](https://www.rn.ca.gov/education/passrates.shtml) table for 2021/22 through 2025/26 supplied the school names on December 20, 2026. Of 100 ADN rows, four were marked closed. The [shared directory](../convex/adnSchools.ts) contains the 96 remaining entries and preserves separately listed campuses. This source omits new programs without first-time testers. It does not establish which programs are accepting applications.

The browser and Convex validator use the same IDs. Review changes against the BRN table, keep IDs stable across name changes and handle retired choices explicitly. The six former sample IDs are omitted when reading a draft and disappear on its next save. No fictional selection is mapped to a real school. School interests remain independent of transcript records.

For directory ID changes, publish the Convex update and the matching frontend together. A client with the previous directory must reload to see the new choices.

## Deferred work

| Work | What to add in a later build |
| --- | --- |
| Transcript extraction | Expand the pilot beyond supported formats, reconcile incomplete records and let students correct the confirmed records. Preserve official and unofficial distinctions. |
| Requirement evaluation | After college and program pages, load versioned requirements by school, pathway and cycle. Explain missing prerequisites, deadlines and points. Distinguish readiness, eligibility and selection. |
| Supplemental questions | Ask for hardship explanations and extra supporting documents when a specific application requires them. |
| Full student dashboard | Replace the basic profile with progress by program, outstanding tasks, reminders, requirements and application status as those features become available. |

Build student tools first, then colleges and program pages, then student applications, then school staff review and decisions. Keep stored feature-map stages and manual completion marks independent.

## Local onboarding review

Localhost and production have four information steps, a saved review and a basic profile. Use fictional uploads and dummy personal information. School and pathway selection can be deferred. Students can add up to 40 attended schools, one PDF per school, one TEAS PDF and up to 40 titled supporting PDFs. The limit is 5 MiB per file. Replacing a file deletes the previous copy. Document history, full previews and individual field corrections are deferred.

Clerk authenticates the session. Convex stores the student, progress, interest IDs, attended schools and uploaded files. The server resolves ownership on every request. Sign out saves the latest onboarding edits before ending the session. A returning student without saved progress starts at personal information. A finished student can edit their profile without starting onboarding again.

| Destination | When it opens |
| --- | --- |
| /student | After sign-in or registration, resolve progress |
| /student/onboarding/personal-information | New account or personal information draft |
| /student/onboarding/colleges | Choose colleges |
| /student/onboarding/pathways | Choose available tracks for each college |
| /student/onboarding/documents | Answer program questions, upload PDFs and confirm extracted details |
| /student/onboarding/review | Return to the saved summary. Only Finish setup marks onboarding complete. |
| /student/home | Finished onboarding, even if files are missing |
| /student/profile | Edit personal information |
| /student/interests#colleges or #pathways | Edit saved interests |
| /student/documents | Add, replace or remove documents |
