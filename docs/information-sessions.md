# End-of-session attendance form

The feature branch connects the admin dashboard, the school’s QR page, Clerk and student applications. Students submit their details once at the end. Scanning the QR or verifying an email alone never records attendance.

## College brand kits

Open **Admin → Brand kit** (`/admin#brand-kit`) and select the college. Drop in a JPG, PNG or WebP up to 20 MB. Choose a landscape image with room to crop. Use artwork cleared for public display. Optionally change the college logo, accent color and short headline.

Select **Flyer**, **QR page** or **Student form** in the live preview. Adjust **Zoom**, **Horizontal** and **Vertical** for that layout. Zoom in to make room to pan along an edge that already fits. **Reset crop** centers only the current layout at 100%. Check **Desktop** and **Phone** for the two web layouts. Both screen sizes share the position for that layout. Each saved photo remembers all three positions. You can adjust multiple saved photos before publishing once. The selected photo is the one students see.

**Publish changes** updates the college’s existing and future session pages and newly generated flyers. QR links stay the same. Download a fresh PDF to replace printed or saved copies. **Discard** reverts unpublished edits and keeps saved library photos. **Reset** prepares the college defaults for review before publishing.

The browser resizes and re-encodes images before upload. Convex stores the optimized artwork and one current kit per college. Only an authenticated admin can publish. If someone else has published since the editor was opened, reload the current version before editing again. The public pages subscribe to the host college’s display settings using the existing session token.

Under **Background photo**, choose **Upload photo** and optionally name the image. **Remove** cancels the upload. **Save photo** stores it in this college’s library and selects it in the draft. The published background stays in place until you choose **Publish changes**. Each college can store up to 24 photos. Select **No background** and publish to turn off the photo while keeping the library.

Use the trash button on a saved photo and confirm **Delete photo** to permanently remove it. Deleting the live background immediately clears it from all session pages and new flyers. To avoid a gap, publish a replacement first. Deleting a photo keeps draft changes to other photos. Only the live background is included in public session data.

Use `/sessions-preview.html#brand-kit` to experiment locally. **Apply to preview** changes only the current tab's sample sessions. Reloading clears those changes.

## Run a session

1. Open **Info sessions** in `/admin`. Choose the college and main program. Select **Actions → New session**. The preview beside the form updates as you type and moves below the form on phones. The name defaults to **Associate’s of Nursing** for Nursing and the main program name elsewhere. Enter a custom title to replace it on the schedule, QR page, form and receipt. Clearing the name restores the default. Enter the date, start and end times in Pacific time and the room or online platform. Online events require an HTTPS meeting link. The session must end the same day.
2. Save a draft. Check its details and choose **Activate**. Your active admin session authorizes the change. Activation creates a random link for the presenter. **Edit** changes a scheduled or open session without replacing the link or QR code. Existing submissions keep their original dates, formats and codes. Use **Copy school link** or **Open QR page**. The display and student form use the college’s mark and a small Powered by Continua credit. The presenter page has no print or download controls. Choose **… → Print** on the schedule row for a PDF. Specify a quantity from 1 to 1,000. Two landscape flyers fit on each portrait A4 sheet, with a cut line and a blank last half for odd quantities. The flyer omits private meeting links.
3. The QR page remains available before, during and after the session. Students can fill in the form ahead of time. They can submit 90 minutes after the scheduled start or when the admin clicks **Open submissions** on the session date, whichever comes first. Late sessions starting at or after 10:30 PM need the manual opening. The form accepts submissions through 11:59 PM Pacific on that date. The server checks the next Pacific midnight on every submission, including on daylight saving transition days. **Close submissions** ends submissions early and keeps the QR available for code recovery. **Reopen submissions** opens it again before the Pacific deadline. If the session date is still in the future, this restores the original schedule.
4. Students scan the QR or open the form link on their device. Clerk verifies the email and signs them in or creates a student account. A signed-in student skips this step. Convex loads only that student’s details. Existing completed profiles can be corrected through the student profile. Students confirm their legal names, phone, pathway and cohort. The form trims and lowercases the email address, cleans spacing and capitalization in newly entered names, and formats US phone numbers. It preserves mixed-case names and international country codes. If no current cohort exists, the form shows **Undecided**.
5. **Submit info** saves a unique private code with the student’s attendance record in Convex. The student can screenshot it. A repeat submission returns the first receipt. After the session closes, attendees can reopen the original link and select **View my code** if they need to sign in again. The dashboard refreshes totals every 20 seconds. **Actions → Verify code** searches across all colleges and sessions in the current database. Enter the private student code, which differs from the QR token and Continua ID. The admin sees the latest visit and student contact details. For repeat visitors, the arrows move through attendance history. **View code match** jumps to the visit associated with the entered receipt. Older ambiguous codes require checking the roster. A development code cannot identify a production record.
6. Students can finish their profile and open **My programs** to start a matching draft. Eligible applications automatically fill the attendance date. The receipt omits cohort and eligibility messages.

## Staff roster access

A link such as `/staff/attendance/long-beach-city-college` selects a college only. Clerk verifies the signed-in user. Convex checks their active account, college, program and assignment for both session dates and participant details. Program administrators, directors, co-directors and coordinators can see attendance for their assigned pathways. A counselor role, a student account or an assignment at another college does not grant access.

The staff roster hides when its connection drops. Returning through browser history requires a fresh load. Each Excel request checks the current login and queries Convex again. Switching sessions or losing access cancels pending downloads. Already saved files remain on the recipient’s device. Public check-in and the separate authenticated admin tools have their own access rules.

## Attendance roster and manual records

Expand a row with attendance to see contact details, codes and submission times. Rows with no attendance have no disclosure control. From **Actions → Add a student**, choose the program and session date. Activated sessions that have started or were opened manually are eligible, including past events. Enter email for existing students. Include legal names and phone for new students or incomplete profiles.

**Record attendance** sends a six-digit attendance code to the student. Enter it within ten minutes and select **Confirm attendance**. Five failed attempts exhaust a code. Requesting a new code invalidates the previous one. The admin, form details and session must still match. A code cannot sign in to either portal. No student session starts in the administrator’s browser.

After verification, Continua checks the current primary email and account with Clerk and provisions a student when needed. The database writes the verified identity, student profile and attendance together. A repeated entry returns the first receipt. Manual entries never replace existing contact details, opt into record sharing or open onboarding. Legacy pending attendance remains available for matching during verified signup.

## Session conversion

The expanded roster shows attendance, applications started, applications submitted and offers. Percentages use everyone attending that session as the denominator. A student counts once per stage per session even with multiple cohorts. An application must have started after the QR submission, or after the session start for an entry recorded manually. Only matching pathways count. A declined offer still counts as an offer. The same student can appear at multiple events, so adding numbers across sessions does not give a unique-student total. These are observed outcomes, not estimates of causal impact.

**Session outcomes** in the staff portal shows aggregate counts to directors and co-directors only for their assigned pathway. The report includes no names, contact details, links, receipts or application identifiers.

### Unique attendees

In **Admin → Info sessions → Analytics**, select a college and program. In **Staff → Session outcomes**, directors and co-directors see only the pathway they manage. Both reports use the same Convex calculation and return aggregate counts. The admin view refreshes every 30 seconds while visible and on demand. The staff view subscribes to changes.

- **All time**, **Last 90 days** and **Last 30 days** filter attendance by Pacific calendar date, including today. Only linked, active student accounts with verified session records count. Unlinked entries appear separately. Two scans or a manual entry for the same student and session count as one visit.
- **First-time** means one distinct session attended in the program history. **Returning** means two or more, including visits before the selected dates. Each student with a visit in the period counts once. **Attendance by session** classifies each visit at the time it occurred, so a returning student also has a first visit.
- **All progress** includes known milestones before attendance. **Since first visit** considers each milestone independently, using the first visit for onboarding and the first credited visit to the relevant pathway for applications. A draft started earlier can still count as a later submission. Percentages use unique attendees in each column. Use the figures to describe outcomes without inferring that attendance caused them.
- A student's first successful onboarding save timestamps their start. QR, manual attendance and account creation alone do not count. Earlier profiles with saved setup progress or completion can count in All progress without inventing a start date. Completion requires the saved completion time.
- Application creation and submission count separately. **Accepted** counts a college admission offer even if the applicant later declines. For offers missing a decision date, a submission after attendance establishes that the offer also followed attendance. **Enrolled** requires explicit college confirmation. A held seat alone is insufficient.
- To record enrollment, a director or co-director opens an admitted applicant's status in **Applicant pool** and selects **Confirm enrollment** after checking the college roster. **Undo confirmation** corrects mistakes. Each change checks the record version and writes a staff activity event. It leaves the decision, signed packet and seat count unchanged and sends no message. The timestamp records when staff confirmed enrollment. There is no automatic registrar feed.

## College roster and Excel

In **Admin → Info sessions**, choose **Actions → Copy college roster link** to give a college its staff link. For LBCC the path is `/staff/attendance/long-beach-city-college`. Keep it separate from the QR display. The staff page requires a signed-in program administrator, director, co-director or coordinator. The server checks active assignments at the college. For shared events, each staff member sees the pathways they manage.

Enter a Pacific session date or choose **Browse dates**. When several sessions share a date, select the time and location. The table updates from Convex. Search narrows the visible list. **Download Excel** reads the full authorized session again, including manual and QR entries. An admin can also choose **… → Download Excel** for an activated session, including one that has closed.

The workbook includes names, email, phone, chosen pathway and cohort, source and Pacific recording time. New submissions preserve their original details. Earlier records use the current profile where original values were unavailable and are marked accordingly. The workbook excludes email challenges, confirmation codes, account identifiers, private meeting links, application decisions and academic records. Store and share downloads only with authorized recipients.

### Export history

Open **Actions → Export history** for all sessions in the selected program, or choose **… → Export history** on a session. Admins can page through the log in batches of 25. **Refresh** returns to the newest requests.

Convex records the host program, session, session title and time, authenticated staff membership and verified email or the shared **Continua admin** identity, request time and exact authorized participant count in the same transaction that returns the roster. Times are displayed in Pacific time. No student details or codes are copied to history. Opening or searching the roster leaves no export entry. Tracking begins with this release and has no retroactive entries.

**Requested** means the workbook data was issued. **Started** means the browser reported triggering the download. Browser cancellation, disk saves and opening the file cannot be confirmed. A failed acknowledgment leaves the request visible and never triggers a second download.

The synthetic gallery supports `#poster`, `#student`, `#flyers`, `#attendance` and `#exports`. It uses fictional people and cannot send mail or write to Convex. Preview downloads update in-memory history until the preview reloads.

## Data and permissions

- The display at `/info-session#<token>` encodes `/check-in#<token>`. The URL fragment stays out of ordinary HTTP request paths. The public query uses the token to return program and meeting details without the online meeting URL, attendee names or private codes. Treat the school link and the QR as shareable only with intended participants.
- The server validates the active college, program, student, submission window and cohort. Activation saves the active pathways at that college within the selected program. The student’s chosen pathway alone receives credit. Each existing single-pathway event stays tied to its original host. New profiles can start onboarding with their selected interests. A scan alone creates no listing. Submitting the verified form adds a prospect for the chosen pathway. A check-in never submits an application or grants academic record access. Staff in that pathway see the student’s name, Continua ID, attendance date and selected cohort. The admin can verify codes and view session rosters. Students can access their own codes and authorized program staff can view the latest code on an individual record. The public QR link contains no student information.
- The latest eligible date is read from `programAttendance`. Each application uses the rules saved with its cohort for **Attendance must be in person** and **Attendance must be in the year of application**. Earlier dated records still work. Self-reported dates remain separate. Signed submissions stay frozen. This form is independent of post-offer orientation.
- A QR link can be forwarded. The record establishes an authenticated form submission during the window. Keep any separate attendance or signature process the college requires until it approves a replacement. Confirm retention and the handling of attendance corrections before using real records.

## Verification

Run `npm run check`, `npm test` and `npm run build`. Generate the isolated offline preview with `node scripts/staff-preview.mjs --sessions`. Its QR contains sample text. Use **Try student form** with a fictional example.test address and code 123456.

For hosted development, verify the development target before publishing Convex functions and indexes. Serve the web build on a phone-accessible development origin with the matching test Clerk configuration. A phone cannot use a laptop’s localhost QR. Use a temporary event and synthetic students to check a returning account, a new account, repeat scans, manual close, a different pathway, and calendar-year and online exclusions. Confirm the admin count and receipt, then open the matching application. No production action is part of this check.

In the sample preview, verify `ABCD-EF30-0000` for five visits. Select **View code match** to see the earlier visit. Use a fictional example.test address for manual entry and enter `123456`. The live development portal requires a real six-digit code sent to its configured test mailbox. Use that mailbox or a fictional address ending in `+clerk_test@example.com`. The command `node scripts/info-session-dev.mjs --sync-only` deploys to the verified development database and checks the handlers and mailbox settings without sending a message or creating a session.

On December 26, 2026, a hosted 390 × 844 browser test with a fictional account verified the new student transfer, Generic ADN selection, date on the receipt, persistence after reload and prefilled onboarding. The test stopped before onboarding consent. A separate automated test checks the date and the signed packet using a completed synthetic profile.

## Local development

Run `bash scripts/sessions-local.sh` in a signed-in development checkout. This verifies the development issuer, deploys development functions and activates a temporary LBCC test session. Leave the terminal running. The development admin portal is at http://localhost:3016/admin#info-sessions and the isolated gallery at http://localhost:3016/sessions-preview.html. Local QR codes work on the same computer. Use the hosted development flow for a phone.

For analytics alone, run `node scripts/info-session-dev.mjs --analytics` in a signed-in development checkout. This checks the deployment and Clerk issuer, pushes the functions and schema to development, verifies the handlers and checks the LBCC aggregate totals. It writes a local counts-only receipt under `.staff-preview` and adds no records. Open [development analytics](http://localhost:3016/admin#info-sessions/analytics) with your admin session. The [isolated sample](http://localhost:3016/sessions-preview.html#info-sessions/analytics) uses fictional records.

## Test the hosted student form

Use the development Clerk instance with the record-review build. The operator runs `node scripts/info-session-dev.mjs` from a signed-in development checkout. The command checks the deployment URL, verifies the test issuer and requires the Clerk integration before pushing the backend. The internal fixture refuses any other deployment. The test uses the current Pacific day, stays open until 11:59 p.m., and reuses its link on reruns that day. It creates a single-day synthetic intake with the published ADN rules when no suitable current-year cohort exists. Existing cohorts keep their dates and rules.

Generate the private phone QR with the preview share URL for `/check-in` followed by the session fragment. A protected preview requires its deployment-specific share link on a new device. Keep the QR and the local session data in the ignored preview folder out of source control. Students should use fictional records in development.

For a live integration check with localhost running, use a private, signed-in Terminal and run `node scripts/session-smoke.mjs`. It syncs development, verifies the local site, signs into the development admin API once and sends a real email to the designated test mailbox for a new synthetic identity. It compares the roster and receipt with the application packet, then locks the test session. It leaves onboarding incomplete and never submits an application.
