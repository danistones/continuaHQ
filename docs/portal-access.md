# One sign-in for students and college staff

**Proposed design for review.** Production still uses student routes on the primary domain. Keep those routes working until the new portals and their access checks pass in development.

## Where people land

Use one application, one Clerk instance per environment and one Convex deployment per environment. A college is a tenant. A program belongs to a college. The student’s profile belongs to the student across all schools.

| Address | Purpose | Entry rule |
| --- | --- | --- |
| `continua.sh/sign-up` | Create a student account | Public. No role or college fields. |
| `continua.sh/sign-in` | Sign in with an email code | Shared by existing students and manually provisioned staff. No role picker. |
| `student.continua.sh` | Onboarding, profile, documents and later applications | Active student. Resolve the latest saved step or open home. |
| `staff.continua.sh` | Program workspaces | Active staff with a current membership. Select a program if there are several. |

A student who follows a staff link returns to their student area without seeing staff content. Staff who open a student link return to their workspace without creating a student profile. For an unverified, inactive or unassigned account, show the appropriate verification or access message with a way to sign out. Never send an unauthorized user back and forth between portals.

## Resolve access before creating records

1. Authenticate with the [shared Clerk session](https://clerk.com/docs/guides/development/deployment/production). Verify the identity in Convex. Look up the user by verified issuer and subject. An email change must never transfer a role.
2. Resolve account status and role on the server **before** calling the student provisioning path. The existing student-only access check rejects staff, so adding a DNS alias alone will not enable staff login.
3. For a verified new student registration, create one user and profile together and enroll the student once in the onboarding email sequence. Preserve recovery if the browser closes. An unknown login alone must never grant staff access or automatically convert a pending staff identity to a student.
4. Provision staff manually in Clerk and Convex before first login. Assign each membership separately as program director, program coordinator or counselor. Keep the existing separate-identity rule until there is a deliberate design for dual-role accounts.
5. Return only a portal destination and the authorized context. Use a fixed route map for redirects. Recheck authorization whenever the user changes programs or resumes a stale link.

## What each college can see

- Add institution and program records with server-validated IDs. Map each existing membership’s program string to a known program before granting access. Deny unresolved mappings. Store the staff role on the program membership so one person can have different responsibilities at different programs.
- Resolve the institution from the authorized program. Scope every query, mutation, export, file link and background task to the permitted resource and action. Validate the resource’s program even when a caller supplies a valid ID. Follow [Convex function authentication](https://docs.convex.dev/auth/functions-auth).
- Saving a college, selecting a pathway or uploading a document shares nothing with staff. Contact permission for account messages is separate from permission to see records. Grant a counselor access only to an explicitly shared scope. Give reviewers the application snapshot submitted to their program, never the student’s entire private vault by default.
- Keep domain registration, email routing and permissions independent. Restrict production Clerk to [allowed app subdomains](https://clerk.com/docs/guides/dashboard/dns-domains/subdomain-allowlist). A sending domain grants no portal access. Leave existing email links at `continua.sh/student` until the portal redirect has been verified.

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
