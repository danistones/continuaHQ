# Student build plan

## Release boundaries

- Sign-up and sign-in use one email field followed by a one-time code in both environments. Passwords and Google are disabled in Clerk.
- Production sign-in uses Clerk on continua.sh and the ContinuaHQ production Convex deployment. An authenticated student gets a private account record and a sign-out control. The public demo stays separate.
- Test the onboarding workflow on `feature/student-schema` on localhost before releasing it. Start with personal details, multiple schools of interest, Generic ADN and LVN to RN, and optional transcripts for attended schools and TEAS. Save and resume a draft, then show a basic profile.
- Schools of interest and schools attended are independent. Choosing a school is private. Completing setup does not submit an application or share files with a school.

## Student ownership

The development schema follows `users` → `students` → `transcripts`. Clerk owns authentication. Convex identifies the current user by their verified token identifier, which includes the issuer. Email changes cannot transfer a student's data. New student profiles start at `personal` with revision 0. Saving a draft increments the revision, and a completed profile opens at `/student/home`.

Keep names, contact details and interests on the student profile. Keep attended schools separate from schools of interest. Future verified staff memberships can reference a user without creating a student or accepting roles from the browser.

The three development tables are `users`, `students` and `transcripts`. Each student has a required `userId` and version 2. Form fields are optional in storage so an empty profile is valid. The personal step enforces required values before advancing. A missing physical address defaults to the shared mailing address. The app uses `completedAt` to open the home page and removes `currentStep` on completion.

### Upgrading a version 1 deployment

Production remains separate and has not received this change. Never deploy the version 2-only schema directly over version 1 student records. Use the [migration commit](https://github.com/danistones/continuaHQ/commit/b878e1cc37f3d2b88319f3d800474fffa2056089) as an intermediate backend for each older database, including self-hosted development data.

1. Confirm the target and take a verified snapshot including files. Check the legacy identities, students and transcript links for conflicts or orphans.
2. Deploy the intermediate backend with both schema versions. Run its internal `accounts:migrate` mutation with `{"cursor":null}` and pass each `nextCursor` back as `cursor` until it returns null. It handles up to 50 rows at a time. On a self-hosted checkout, run this step against the same local instance and Clerk issuer as before.
3. Check that every original identity and creation date is preserved in `users`. Require every student to have version 2, a valid `userId` and no `accountId`. Compare profile IDs, revisions, completion status and file references. Repeating the migration should create and relink zero records.
4. Deploy the current schema, check a returning student's profile, and confirm all references to the old table have been removed from the running backend. Only then remove the old table in that environment and compare all active rows. Keep the backup and matching migration commit together for recovery.

### Next student work

Review personal details, school interests, pathways, documents and the student profile in that order. For each step, check partial saves, resume, validation, editing after completion, and isolation between students. Keep the production onboarding release separate from local review.

## Deferred work

| Work | What to add in a later build |
| --- | --- |
| Transcript extraction | Read course history and TEAS results, link values to the source document, ask the student to confirm or correct them and persist the confirmed records. Preserve official and unofficial distinctions. |
| Requirement evaluation | After college and program pages, load versioned requirements by school, pathway and cycle. Explain missing prerequisites, deadlines and points. Distinguish readiness, eligibility and selection. |
| Supplemental questions | Ask for hardship explanations and extra supporting documents when a specific application requires them. |
| Full student dashboard | Replace the basic profile with progress by program, outstanding tasks, reminders, requirements and application status as those features become available. |

Build student tools first, then colleges and program pages, then student applications, then school staff review and decisions. Keep stored feature-map stages and manual completion marks independent.

## Local onboarding review

The development backend and feature branch implement four steps and a basic profile. Production stays on the account confirmation screen. The development catalog contains six fictional schools. Use fictional uploads and dummy personal information. School and pathway selection can be deferred. One private PDF per school and one for TEAS are supported, up to 5 MiB each. Replacing a file deletes the previous copy. Document history, previews and extraction are deferred.

Clerk authenticates the session. Convex stores the student, progress, interest IDs, attended schools and uploaded files. The server resolves ownership on every request. Save & exit saves a partial draft and signs out. A returning student without saved progress starts at personal information. A finished student can edit their profile without starting onboarding again.

| Destination | When it opens |
| --- | --- |
| /student | After sign-in or registration, resolve progress |
| /student/onboarding/personal | New account or personal information draft |
| /student/onboarding/schools | Choose schools of interest |
| /student/onboarding/pathways | Choose one or both tracks |
| /student/onboarding/documents | Add schools attended and optional PDF copies |
| /student/home | Finished onboarding, even if files are missing |
| /student/profile | Edit personal information |
| /student/interests#schools or #pathways | Edit saved interests |
| /student/documents | Add, replace or remove documents |
