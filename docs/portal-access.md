# One sign-in for students and college staff

**Scope.** Shared email-code sign-in, public student signup, private student records and manually assigned program workspaces. Staff can see their own program memberships and switch programs. An assigned staff member can read student records explicitly shared with their program. Profile navigation and edits are available only to the student. Applications and admissions decisions remain separate. On localhost use /student and /staff. The existing /student link continues to resolve saved progress.

## Where people land

Use one application, one Clerk instance per environment and one Convex deployment per environment. A college is a tenant. A program belongs to a college. The student’s profile belongs to the student across all schools.

| Address | Purpose | Entry rule |
| --- | --- | --- |
| `continua.sh/sign-up` | Create a student account | Public. No role or college fields. |
| `continua.sh/sign-in` | Sign in with an email code | Shared by existing students and manually provisioned staff. No role picker. |
| `student.continua.sh` | Onboarding, profile, student record, documents and later applications | Active student. Resolve the latest saved step or open home. |
| `staff.continua.sh` | Program workspaces | Active staff with a current membership. Select a program if there are several. |

A student who follows a staff link returns to their student area without seeing staff content. Staff who open a student link return to their workspace without creating a student profile. For an unverified, inactive or unassigned account, show the appropriate verification or access message with a way to sign out. Never send an unauthorized user back and forth between portals.

## Resolve access before creating records

1. Authenticate with the [shared Clerk session](https://clerk.com/docs/guides/development/deployment/production). Verify the identity in Convex. Look up the user by verified issuer and subject. An email change must never transfer a role.
2. Resolve account status and role on the server **before** calling the student provisioning path. The existing student-only access check rejects staff, so adding a DNS alias alone will not enable staff login.
3. For a verified new student registration, create one user and profile together and enroll the student once in the onboarding email sequence. Preserve recovery if the browser closes. An unknown login alone must never grant staff access or automatically convert a pending staff identity to a student.
4. Provision staff manually in Clerk and Convex before first login. Assign each membership separately as program director, program coordinator or counselor. Keep the existing separate-identity rule until there is a deliberate design for dual-role accounts.
5. Return only a portal destination and the authorized context. Use a fixed route map for redirects. Recheck authorization whenever the user changes programs or resumes a stale link.

## What each college can see

- Use Convex IDs to link memberships to programs and programs to institutions. Both hosted deployments had zero staff memberships before this schema change. For a separate installation, migrate any free-text program references before applying the stricter schema. Store the staff role on the program membership so one person can have different responsibilities at different programs.
- Resolve the institution from the authorized program. Scope every query, mutation, export, file link and background task to the permitted resource and action. Validate the resource’s program even when a caller supplies a valid ID. Follow [Convex function authentication](https://docs.convex.dev/auth/functions-auth).
- Saving a college, selecting a pathway or uploading a document shares nothing with staff. Contact permission for account messages is separate from permission to see records. Grant a counselor access only to an explicitly shared scope. Give reviewers the application snapshot submitted to their program, never the student’s entire private vault by default.
- Keep domain registration, email routing and permissions independent. Restrict production Clerk to [allowed app subdomains](https://clerk.com/docs/guides/dashboard/dns-domains/subdomain-allowlist). A sending domain grants no portal access. Existing email links at `continua.sh/student` resolve the current role after sign-in.

## Student-initiated sharing

Match the institution code to the directory school ID and the program code to the pathway suffix. For example, the Generic ADN pathway uses `long-beach-city-college` and `adn`. A different code, an inactive program or an inactive college cannot receive a new grant. Membership checks apply to the roster and every individual record read. The server verifies the student's active account, document consent, selected pathway and grant on each read.

Use Student record → Record access to share or revoke. This grants all assigned staff of the chosen program read-only access to the live record described in [Student build plan](student-plan.md#student-record). No documents or notifications are sent. Test with fictional accounts only. Confirm that stopping sharing clears an open staff view, and a member of a sibling program cannot open the same share ID.

## Manual staff setup

1. In the correct Convex environment, call the internal mutation `portals:addInstitution` with a unique code and name. Save the returned ID. Use `portals:addProgram` with that institutionId, a code and a name. Repeating the exact registration returns the same ID.
2. Create a staff identity in the matching Clerk environment. Do not use public signup. Record its Clerk user ID and keep the identity separate from any student account.
3. Use `users:assignStaff` with clerkUserId, the returned programId and one of `program_director`, `program_coordinator` or `counselor`. Repeat to add another program or change the role within one program.
4. Remove an assignment using `portals:revoke` with the Convex userId and programId. Revocation updates active workspaces. The last revocation leaves a staff account with no access.

## Release checks

Use fictional records for two colleges and at least two programs at one college. Exercise each case on a development host before publishing any app hostname.

| Scenario | Expected result |
| --- | --- |
| New student, two tabs, recovery retry | One user, one profile, one email sequence |
| Returning student, unfinished or finished | Saved step or home, no new registration |
| Staff signs in before assignment | Access withheld, no student record or email |
| Staff has more than one membership | Only assigned programs appear. Switching programs recalculates permissions. |
| Student opens a staff URL or changes a role in a request | No staff data or elevated access |
| Reviewer changes the resource ID to a different program in the same college or another college | No data, file access or export |
| Student saves a college or checks contact consent | No new staff access |
| Membership is revoked with a tab open | Further reads, downloads and writes fail. Clear the previous workspace. |
| Old student link, demo link or sign-out | Preserve saved progress and public routes, including /adn and /v2. Clear private state on sign-out. |
