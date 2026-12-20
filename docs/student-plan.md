# Student build plan

## Release boundaries

- Sign-up and sign-in use one email field followed by a one-time code in both environments. Passwords and Google are disabled in Clerk.
- Production sign-in uses Clerk on continua.sh and the ContinuaHQ production Convex deployment. An authenticated student gets a private account record and a sign-out control. The public demo stays separate.
- Test the onboarding workflow on `feature/student-onboarding` on localhost before releasing it. Start with personal details, multiple schools of interest, Generic ADN and LVN to RN, and optional transcripts for attended schools and TEAS. Save and resume a draft, then show a basic profile.
- Schools of interest and schools attended are independent. Choosing a school is private. Completing setup does not submit an application or share files with a school.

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
