# One sign-in for students and college staff

**Scope.** Staff and students use email codes. The [owner portal](owner-access.md) manages invitations and program memberships. Program administrators, directors, co-directors, coordinators and counselors share the [applicant pool](staff-workspace.md) for their programs. Assigned directors can also publish program rules. Only the owner controls cohort settings. Staff can switch among authorized colleges and programs. No counselor allocation step exists.

## Where people land

Use one application, one Clerk instance per environment and one Convex deployment per environment. A college is a tenant. A program belongs to a college. The student’s profile belongs to the student across all schools.

| Address | Purpose | Entry rule |
| --- | --- | --- |
| `continua.sh/admin` | Owner-only staff directory and program configuration | A separate 16-character owner code. Changes require the code again. |
| `continua.sh/sign-up` | Register a student or accept a Clerk invitation | The invitation path uses a Clerk ticket. Ordinary registration has no role or college fields. |
| `continua.sh/sign-in` | Sign in with an email code | Shared by existing students and invited staff. No role picker. |
| `student.continua.sh` | Onboarding, profile, student record, documents and applications | Active student. Resolve the latest saved step or open home. |
| `staff.continua.sh` | Program workspaces | Active staff with a current membership. Select a college when there are several, then filter its programs. |

A student who follows a staff link returns to their student area without seeing staff content. Staff who open a student link return to their workspace without creating a student profile. For an unverified, inactive or unassigned account, show the appropriate verification or access message with a way to sign out. Never send an unauthorized user back and forth between portals.

## Resolve access before creating records

1. Authenticate with the [shared Clerk session](https://clerk.com/docs/guides/development/deployment/production). Verify the identity in Convex. Look up the user by verified issuer and subject. An email change must never transfer a role.
2. Resolve account status and role on the server **before** calling the student provisioning path. The existing student-only access check rejects staff, so adding a DNS alias alone will not enable staff login.
3. For a verified new student registration, create one user and profile together and enroll the student once in the onboarding email sequence. Preserve recovery if the browser closes. An unknown login alone must never grant staff access or automatically convert a pending staff identity to a student.
4. Invite staff from the owner portal. Accept a verified Clerk reference once and bind it to the requested program, with a program administrator, director, co-director, coordinator or counselor role. The owner reviews all included pathways at that college before sending. Keep the existing separate-identity rule until there is a deliberate design for dual-role accounts.
5. Return only a portal destination and the authorized context. Use a fixed route map for redirects. Recheck authorization whenever the user changes programs or resumes a stale link.

## What each college can see

- Use Convex IDs to link memberships to programs and programs to institutions. Both hosted deployments had zero staff memberships before this schema change. For a separate installation, migrate any free-text program references before applying the stricter schema. Store the staff role on the program membership so one person can have different responsibilities at different programs.
- Resolve the institution from the authorized program. Scope every query, mutation, export, file link and background task to the permitted resource and action. Validate the resource’s program even when a caller supplies a valid ID. Follow [Convex function authentication](https://docs.convex.dev/auth/functions-auth).
- Selecting a college lists the prospect and progress under the disclosure shown at selection. Protect earlier selections, score visibility and records separately. Student contact permission does not grant academic access.
- Keep domain registration, email routing and permissions independent. Restrict production Clerk to [allowed app subdomains](https://clerk.com/docs/guides/dashboard/dns-domains/subdomain-allowlist). A sending domain grants no portal access. Existing email links at `continua.sh/student` resolve the current role after sign-in.

## Program record sharing

Match the institution code to the directory school ID and the program code to the pathway suffix. For example, the Generic ADN pathway uses `long-beach-city-college` and `adn`. A different code, an inactive program or an inactive college cannot receive a new grant. Membership checks apply to the roster and every individual record read. The server verifies the student's active account, document consent, selected pathway and grant on each read.

Completing setup or selecting a new pathway under the updated notice creates a read-only grant for each matching active program. Student record → Record access lists programs and access levels. Full access stays on for each active selected pathway. The profile and server require removing those pathways before turning off contact or document permissions. Removing a pathway ends its live access. Earlier private choices stay private. The applicant pool lists no contact fields or PDF references.

### PDF previews and personal information

The version 2 notice covers the current and future program documents, including replacements. Only assigned admissions staff can preview eligible originals. A preview checks the active membership, program, document permission and exact file version before retrieval and again when recording access in applicantDownloads. Students cannot change individual PDF settings. Version 1 and older grants still honor previously authorized versions until the student confirms the updated notice for that program.

The applicant profile shows contact information and mailing address only with the updated notice and current contact permission. Counselors receive the shared academic projection without originals or contact fields. A PDF itself can contain personal information. Signed applications use the submitted snapshot and independent receipt permissions.

## Manual staff setup

For legacy support only, use [Clerk Dashboard invitations](https://clerk.com/docs/guides/users/inviting) and a separate operator grant. The Clerk account identifies a person. A Convex program membership authorizes the workspace.

1. In development, create or confirm the college and program with internal `portals:addInstitution` and `portals:addProgram`. Use the directory code and pathway suffix, such as `long-beach-city-college` and `adn`. Save the program ID.
2. Verify the recipient and program with the college administrator. Use a separate staff email. An authorized operator can send one invitation from the matching Clerk instance's Invitations page. Check the instance and expiry first. Use a fictional recipient for development testing.
3. The recipient accepts in Clerk's Account Portal or, when Clerk routes to Continua's custom sign-up page, through [ticket acceptance](https://clerk.com/docs/guides/development/custom-flows/authentication/application-invitations). That path does not tag the signup as a student. Before linking, the workspace remains unavailable. Do not use the ordinary public signup instead.
4. Confirm the accepted account, verified primary email and exact Clerk user ID in the same environment. Run the internal Convex action `clerkSync:linkInvitedStaff` with `clerkUserId`, `expectedEmail`, `displayName`, `programId` and `role`. Choose `program_administrator`, `program_director`, `program_co_director`, `program_coordinator` or `counselor`. The server checks the current identity and primary email. The operator is responsible for confirming the invitation and institutional affiliation. A public student account cannot be promoted. Repeat per approved program. For an already linked staff account, reuse its ID.
5. Sign in through the normal email-code page. Verify that the college and allowed programs are correct, and that public student registration still works independently. Revoke a membership using internal `portals:revoke` with the Convex user ID and program ID. Revocation of the final membership blocks access without turning a staff identity into a student.

The existing low-level `users:assignStaff` mutation remains operator-only. Prefer the verified linking action above. Neither institution-wide auto-enrollment by email domain nor role selection on public signup is supported.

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
| Student selects a college or checks contact consent | Listing only for selected college. No access to grades or files |
| Student completes setup with the notice | Only the exact selected active programs receive a read-only record. With version 2, admissions staff can preview eligible originals and see permitted contact fields. Counselors cannot. |
| Student signs a cohort application | Only the student and currently assigned admissions staff for that program may read its submitted packet and PDFs. Counselors retain their existing planning scope. |
| Membership is revoked with a tab open | Further reads, downloads and writes fail. Clear the previous workspace. |
| Old student link, demo link or sign-out | Preserve saved progress and public routes, including /adn and /v2. Clear private state on sign-out. |
