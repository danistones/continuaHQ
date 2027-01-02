# Student build plan

## Release boundaries

- Sign-up and sign-in use one email field followed by a one-time code in both environments. Passwords and Google are disabled in Clerk.
- Production sign-in uses Clerk on continua.sh and the ContinuaHQ production Convex deployment. Authenticated students can resume onboarding or open their profile. The public demo stays separate.
- Test on localhost against Convex development before releasing to main. The release includes guided document review and cross-document name checks. The guide and its catalog remain independent of private student data.
- Schools of interest and schools attended are independent. College selection lists your name and progress. Completing setup shares a read-only record with staff of selected programs. The current notice includes program PDFs for admissions staff. Submitting an application is a separate step.

## Auton onboarding release · December 30

The production student route loads [the five-step flow](../src/onboarding/flow/local.js) through the shared Clerk and Convex providers. The [release notes](../scripts/document-package/README.md) describe how to verify the deployed code. The signed-in app uses its environment's own student records, uploads, guide revisions and cohort dates.

Convex saves science picks by program, release, school, file key, upload time and row index. The client reads the current program guide and its versioned catalog. It derives highlights on demand from the selected original course row. A page and course are eligible for highlighting only while the source version matches. The PDF reading copy places the same marks over a rendered page. Uncertain locations retain the page reference. Source files are unchanged.

The planning counter uses the published maximum and score bands. Partial science credit depends on program policy. The file total uses matched graded courses. After at least one posted science grade, the projection assumes A grades for the remaining courses using known or average converted units. External course certificates and unconfirmed claims count only toward a projection. Relevant course evidence is listed in the report. An overlapping or missing GPA range remains for college review. Verify LBCC’s 2.75 overlap and the gap between 3.00 and 3.30 before enabling official scoring.

The sign-in page and both portal hosts share one loading screen through verification, role routing and the first data queries. The authenticated destination and tester banner appear together. The completion animation still belongs to the transition from review to the student portal.

## Student ownership

The [student schema](../convex/schema.ts) remains version 3. The directory, source selections and file checks are additive. Match the client to the deployed functions. Older upload arguments and the previous Skip action are retired.

| Table | Fields and rules |
| --- | --- |
| `users` | `tokenIdentifier` (issuer and subject), `clerkUserId`, verified `email`, `role` (student or staff), `status` (active, suspended or pending_deletion), `createdAt`, `updatedAt`, `lastSignInAt`, `clerkUpdatedAt`. A provisioned account can await its first verified email or sign-in. |
| `institutions` | Unique code, name and active status for a college. |
| `programs` | Institution ID, code unique within the college, name and active status. |
| `programMemberships` | One staff membership per pathway. A shared `groupProgramId` links the pathways in a single assignment. Roles are `program_administrator`, `program_director`, `program_co_director`, `program_coordinator` or `counselor`. |
| `ownerAccess` | One expiring dashboard session digest and failed attempt times. Admin access is independent of Clerk student and staff identities. |
| `staffInvitations` | Recipient, college, program, reviewed pathways, role, provider reference, expiry and acceptance or cancellation state. Clerk handles the ticket. |
| `students` | `userId`, `schemaVersion`, `firstName`, `lastName`, `preferredFirstName`, optional `otherNames` (first and last name pairs), `dateOfBirth`, `phone`, `mailing`, `physical`, `contactConsent`, `contactConsentAt`, `documentConsent`, `documentConsentAt`, `transcriptCoverage`, `pendingName`, `schools`, `pathways`, optional `cohorts` (program and entry term), `responses`, `documentRequests`, `documentsDeferred`, `currentStep`, `revision`, `completedAt`. |
| `collegeDirectory` | Public IPEDS `unit`, canonical `name`, optional `campusName` and indexed `search` text. An attended college can be outside the ADN directory. |
| `transcripts` | `studentId`, `collegeId` (IPEDS UnitID), `school`, optional `awardExpected` and optional `file`. Each attended college has a primary slot and optional additional PDFs with a stable `fileKey`. Legacy rows need a directory match. |
| `teasTranscripts` | `studentId`, `file`. One primary exam report and additional reports with a stable `fileKey`. |
| `supplementalDocuments` | `studentId`, `label`, `file` and optional `requirement` with a program and key. Additional files in a group have a stable `fileKey`. Covers all other supporting PDFs, including high school evidence. |
| `recordCourses` | Student, IPEDS college ID, server-resolved college name, course code and title, term, units and system, lab format, status, self-reported grade and last update. |
| `infoSessions` | A program’s information sessions, Pacific check-in windows, meeting details and admin activation state. |
| `attendanceChallenges` | Temporary email verification for an admin-assisted attendance entry. Requests expire after ten minutes and store no raw address or code. |
| `pendingAttendance` | Legacy admin entries awaiting verified signup. Existing receipts retain their code and original session. |
| `programAttendance` | A student’s program attendance, local date, source session, server time, meeting format, preferences and private receipt. |
| `applicationProgress` | One draft or submitted status per student, program and cohort. |
| `applicationPackets` | Signed application, exact program and cohort versions, results and attachment list. |
| `applicationFiles` | Retained PDF versions and hashes for the submitted application. |
| `recordShares` | Student, program workspace, exact selected pathway and time of the sharing grant, and notice version for automatic grants. |
| `studentEmails` | One welcome, a five-minute checklist and one consent-based reminder after 48 hours of inactivity. Finishing setup cancels pending follow-ups. See [student email](student-email.md). |

Convex supplies each row’s ID and creation time. Each file stores `storageId`, `name`, `size` and `uploadedAt`. New files include `checkedKind` and structured `reading`. The optional `confirmedAt` belongs to the earlier manual workflow. Current observations use `uploadedAt` for version tracking. The server derives ownership from the authenticated session. `documentsDeferred` is a legacy field cleared on save.

### Account closure

The [account closure workflow](account-deletion.md) runs in development and production. The Accounts tab in Admin requires an exact account review, typed confirmation and admin code. A confirmed request, operator action or verified Clerk deletion event blocks access and registration recovery. Cleanup removes the private profile, draft work, visits and unused uploads. A signed application keeps its evidence and admission status. A retained student reference has a null user ID and a retirement timestamp. It has no sign-in access. Admin shows local completion separately from provider exceptions. College-specific disposal policy still needs approval.

### Identity and permissions

Clerk is authoritative for identity. Use the [token template](../README.md#student-schema) for signed primary email, verification and timestamps. The app matches only the verified issuer and subject. Stale Clerk updates cannot overwrite a newer email. The client requests the named `convex` JWT on initial login and refresh, including when Clerk already puts the Convex audience on the default session. The server requires a verified primary email before creating or reading a profile. Missing email claims are reported separately from staff or inactive accounts. Every 15 minutes, each environment refreshes its linked users without changing roles or student progress.

Public registration always creates an active student with a linked profile. The app creates both in one transaction when a verified session connects. If the browser closes before connecting, a five-minute recovery job checks the last 24 hours of public registrations. Clerk's student registration source tag only selects candidates. The server verifies the primary address and status with Clerk and checks Convex ownership again before inserting. A client cannot assign a staff role. Existing profiles, consent and progress survive duplicate requests.

For a confirmed older public signup that predates the tag, an operator may run the internal `clerkSync:recoverSignups` action with that account's `legacySignupId`. This requires a signed-in, verified Clerk user and checks the existing Convex account. Never use this for staff.

The [admin portal](owner-access.md) invites a separate staff identity and grants the reviewed pathways after verified acceptance. The admin and assigned program directors can publish rules. Only the admin manages cohorts. The [staff portal](portal-access.md) shows assigned programs and roles. Staff cannot access the student workflow. A configured admin with an existing student profile can still open that profile without gaining staff membership.

### Onboarding rules

New students begin at `personal-information` with revision 0. Drafts autosave to Convex after a short pause. The server advances the checkpoint only after validation and rejects stale revisions. Contact and document permissions start off. Saving a draft is allowed without consent. Continuing requires both checkboxes. Convex records separate grant times. Withdrawing permission through the completed profile clears the timestamp. Never infer permission from a verified email, a phone number or past completion.

Both addresses support `street`, optional `unit`, `city`, `state` and `zip`. A null physical address follows the mailing address. The [shared validators](../convex/setup.ts) trim extra spaces, preserve name spelling, capitalize state codes, format ZIP+4 and store completed phone numbers with a country code. Dates of birth use YYYY-MM-DD. Partial drafts can contain incomplete values. A completed profile has `completedAt` and no `currentStep`.

Personal information and Edit profile offer **Same as mailing**, **Street address** and **PO Box**. The form keeps alternate entries in memory until the student leaves. Only the selected address is saved. A PO Box uses the existing first address line, preserves leading zeroes and requires a box number to continue. The mailing line also accepts a PO Box. The optional `boxName` chooses a preferred or other profile name. When unset, the recipient follows the legal name. The optional `boxStreet` supports post office street addressing, displayed with UNIT and the box number. Existing records need neither field. Switching back to an ordinary street clears both in storage. Review, the profile and authorized application mailing details use the same formatter.

The Personal form and the Convex save handler share field checks. Incomplete drafts can autosave, but advancing requires valid personal details, all applicable address fields and both permissions. Errors appear beside affected fields, with a shortcut to the first problem. Throughout setup, connected step markers, the title and navigation stay visible while the form body scrolls.

### College and pathway intake

The student portal requests version 2 of the onboarding view over the existing version 3 student schema. The saved checkpoint controls routing. The older personal and schools routes remain valid entry points. Legacy checkpoint and pathway names are read in their current form and converted on the next save. There is no destructive migration. A browser running an old form must reload after a new form saves.

[Program intake](../convex/intake.ts) pairs each pathway with its college. The directory establishes ADN availability. LBCC Nursing also offers LVN to RN. Published requirements drive onboarding, and the Generic ADN guide supplies scoring to the student and staff estimates. LBCC has a [Generic ADN rubric](https://www.lbcc.edu/pod/multicriteria-worksheet) and separate [bridge requirements](https://www.lbcc.edu/pod/lvn-rn-application-info). For lottery programs, configure required evidence and omit scoring questions. A trusted operator can use the internal mutation `onboarding:setDocumentRequests` with a student ID and the complete list of program and label pairs for selected pathways. The same document title is shared across programs. There is no staff-facing assignment screen yet.

**Entry cohort.** Pathways lets students choose one target term per college and pathway. Open and upcoming cohorts come from published rule versions in application-date order. Before a program has configured its first cohort, its dated public guide can supply the term. A single option is preselected. Where dates are unavailable, the pathway remains selectable. Students can update a target in Profile → Pathways. Existing closed choices are retained for reference. Unpublished terms and mismatched rule snapshots cannot supply scores.

The target follows the student through Documents, Review, program fit, Comparison and the point tracker. A shared prospect appears with a target in the staff pool. Choosing a term never creates an application or reserves a seat. An application keeps its recorded cohort even when the profile changes. Deploy the updated Convex schema and functions before the web client.

Students select at least one college and one pathway per college. Removing a track drops its target term and answers and hides its requests. Uploaded PDFs remain privately manageable. Continue from Documents and Complete on Review both check the current requirements on the server. Comparison cannot bypass previous steps. Drafts still autosave and sign-out preserves progress. Only Complete on Review finishes onboarding. It does not submit an application.

Students can select LBCC Generic ADN, LVN to RN or both. The bridge has its own [public requirements](/programs/lbcc/lvn-rn/) and license checklist. It does not use the Generic ADN points rubric. In Documents, start with college transcripts. After the first verified transcript, students confirm coverage or identify all remaining colleges in the directory. Each missing record has its own transcript row. Adding, removing or filling a slot prompts a new coverage check. A student may finish with explicitly outstanding colleges.

Next comes the pathway’s TEAS requirement. For [LBCC Generic ADN](https://www.lbcc.edu/pod/adn-application-info), an associate degree or higher on a verified transcript makes high school proof optional. Only posted degrees can do this. The program questionnaire and other evidence follow. Each selected supplemental course records its own source under `responses[].sources`. A college selection points to a specific transcript by UnitID. External courses each request a certificate. Supporting uploads appear below the matching choice. Students can link other evidence to a program requirement or leave it unassigned.

### Attended college directory

The [directory importer](../scripts/college-directory.py) pins the [NCES IPEDS 2024 directory](https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip) by digest. With matching development-only `CONVEX_DEPLOYMENT` and `CONVEX_DEPLOY_KEY` in the operator environment, use Node 24 and Python 3 to run `node scripts/import-directory.mjs`. A local copy of the ZIP may be passed as the first argument. The import upserts 6,072 schools by UnitID. Check name, abbreviation, city and duplicate searches. Missing institutions need operator review. Students cannot add free-text names.

The importer derives a shorter campus name only when the leading acronym agrees with the system name in IPEDS and the shorter name is unique. Refresh the directory after deploying the optional campus field. The reader matches a full institutional heading or labelled institution field against the selected directory entry. It excludes transfer sections and recipients. The stored issuer and courses keep the canonical college name.

For a production release, deploy the new Convex functions and Node dependencies, import the reviewed directory and [guide](lbcc-program-review.md#public-guide) into that deployment, then release the matching client. Verify directory search and the eight supplemental subjects before switching clients. Existing students can match older college names and replace unchecked files without losing prior readings until a replacement succeeds.

### Reading and evidence

Personal information includes a separate account permission for storing PDFs and sending them to Reducto. Returning students without that grant must review it before uploading. Convex checks ownership, the current permission and the upload slot before reading, then rechecks before saving. PDF.js checks the page count. If the reader fails to start, a bundled parser checks the page tree without extracting content or ignoring encryption. Password prompts and the 40-page limit have separate messages. The [backend release checks](../scripts/document-package/README.md#pdf-upload-health) run `pdfMonitor:run` automatically after a push and every five minutes in Convex. They exercise PDF.js, the bundled fallback, the 40-page boundary and invalid input with synthetic files. The latest result and most recent incident share one `pdfUploadStatus` row per environment. The checks use no student data, file storage or provider credits. Only Reducto R-1 extracts content. The server sends a neutral filename and requests temporary results. Reducto may retain uploaded files even when validation fails or the student deletes a file here. Its deletion endpoint is unavailable on the current plan. Students can withdraw permission in their profile. Old files stay in place and are never resubmitted automatically. Newly captured fields such as program history appear on the next upload.

Store `REDUCTO_API_KEY` as a server secret on each Convex deployment. A missing key or service failure stops the upload. Each accepted file version records the reader, consent version, server timestamp, extracted observations and source pages. The reader checks the document category and verifies the transcript issuer against the selected college before storing bytes in private Convex File Storage. The database references that file and stores structured observations. An incorrect issuer, invalid exam report or missing high school evidence blocks that upload. Other readable supplemental evidence can be saved for school review. The app uses posted awards independently from program history. A missing expected award keeps the verified transcript and creates a discrepancy in Notes.

In the local review workflow, submitted applications stay In review until staff admit, waitlist or decline them. A saved GPA check alone never changes the admission status. Offer responses leave session attendance untouched. The synthetic walkthrough allows supporting evidence before signing and uses the same selection criteria for Points and the document filter.

The student record shows the Continua ID beneath the legal name. If the student checked in, only the most recent session’s code, date and program appear there. Earlier check-ins remain on file for verification and cohort eligibility. Each confirmed session also indexes the prospect for that pathway without creating a draft application or enabling transcript access. Staff can filter the pool by attendance and review GPA selections and document evidence separately. The [applicant pool contract](staff-workspace.md#applicant-pool-contract) covers the development sync and historical listings.

The student's own profile displays the complete personal information from setup, including date of birth, both full addresses, phone, verified email, names and permissions. When the addresses match, both display the current mailing address. The staff record does not expose these additional details.

Students can add former names and alternate spellings in Personal information or Profile. Each document check compares the extracted holder with the legal name, the preferred first name paired with the legal surname, and each complete additional name. It never combines parts of two additional names. Saved documents are checked again from their existing readings when the profile changes. Missing holder information remains unknown. A name match does not verify identity or change the legal name used for filing.

When a labeled holder name differs, a student can cancel or declare their own alternate name for review. Convex holds the parsed result for up to ten minutes. The challenge is bound to the admin, grant, declared names, destination, file version and PDF bytes. No new PDF is stored in Continua until the discrepancy is resolved. Unknown names are shown in Notes. An acknowledgment does not establish identity. Notes are derived from the student’s private structured records. No staff access is added. Page numbers start at one.

[Evidence checks](../convex/evidence.ts) run immediately against the current draft, all linked readings and catalog matches. Convex runs the same logic on saved records. Review separates student actions, pending grades and decisions for the college. Routine matches start collapsed. The credential check distinguishes a dated award from its eligibility under the published rubric. A concentration in academic program history cannot establish conferral. A match references the file version and page. Changing sources, removing an answer or replacing a file invalidates stale matches. A confirmed program note with a structured `completion` rule can accept an exact provider and course or a listed alias. Other external certificates stay in review. A matching transcript and certificate count once. A file match cannot establish authenticity.

Transcript details put missing grades and incomplete courses above graded terms. The latest graded term opens by default. Degrees, certificates and academic program history are available on demand. Source controls reveal filenames, dates and page references on hover, tap or keyboard activation. Notes prioritizes unresolved items and groups routine checks by document. The credential question shows only posted awards. A declared program of study cannot confer points.

The pilot recognizes specific LBCC and LACCD layouts, graded UCLA quarter courses, totals and awards, and dated ATI TEAS 7 reports. Other colleges can be recognized by their issuing header and labeled course, credit and grade columns. Tables with separate attempted and earned units use attempted units for the course and printed institutional GPA units for the cumulative average. Unrecognized layouts need review. Keep raw text out of the database. Uploads are limited to 40 pages and 5 MiB. The schedule step has been removed. Existing schedules remain in Other documents. Only explicit enrollment rows are retained. They never confer grades, GPA credit, points or proof of graduation. Use synthetic records during this pilot.

**Review and finish** combines colleges with pathways and replaces file inventory with preliminary program points. The review uses the Documents evaluator for each published program. Undocumented estimates and optional choices stay separate from awarded points. Students can inspect each applicable criterion, open a specific task or return to Documents. A saved document is never shared with a new program just because a score was displayed.

Review edits return to Review. Personal changes use a validated draft while retaining the checkpoint. School, pathway and document changes enter the corresponding Convex checkpoint and follow the usual server checks. After a new college, students choose its pathway. Other intermediate steps run without rendering an editor unless a check fails. The completion animation waits for both a successful finish and the profile checkpoint. No application is submitted.

The portal welcome brings in six nursing portraits over a 5.4-second recap of the saved profile, programs and outstanding tasks. The recap names the chosen program and shows the portal task count. A single task can name the action, such as uploading a TEAS report. The student header and final greeting use the same wordmark. The gradient stays still. After the account is ready, a brief diagonal shine draws attention to Open student portal. The welcome stays until the student opens the portal. A standalone preview at /welcome-preview.html on the Vite development server replays the same component with synthetic data. It waits for the finish mutation and the home checkpoint. The portal mounts behind the welcome to start its own data subscriptions. Students can skip the recap after the save. The welcome creates no new tasks or applications and writes no additional records. An unsuccessful save keeps the review and its confirmations. Returning students see a short staggered portal entrance without replaying the completion sequence.

Completion marks are navigation state. The browser stores only account-scoped digests for each confirmed section. Matching confirmations survive a reload or a visit to another section in that browser. A changed program, document, course, published scoring revision or estimate invalidates the relevant confirmation. The browser stores no copies of applicant details in these markers. Convex remains authoritative for the profile, document selections, completion, access and task gates.

Review and Home show the document estimate alongside a projection that assumes selected items qualify. Both use the same grades, exam scores and documented hours. The projection uses distinct subjects and worksheet limits. Evidence coverage divides the document estimate by the projection, rounds to a whole percent and is omitted when the denominator is zero. This ratio describes point coverage only. It cannot establish the accuracy of extraction, eligibility or admission chances. The projection never changes the student record or the Comparison score.

The document estimate is calculated from current server-checked uploads at render time. It uses the published Generic ADN rubric. A supplemental class can count once for two points, up to ten. The questionnaire alone earns no points. Matched evidence for a credential, volunteer hours, honorable discharge or foster care can support a provisional estimate. Ambiguous bands, language eligibility, financial aid categories, prior application timing, residence and other unverified criteria require review. These are untrusted student inputs. Admissions must independently verify source records before any official decision.

New files use the format `Surname, F - Document - College.pdf` with the college suffix for transcripts. The private storage ID distinguishes files with similar titles. A district transcript can match the district or a campus on a credit row. Existing college files without a reliable issuer must be replaced before use. A shared document such as a FAFSA upload appears under all corresponding selections. Linked supporting PDFs are checked against the selected requirement. A type match alone cannot establish financial, military or other eligibility.

The reader compares abbreviated titles through the published catalog for the sending and receiving colleges, term and applicable C-ID. A missing grade shows as pending and earns no points. Held or incomplete sequences cannot establish a shared designation.

### Reducto comparison on localhost

The operator-only benchmark uses Node 24. Store `REDUCTO_API_KEY` in the ignored, private `.env.reducto.local` file. Keep this key out of Vite and Vercel. The local benchmark does not use the Convex secret. Run `npm run reader -- --redacted /path/to/redacted.pdf` with one or more **already redacted** copies. The flag acknowledges that Reducto receives those PDFs and may retain them. It does not redact them. Confirm the scope before each run. This account did not support API upload deletion in testing.

The script compares the local PDF text with Reducto R-1, keeps the report in process memory and serves it on loopback for ten minutes. It never writes to a student profile. Review differences against the source, including missing rows. Both paths use the same field parser, so reader agreement alone cannot validate completeness. Use the local text baseline only for operator comparisons. Production has no local extraction fallback.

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

### Student Record

After setup, **Student record** opens the separate record at `/student/record` locally or `/record` on the student host. **Student profile** returns to the profile overview at `/home` on the student host. The personal information editor at `/profile` also links directly to the record and prompts before discarding unsaved changes. The public demo has no access to these queries.

- The overview identifies the student by legal name. **Select program** compares one college and pathway without changing interests or granting access. With no selection or guide, fit is N/A. The student and authorized counselor use the same table. Staff are read-only and scoped to their workspace. In development only, the student can open the record from a direct link during setup. Onboarding remains at its saved step and sharing is disabled until completion.
- **Coursework** groups attempts by teaching college, then by newest term. Program filters use the selected pathway’s published requirements, course mappings and C-ID catalog. A program label shows relevance for planning. Only the LBCC Generic ADN guide currently provides matching rules. Other pathways display an unavailable state.
- **Add course** uses a directory selection and stores student-reported coursework separately. Planned and in-progress attempts have no final grade. A transcript row with the same college, normalized course code and term takes priority in the table. The student can still edit or remove the earlier entry. Different terms stay separate.
- The pencil and “No transcript yet” identify manual entries. An explicit IP mark or reported enrollment counts as in progress within the term window. In the absence of exact section dates these windows use January–March for winter, January–June for spring, May–September for summer and August–December for fall. Earlier IP rows need a grade. Future IP rows are planned. A blank grade alone is insufficient to infer enrollment.
- **Attempt reconciliation** groups known teaching college, course code and academic term. Standard spacing, case and numeric padding are normalized. Distinct campuses, lab and honors suffixes and different terms stay separate. Incomplete identities stay separate too. The table numbers repeated attempts in chronological order, excluding future plans. A matching manual entry stays accessible under Matching sources. No files, corrections or earlier attempts are deleted by grouping.
- **Check sources** opens when readings disagree on grades, units, unit system or lab format. Conflicting values remain blank and the program match is withheld. The student can inspect and correct individual readings. The counselor can inspect the same sources. Estimates use the original documents, collapse identical reports and matching rows, and pause for overlapping issuers or incompatible details. The college still sets the repeat policy.
- **Course history** records student, actor, source, action, time and before/after fields in `recordHistory` within the edit transaction. Restore original writes a new event. Removing a manual attempt preserves its history. The student can inspect earlier versions in Corrections. These audit entries start with the rollout.
- **Course syllabi** use `courseSyllabi` and private file storage. Upload through Correct course or Edit course, independently of a grade change. The existing document permission and Reducto checks apply. Each syllabus is bound to a manual attempt or a specific transcript version and row. A saved PDF remains in the profile’s Documents section if its source is removed or replaced. Students manage downloads and deletion. Counselors see metadata only.
- **Student profile** groups transcripts, exam reports, supporting files and course syllabi in Documents. View courses opens the record filtered to that transcript. Next steps separates immediate actions, pending transcript grades, future college review and matched evidence. College review here describes checks that will happen after applying. No submission or college response is inferred.
- Select the initials beside the welcome message to preview and save a profile photo. The browser sends a square JPEG of up to 512 pixels to the signed-in Clerk account. The image link can be shared. Removing the photo restores initials. This image stays separate from application documents.
- **College review** groups linked files by program and criterion. The tracker opens at that criterion. Included points contribute to the file estimate. Possible points show only the remaining value of linked selections under the published limits. A shared upload can support multiple claims. Unresolved volunteer totals show a maximum until the hours are reconciled.
- **Student record** contains Coursework and Corrections. A pencil beside an edited value opens the original, current value and date on hover, tap or keyboard activation. A lab change appears beside the lab format. **Corrections** shows the original values, current changes, date and optional note. Each file can carry a `corrections` array keyed by reading item. The server checks ownership, upload timestamp and last edit. Restore clears the active correction. Replacing or removing the file retires its corrections. Student entries and edits never modify the extraction or the documented points.
- **Record access** shows whether each program has access. Completing setup or adding a pathway under notice version 2 automatically shares the record with staff in that active program. Admissions staff can preview eligible program PDFs, including new uploads and replacements. Contact information and the mailing address require current contact permission. Counselors receive the academic projection without originals or contact fields. No individual file switch is available. Earlier grants retain their previous scope until the student confirms the updated notice once in Record access. Private or revoked choices stay private. A reminder on the student home page links to the updated disclosure for earlier limited grants. Full access stays on while a pathway is active and selected. Removing that pathway ends live access. To change contact or document permissions, first remove all pathways with full access. Signed packets keep their own snapshots. See [portal access](portal-access.md).

### Point tracker

The **Student tools** menu contains **Student record** and **Track points**. The latter opens the program picker at `/student/points` locally or `/points` on the student host. The arrow beneath a profile estimate goes straight to that program. **Files** shows the estimate supported by uploads. **Projected** adds potential points for selections that still need evidence.

Each criterion has a scoring information icon beside its title. Hover, focus and press Enter, or tap to read the rule. The GPA breakdown shows the grade value, units, grade points and scoring band. It identifies transcripts that contributed no grades and explains why.

An exact campus and course mapping for estimates can contribute to a provisional GPA when the live catalog lacks a descriptor. Transfer approval and lab verification stay pending. An adverse decision, conflicting matches, a known lab mismatch or failure to meet the academic rules still blocks that estimate. The profile lists each pending course once even when it contributes to two GPAs.

The public program guide, onboarding, review, profile, Comparison and tracker use the published Convex rules for the selected school and pathway. Unpublished staff edits stay private. Planning uses the open or next confirmed cohort matching that revision, then the most recent matching cohort if all have closed. If none match, dates come from the published guide when available. Staff review of a specific cohort uses its saved rule version. Generic ADN is the only integrated points guide so far. The LVN to RN pathway has its own requirements and does not inherit Generic ADN scoring.

The published questionnaire, evidence rules, award levels and projection mappings live in `programGuides.guidance.calculation`. Each version in `programRuleVersions` archives the guide used by that rubric, including its catalog version. Staff scoring for an application uses the exact version and cohort dates. A missing or inconsistent archive leaves scoring unavailable. Student planning uses the current publication. Transfer scenarios are temporary and displayed separately from documented points.

The synthetic applicant test in `tests/portals.test.mjs` checks documented points across Comparison, the tracker and the staff pool. It changes a TEAS band, then changes the exam window and verifies the earlier cohorts retain their results. It also checks that withdrawing record sharing hides all scores. This covers identical evidence under the same rules. [Applications](student-applications.md) preserve the reviewed evidence and scores separately from live planning estimates.

**Review files** lists every checked upload, including documents without a scoring criterion. It shows where each file contributed and where further review is needed. A title recognized on a certificate does not establish provider approval. Repeated award titles can be highlighted when one match appears in a clearly labeled award section.

The split viewer resolves only the current student’s active file and upload timestamp. It checks the storage digest on open, keeps the bytes in memory and loads the PDF renderer only when needed. It highlights unique text rows, falls back to a bounded Reducto region when available and otherwise shows the referenced page. Matching an issuer heading or stored digest cannot prove issuance. Counselors have no new document access. The reusable review component accepts a separate authorized loader.

The Documents step includes a volunteer section. Students can add up to eight PDFs per group one at a time, keeping the existing file size, page and supplemental limits. Remove additional files before deleting the primary. Each replacement invalidates the old preview reference. Inconsistent readings pause the estimate. [LBCC settings and unresolved questions](lbcc-scoring-parameters.md) cover all 11 criteria. Release the Convex functions and the school and pathway index before the student bundle when possible. During a staggered release, an older profile response uses the published pilot guide only when the college, pathway and rule revision agree. Cohort overrides require the new backend. Profiles with per-program evidence always use the server mapping.

### Student applications

Implemented on the feature branch. Students can use **Apply** or **My programs** on their profile to select a published cohort. A student adding a college can choose pathways and cohorts after saving it. Drafts keep the score, document status, prerequisite count and navigation in view. Coursework shows the source college and class, separates lab and transfer verification from matching, and lists ranking GPAs and exam points. Uploaded evidence can be reused. Missing selections prompt for a PDF and block Review on the client and server. Students can jump between sections, sign during the application window and reopen the receipt. The [information session form](information-sessions.md) records attendance when a verified student submits their details at the end of a session. Nursing sessions use a shared program schedule with an optional custom title. Admins can edit active sessions without changing the QR link. Students can submit after 90 minutes or when the admin opens submissions on the session date. Forms close at midnight Pacific. Admins can reopen a session until the deadline, expand nonempty rosters, record attendance after student email verification, navigate earlier visits from code search and print two flyers per sheet. Admins see conversion for each session. Directors and co-directors can review aggregate counts within their assigned pathway. Each student can recover their private code from the session link after closing. The selected pathway receives attendance and the application prefills the latest eligible date. The [application checklist](student-applications.md) describes college requirements, evidence access and release checks. No filing through an external college portal occurs.

Manual attendance uses the existing admin session and a student email challenge. Convex links verified attendance to the student and selects the latest eligible session for the application. Repeat visits retain their own receipt codes. The admin gallery simulates five past sessions separately from connected data.

The local [session analytics](information-sessions.md#unique-attendees) view compares first-time and returning attendees across the selected program. It tracks saved onboarding starts and completions, draft applications, submissions, admission offers and college-confirmed enrollments. Directors and co-directors can confirm or correct enrollment on an admitted application after checking the college roster. Staff reports stay within the assigned pathway. Automated admissions decisions and registrar imports remain out of scope.

### Applicant profile review on localhost

Run `./Start-Applicant-Review.command` for an isolated synthetic profile. Staff can start a highlight directly from a document row, drag to annotate, and return to the matching note from History. The original PDF and staff copy are separate download options. Decisions take place in the PDF viewer. Undo records a new event and recalculates the estimate. A saved GPA review or preliminary file decision updates the program estimate for the student and staff. Signed applications stay frozen. The review queue and Points redesign are separate work. Before any hosted release, reconcile the current deployed onboarding and review modules with the local source and verify both roles on development.

### Next development sequence

1. Complete the staff review workflow before the LBCC demo. Connect a submitted application queue to authorized review events with a reviewer, decision, rationale and time before communicating any outcome. Keep profile pre-reviews separate.
2. Demonstrate a complete synthetic cohort with reproducible scores and a correction history. Include reused course determinations, duplicate attempts, stale evidence and tied scores.
3. Before opening a real intake, verify transfer grading, repeat, equivalency and ranking policy with LBCC, plus the official application channel, transcript delivery and retention arrangements. The owner confirmed the physical phone check-in flow works. Retest the handoff on device later.

### Applicant and check-in workflows

A signed-in QR visitor's unsent contact and pathway answers resume on a same-tab reload. Scope them to the sign-in session, QR token and student revision. Expire them at the Pacific deadline, on sign-out or after successful submission. The form window and server submission checks still apply. No unsent details go to the attendance roster.

Staff can annotate documents with private notes and review exact course determinations in the [staff workspace](staff-workspace.md). Profile score updates feed the student's preliminary program view. Signed packets retain their submission scores.

### Student testing in Admin

Completing onboarding for a selected pathway places the student in its staff pool without a session check-in. Authorized staff with Tester status can switch from **Live** to **Testers** to review practice records separately. The same record-sharing rules apply in either view.

[Accounts](account-deletion.md) supports admin-managed Tester status and a same-login reset for private student practice. The student and staff portals show a full-width “Tester account” banner while the signed-in user has that status. Testers cannot sign production applications. Use hosted development for the submission handoff. Check for dangling references after manual account removal before a pilot.

### Remaining student and program work

Student access uses custom Clerk email and verification forms with Axon blue styling and shared Ingot controls. The synthetic gallery has separate sign-in, sign-up and code states. See [interface decisions and acceptance checks](interface.md) for the interactive preview and the controls selected for each student step.

The updated landing page is live. The three [student emails](student-email.md) have been reviewed. The first two are one-time account messages. Only the reminder requires contact permission. Use verified addresses for delivery. The sender is outbound only until a monitored inbox is configured.

Personal details and the school picker use the same Axon palette as sign-in. Separate contact and document permissions are required to advance from personal details. Students can browse or search, save multiple ADN interests and edit the list from their profile.

Personal details and Schools of interest are usable in production as of December 20, 2026. Keep the existing directory and saved interests. The next pilot covers Long Beach City College only. Do not add another school's program data until the LBCC workflow is complete.

The [Generic ADN guide](/programs/lbcc/adn/) now uses a Convex public guide and a pinned college catalog in development and production. See the [program data workflow](lbcc-program-review.md#public-guide). The separate offline explorer remains available for synthetic and private source review. Changes to release data do not change a student record.

Comparison uses current server-checked readings from the signed-in student. With no usable readings, the student returns to Documents. A new account first needs personal information and both permissions. Finished students edit documents without restarting setup. Selection remains a manual scenario. Its color scale represents a fraction of possible points and has no admission thresholds. The Notes tab follows Articulation and groups pathway-specific guidance and unresolved questions. The guide also shows supplemental subjects in Articulation and Check a course. A missing equivalency stays open for review.

1. Validate more layouts against redacted ground truth and reconcile transcript coverage, missing institutions and overlapping reports. Verify proposed corrections against source pages and rescan existing files with permission.
2. Confirm remaining LBCC evidence rules and add staff verification backed by program access. Use the reviewed cohort when presenting a submitted application.
3. Finish Student Profile for personal information, preferences and interests. Confirm how each program treats repeated attempts and add staff verification history. Feed confirmed records into the same comparison for students and authorized admissions staff.
4. Confirm which courses count toward LBCC ranking GPA, how repeats are counted and which documented equivalencies apply to which terms. Build a school question bank with student review before any delivery. Confirm the Generic ADN page and database map. Resolve scoring and official-record questions before publishing. Once approved, turn the 30-minute interview outline into a prefilled founder and staff form. Store reviews in development, limit staff to their program and keep the two approvals separate.
5. Use the reviewed LBCC program for the application and staff workflow before expanding to another school.

### California school directory

The [BRN NCLEX-RN pass rates](https://www.rn.ca.gov/education/passrates.shtml) table for 2021/22 through 2025/26 supplied the school names on December 20, 2026. Of 100 ADN rows, four were marked closed. The [shared directory](../convex/adnSchools.ts) contains the 96 remaining entries and preserves separately listed campuses. This source omits new programs without first-time testers. It does not establish which programs are accepting applications.

The browser and Convex validator use the same IDs. Review changes against the BRN table, keep IDs stable across name changes and handle retired choices explicitly. The six former sample IDs are omitted when reading a draft and disappear on its next save. No fictional selection is mapped to a real school. School interests remain independent of transcript records.

For directory ID changes, publish the Convex update and the matching frontend together. A client with the previous directory must reload to see the new choices.

## Deferred work

| Work | What to add in a later build |
| --- | --- |
| Transcript extraction | Expand the pilot beyond supported formats and reconcile incomplete records. Preserve official and unofficial distinctions. |
| Requirement evaluation | Extend published pathway rules to application review using each cohort’s saved version. Explain missing prerequisites, deadlines and points. Distinguish readiness, eligibility and selection. |
| Supplemental questions | Ask for hardship explanations and extra supporting documents when a specific application requires them. |
| Full student dashboard | Replace the basic profile with progress by program, outstanding tasks, reminders, requirements and application status as those features become available. |

Keep stored feature-map stages and manual completion marks independent.

## Local onboarding review

Test each of the four steps and Review with fictional information and synthetic PDFs. Try adding up to 40 attended colleges, up to eight PDFs per group, multiple TEAS reports and up to 40 supporting PDFs overall. Try advancing with missing evidence, then supply it and finish. Replacing a file deletes the previous copy. Full document version history remains future work.

Clerk authenticates the session. Convex stores the student, progress, interest IDs, attended schools and uploaded files. The server resolves ownership on every request. Sign out saves the latest onboarding edits before ending the session. A returning student without saved progress starts at personal information. A finished student can edit their profile without starting onboarding again.

| Destination | When it opens |
| --- | --- |
| /student | After sign-in or registration, resolve progress |
| /student/onboarding/personal-information | New account or personal information draft |
| /student/onboarding/colleges | Choose colleges |
| /student/onboarding/pathways | Choose available tracks for each college |
| /student/onboarding/documents | Upload transcripts, confirm coverage, meet program requirements and review automatic checks |
| /student/onboarding/review | Confirm personal information, colleges, pathways and documents. Select Complete to finish. |
| /student/home | Profile, next steps, documents and program estimates after onboarding |
| /student/points | Choose a saved program and inspect each estimate and its supporting files |
| /student/record | View coursework and corrections, compare attempts, plan classes and review staff access |
| /student/profile | Edit personal information |
| /student/interests#colleges or #pathways | Edit saved interests |
| /student/documents | Add, replace or remove documents |
