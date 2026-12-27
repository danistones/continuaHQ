# End-of-session attendance form

The feature branch connects the owner dashboard, the school’s QR page, Clerk and student applications. Students submit their details once at the end. Scanning the QR or verifying an email alone never records attendance.

## Run a session

1. Open **Info sessions** in `/admin`. Choose the college and main program. Select **New session**. The name defaults to **Associate’s of Nursing** for Nursing and the main program name elsewhere. Enter a custom title to replace it on the schedule, QR page, form and receipt. Clearing the name restores the default. Enter the date, start and end times in Pacific time and the room or online platform. Online events require an HTTPS meeting link. The session must end the same day.
2. Save a draft. Check its details and choose **Activate**. The dashboard requests the owner code for each write. Activation creates a random link for the presenter. **Edit** changes a scheduled or open session without replacing the link or QR code. Existing submissions keep their original dates, formats and codes. Use **Copy school link** or **Open QR page**. The display supports printing and saving the QR as an SVG.
3. Show the QR to attendees at the end of the presentation. The form accepts submissions from the scheduled start through 11:59 PM Pacific on the session date. The server checks the next Pacific midnight on every submission, including on daylight saving transition days. **Close form** lets an admin end submissions early. A closed session cannot be reopened by editing it.
4. Students scan the QR or open the form link on their device. Clerk verifies the email and signs them in or creates a student account. A signed-in student skips this step. Convex loads only that student’s details. Existing completed profiles can be corrected through the student profile. Students confirm their legal names, phone, pathway and cohort. The form trims and lowercases the email address, cleans spacing and capitalization in newly entered names, and formats US phone numbers. It preserves mixed-case names and international country codes. If no current cohort exists, the form shows **Undecided**.
5. **Submit info** saves a unique private code with the student’s attendance record in Convex. The student can screenshot it. A repeat submission returns the first receipt. After the session closes, attendees can reopen the original link and select **View my code** if they need to sign in again. The dashboard refreshes totals every 20 seconds. **Verify code** matches a receipt for a specific session and returns the submission time without opening the student record.
6. Students can finish their profile and open **My programs** to start a matching draft. Eligible applications automatically fill the attendance date. The receipt omits cohort and eligibility messages.

## Data and permissions

- The display at `/info-session#<token>` encodes `/check-in#<token>`. The URL fragment stays out of ordinary HTTP request paths. The public query uses the token to return program and meeting details without the online meeting URL, attendee names or private codes. Treat the school link and the QR as shareable only with intended participants.
- The server validates the active college, program, student, submission window and cohort. Activation saves the active pathways at that college within the selected program. The student’s chosen pathway alone receives credit. Each existing single-pathway event stays tied to its original host. New profiles can start onboarding with their selected interests. No scan grants consent, submits an application, joins an applicant pool or changes an existing sharing decision.
- The latest eligible date is read from `programAttendance`. Each application uses the rules saved with its cohort for **Attendance must be in person** and **Attendance must be in the year of application**. Earlier dated records still work. Self-reported dates remain separate. Signed submissions stay frozen. This form is independent of post-offer orientation.
- A QR link can be forwarded. The record establishes an authenticated form submission during the window. Keep any separate attendance or signature process the college requires until it approves a replacement. Confirm retention and the handling of attendance corrections before using real records.

## Verification

Run `npm run check`, `npm test` and `npm run build`. Generate the isolated offline preview with `node scripts/staff-preview.mjs --sessions`. Its QR contains sample text. Use **Try student form** with a fictional example.test address and code 123456.

For hosted development, verify the development target before publishing Convex functions and indexes. Serve the web build on a phone-accessible development origin with the matching test Clerk configuration. A phone cannot use a laptop’s localhost QR. Use a temporary event and synthetic students to check a returning account, a new account, repeat scans, manual close, a different pathway, and calendar-year and online exclusions. Confirm the owner count and receipt, then open the matching application. No production action is part of this check.

On December 26, 2026, a hosted 390 × 844 browser test with a fictional account verified the new student transfer, Generic ADN selection, date on the receipt, persistence after reload and prefilled onboarding. The test stopped before onboarding consent. A separate automated test checks the date and the signed packet using a completed synthetic profile.

## Test the hosted student form

Use the development Clerk instance with the record-review build. The operator runs `node scripts/info-session-dev.mjs` from a signed-in development checkout. The command checks the deployment URL, verifies the test issuer and requires the Clerk integration before pushing the backend. The internal fixture refuses any other deployment. The test uses the current Pacific day, stays open until 11:59 p.m., and reuses its link on reruns that day. It creates a single-day synthetic intake with the published ADN rules when no suitable current-year cohort exists. Existing cohorts keep their dates and rules.

Generate the private phone QR with the preview share URL for `/check-in` followed by the session fragment. A protected preview requires its deployment-specific share link on a new device. Keep the QR and the local session data in the ignored preview folder out of source control. Students should use fictional records in development.
