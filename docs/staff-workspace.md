# Continua staff workspace

Dani Stones · December 25, 2026 · Local development · LBCC Generic ADN as a reference program

## First milestone

**Demonstrate that a college can process an entire synthetic admissions cohort through Continua and reproduce every score, decision and report. Then measure the reduction in repetitive staff work against the 60–80% target.**

A persuasive first demonstration starts with a challenge from the director. “Pick a student at the cutoff. Show me exactly why this student received this outcome. Now correct one piece of evidence, rerun the cohort and explain every change.” We succeed when a second staff member can do that from the preserved records without asking the engineer who built the system.

The staff home is the **Applicant pool**. All assigned staff can review the pool. Only directors and the owner can publish rules. The previous counselor allocation design is retired. Identity and program membership stay under operator control. This plan supersedes the assignment portions of S1.1 in the earlier roadmap.

## Try this build

From the checkout run `./Start-Staff.command` on macOS or `node scripts/staff-preview.mjs --serve` with project dependencies installed. This serves the synthetic preview on [localhost](http://127.0.0.1:3184/admin). Stop it with Control-C. If the port is blocked, open `.staff-preview/Continua-Staff.html` directly. No Clerk session, database, upload, email or remote write is involved. Use fictional notes only.

| Try | Expected result |
| --- | --- |
| Open Staff in the [owner portal](owner-access.md). Select View as staff for Maya, Alex and Nora in turn. | Each role sees the same 32 sample rows, filters, rules and activity. |
| Select Generic ADN, Spring 2027 and Submitted. Search for Brooks. | Amelia appears. The file and projected totals are alternative estimates. Clear the search and return the filters to All to restore the pool. |
| Filter to No cohort yet. Then pick Onboarding and Undecided. | Students can appear before an application, cohort or pathway exists. |
| Sort by From files and Projected. Open a row using the keyboard or mouse. | Empty estimates sort last. The applicant route shows the evidence shared with this program. Return to the same filtered list. |
| Return to the owner portal. Open Program rules → Requirements for Generic ADN. Inspect the three science courses. | Each shows an editable course code, grade, lab requirement, recency and evidence. Eligibility and selection points can have different GPA scopes. |
| Open Scoring rules → Add criterion. Select a template, add it, then cancel. | The previous draft and selection return. Saved criteria can be reused within the authorized program list. Each copy is independent. |
| Change a supplemental course and save a draft. Create a cohort with one seat and a mandatory session. | Its saved rules reflect that revision. Later drafts leave the original copy intact. The new empty intake appears in the pool filters. |
| Start a synthetic review, save GPA selections, open Choose outcome and cancel. | The application stays In review. Only Admit, Add to waitlist or Do not admit can conclude review. |
| Edit the Fall 2027 ADN example to one seat. Admit an applicant, then accept the offer in the sample student view. | One seat stays held. The Info session date stays unchanged. Another offer requires capacity. The original submission time stays fixed. |

| Open Cohorts, return to Program rules and reset the preview. | Drafts and checks survive navigation. Reset replaces only this tab's fictional state. |

## Applicant pool contract

The table adapts the [Ingot UI Spendix Request Table](https://ingotui.com/components/spendix-request-table-3634109) to five milestones. The college is the outer boundary. Program filters cover the signed-in person's active memberships in that college. A college-only prospect appears as Undecided until a pathway is chosen. A student with multiple selected programs or applications can appear once per program and cohort. Counts measure rows. Reconcile distinct people separately for reporting.

| Milestone | Source of truth | Meaning |
| --- | --- | --- |
| 1 · Onboarding | Saved college or verified session check-in and current onboarding checkpoint | Interested, even if the student has no academic files. |
| 2 · Onboarding complete | Profile completion time, no application event | Ready to begin an application. This says nothing about admission eligibility. |
| 3 · Application started | First trusted application event, step zero | Program and cohort known. |
| 4 · Application in progress | Last active section, step one through four | Program questions, coursework, supporting documents or review and sign. |
| 5 · Submitted | First server submission time | The original submission date survives review, waitlisting, an admissions decision and an offer response. |

College selection creates a lightweight listing via onboarding autosave. The picker discloses that name and progress become visible to the program. Earlier selections remain anonymous unless explicitly shared or an application exists. For pre-existing profiles, run internal `staff:backfillInterests` from a null cursor in development, then continue with its returned cursor until done. It is safe to rerun. After the disclosure, setup completion or a new saved pathway enables read-only access for the matching active program. Removing the pathway or withdrawing document permission hides scores. Removing the college removes a planning-only listing. A signed submission or session check-in maintains the listing for its own pathway. Confirm the student-facing disclosure and retention policy before using real records.

For shared records in stages one and two, the pool labels a saved planning term as a target and uses the published scoring rules for that term. Private prospects reveal no target. An application takes precedence and uses its own cohort.

The Info session column shows the latest recorded attendance date per student and pathway. The applicant profile shows that session’s code and date. For same-day visits, the later check-in wins. With no attendance the cell stays blank and the profile omits the session. The Not attended filter still finds those rows. Earlier visits remain available for verification and cohort eligibility. The stable Continua ID derives from the internal student identifier and is separate from a college SID. Receipt codes are loaded only on individual records within the authorized pathway. The development command `node scripts/sync-applicant-intake.mjs --development` verifies the target, syncs Convex and restores historical listings in batches. It keeps historical planning selections private.

Under Program rules → Grading scale, owners and program directors can configure each pathway’s grade points, save a draft and publish. The course review, GPA preview and confirmation count only courses contributing to the calculation. Excluded selections are reported separately.

Reviewers can select any visible course for either GPA. Ungraded attempts, conflicting sources and missing or unusable units remain pending and add no units or points. A graded F counts. Each save preserves the review reason and selected attempts, including pending ones. When the underlying record changes, a new review is required. The reviewed GPAs leave the signed score and source evidence intact. Personal information precedes Courses. It shows the Continua ID separately from the submitted college ID. The live contact fields require the updated record notice, contact permission and an admissions role.

Courses start with the newest academic term, followed by earlier terms and future plans. Reviewers can reverse the order. Status counts cover every page after the other filters, including self-reported courses and each attempt of a repeated course. The GPA tiles show the number of courses contributing to each average. In Documents, Supports lists just the linked scoring sections. The All requirements filter follows the order and titles of the scoring sections for that cohort, including sections with no matching evidence. File type, section and search work together. Review GPAs opens checkboxes and replaces the toolbar button with an Actions menu for Save review, Use defaults and Cancel.

The authenticated pool uses live planning estimates for shared records until submission. Drafts expose progress to the program. The [application workflow](student-applications.md) writes the signed packet and the stage-five milestone in one transaction. Authorized admissions staff can open **View submission** from the applicant row. The pool table itself excludes contact information, PDF references, individual answers and Clerk IDs. Submitted scores come from the signed packet. A counselor needs a separate active record share for scores and cannot access original attachments. The synthetic preview remains independent of authenticated accounts.

**Documents → Open** renders the selected PDF in a right-side drawer. New grants under the updated notice include previews of eligible program PDFs. Older grants preserve their previous permissions until the student confirms the updated notice. On desktop, document rows and columns keep their dimensions between pages. Staff see why a preview is restricted, and students with earlier grants can confirm the notice from their home page. Bulk ZIP downloads require a signed packet.

**Review GPAs → Actions → Save review** compares the previous and proposed GPAs and shows each added or removed course, even if the average stays the same. Back retains the draft. Confirm review saves the selected courses, calculated values, reviewer and revision in Convex. History identifies the applicant by name and Continua ID. Each new review retains the staff display name and role at save time, both previous averages and the added and removed selections. Longer entries expand in place. The confirmation shows three changes per page across both GPAs and saves the whole draft. History shows three reviews per page. For older saves, compare consecutive selections from the same record version or compare the first save with its matching program defaults. If that comparison cannot be verified, show the saved GPAs without listing unchanged courses. The local profile review recalculates the shared program estimate without editing grades or signed applications.

In the applicant profile, document counts use distinct source uploads. Science picks are bound to the program release, college, upload and row. A changed source requires review. Staff can download eligible individual PDFs under the current sharing notice, save private comments and highlight PDF regions and pre-approve, pre-decline or reopen a file. Pre-declining requires a student-facing explanation and removes that evidence from the estimate. Reopening restores consideration under the same program rules. Pre-approval adds no discretionary points. Private annotations stay out of student queries. Choose the pencil on a file row or Highlight in the drawer. Drag to mark a region, then press Enter to save. Hover to match pins and highlights, or click to keep a pair selected. The clock shows who saved an annotation and when. The applicant’s History tab can reopen the exact upload and mark, or locate a changed course on the current version. Download the original or create a separate numbered copy with a staff-only annotation appendix. Convex records the requested PDF format. Undoing a pre-decision preserves the prior decision in History. Document actions apply to the specific upload and cohort. Stale writes require reloading the profile.


## Policy and authentication boundaries

### Program configuration and cohort creation

The owner and assigned program directors edit and publish rules. Other staff see the published rules. Only the owner can edit cohorts. One Nursing invitation includes all reviewed pathways at the selected college. Separate pathway selectors keep Generic ADN and LVN to RN rules, application windows, seats and activity independent. A Program administrator has a program assignment and cannot issue invitations or change the rulebook.

The [LBCC ADN application instructions](https://www.lbcc.edu/pod/adn-application-info) supply the February 8–12, 2027 window for Fall 2027, the pre-application session and the minimum GPA checks. The [selection worksheet](https://lbcc.edu/pod/multicriteria-worksheet) supplies the separate scoring reference. The preview has 15 requirements and 11 selection criteria totaling 100 points. The capacity of 48, response dates, mandatory post-acceptance meeting, other intakes, applicants and their outcomes are synthetic.

| Rule | Interpretation |
| --- | --- |
| Cumulative eligibility | A 2.50 minimum across college grades. Transcript coverage is an independent requirement. |
| Overall points | Relevant coursework by default. Leave unresolved until the college supplies a course set. Staff can switch to all grades with explicit exclusions. |
| Science | Require Anatomy 1, Physiology 1 and Biology 2 or approved equivalents. Require C or higher and the five-year limit for eligibility. Check prerequisite lab evidence separately. |
| Calculation | The draft uses resolved identifiers, grade points and graded units. Equal weighting, repeat policy and decimal treatment are configurable. The initial weighting and precision are implementation defaults pending confirmation. A gap, overlap, unresolved repeat or missing science needs review. For example, 2.75 appears in two science bands. |
| Supplemental courses and credentials | Enter a distinct choice, equivalents, points and additional proof for each item. The calculator consumes verified completions and resolved awards. A repeated equivalent counts once. Highest-only and additive methods both respect the cap. |
| Additional language | Teacher and employer are the worksheet defaults. Other issuers in a draft require program approval. Staff must verify fluency, group membership, issuer and documentation. |
| Current residence | No official list was identified in the worksheet. [LA County's map](https://data.lacounty.gov/maps/lacounty%3A%3Amedically-underserved-areas-populations/about) uses tracts. Obtain college-approved codes, source and version date. Match the five-digit residential ZIP exactly and preserve leading zeros. Missing or malformed input stays unresolved. Changing the pool resets approval in the editor. |

Cohort settings store inclusive Pacific calendar dates, capacity and an optional response deadline. New cohorts have no required session. Edits preserve previously scheduled meetings. The owner or assigned program director can publish a saved configuration. Each new cohort receives a server-generated copy of the active version. Before first activation, planning cohorts use the saved draft or reference. Edits use version checks and preserve this copy. In the staff preview, admission reserves a seat and an applicant declining the offer releases it. The applicant response is separate from QR attendance. Prior Reviewed and Needs information records display as In review. Historical seat and orientation confirmations display as Admitted and retain their capacity counts. Only trusted backend events change authenticated application status. Student event collection, window enforcement, live communications and decision release remain separate work.

Drafts remain private. Publishing supported changes updates the program page, intake checklist and student estimates together. Existing cohort rules remain fixed. The calculation helpers operate on resolved synthetic evidence in tests. The next integration needs verified versioned evidence, program approval, an explicit treatment of ambiguous bands, previous applications and exceptions, and an independently reconciled cohort run. A saved snapshot is only one input to that run.

The [owner invitation and access procedure](owner-access.md) includes the verified development email, acceptance and returning sign-in test. Before release, rehearse membership revocation with two open tabs, consent withdrawal, keyboard navigation and narrow layouts using synthetic records. The pool fetches indexed pages and filters loaded rows locally. Measure reads and rendering at college scale before a trial. Production deployment does not imply college approval.

## Campus review preparation

The following checklist is for planning outside the app. Campus reviewers determine their own forms and results. Keep supporting evidence in an approved location.

| College guidance | Evidence to assemble | Next verification |
| --- | --- | --- |
| [Technical assessment](https://www.lbcc.edu/post/request-information-and-communication-technology-ict) | System boundaries, support and recovery, campus devices and network | Dry-run a failed provider call, restore and export. Record impact, elapsed time and escalation owner. |
| [Accessibility assessment](https://www.lbcc.edu/post/accessibility-assessment-information-and-communication-technology-ict) | Conformance report, task tests, remediation log | Run keyboard, screen reader, zoom and reflow checks through an applicant search and a rubric edit. Log and retest each barrier. |
| [Vendor security risk](https://www.lbcc.edu/iits-standard-vendor-risk-management) | Data inventory and retention, authorization tests, vendor and incident packet | Rehearse offboarding, rejected deletion and response escalation. Preserve evidence of the result. |

## Delivery sequence and ownership

The [development roadmap](https://chatgpt.com/library?file_id=libfile_ec89cca0ad8c8191817397fb1128fbeb&account_id=personal) defines S1–S10. This staff workstream owns the following sequence. S3 has a local draft editor and cohort snapshots. S2 and the remaining S3–S9 integrations are planned. Student Record corrections and evidence verification proceed separately. Agree on a stable evidence version, field, source, conflict status and verifier before consuming those results here.

| Step | Next usable outcome | Acceptance evidence |
| --- | --- | --- |
| S1.1 · Current local build | Applicant pool, requirements, scoring, cohort setup and equal staff access | Verify onboarding, removal, private estimates and withdrawal on two logged-in devices. |
| S2 · Equivalency | Authorized staff rule on one disputed science course and lab. | Scope the ruling to source, program, term and evidence version. Require a rationale. Leave other terms unchanged. |
| S3 · Program rules | Prefill a draft cohort, compare changes, preview affected cases and publish an approved version. | An older submission keeps the earlier rubric. Unknown policy stays unresolved. |
| S4 · Scoring | Show each input, applicable rule, points and unresolved exceptions. | Recalculate from frozen inputs and match an independently prepared worksheet exactly. |
| S5 · Submission handoff | Receive the same immutable application packet and receipt the student reviewed. | Retrying submission creates one application. Later profile edits cannot rewrite the packet. |
| S6 · Reviewer queue | Open an application in the shared pool. Compare submitted evidence to the rubric and record staff verification. | An authorized reviewer resolves a discrepancy. Any staff member can reproduce the same result. |
| S7 · Correction | Send one scoped request, review a replacement and retain both versions. | Only the requested item reopens. The change invalidates affected calculations and preserves the earlier decision trail. |
| S8 · Decisions | Reconcile proposed ranking, tie handling, exceptions and explicit release by authorized staff. | Preserve the human decision, rationale, author, timestamp and rule version. Replaying a decision must never send a second notice. |
| S9 · Reports and time study | Regenerate the roster, decisions and counts, then compare paired staff workloads. | Every input case is accounted for and each report reconciles to the same event history. |

## Proof protocol

1. Freeze a proposed 100-file fictional cohort, one program and cycle, document bytes and version IDs, rubric, prerequisite mappings, selection policy and independent expected outcomes. Include a duplicate, repeated courses, a lab discrepancy, withdrawn consent, missing evidence, a stale correction, a tie at the cutoff and a manual exception. Label every campus assumption. The sample size is a benchmark proposal, not a statement about LBCC volume.
2. Preserve a receipt for each application. Record every rule version, input source, intermediate calculation, rounding step, reviewer action and superseding event. Distinguish a request for information from a negative decision. Treat unresolved items as explicit pending work.
3. Give a second reviewer only the frozen package and the replay instructions. Rebuild every score. Reconstruct human decisions from signed actions. Regenerate each report with the same cutoff. Compare row IDs, counts, values and reasons. Exclude only documented volatile metadata such as generation timestamps. Require zero unexplained discrepancies, missing cases, duplicate releases or unauthorized reads.
4. Change one lab ruling in a copy. Identify every affected applicant, score, rank and report total. The original run must still reproduce exactly. Keep corrections and comparison output alongside the replay manifest. If the comparison fails, resolve it before running a speed study.

### Three measurements the buyer can check

| Measure | Start and stop | What to publish |
| --- | --- | --- |
| Software preparation | From admitting the first packet into a fixed batch until every packet is ready or explicitly flagged. Include queueing, extraction, retries and failed items. | Cohort size, pages, environment, elapsed time, exceptions and failures. Label pre-extracted runs separately. |
| Human review | From opening a prespecified representative file through checking source evidence, resolving issues, documenting rationale and saving an authorized outcome. | Median and slow-case times across staff, ordinary and exception cases, and any unresolved work. One fast example cannot establish a typical duration. |
| Full staff workload | Sum active person-minutes for the same repetitive tasks across all roles, including retries, setup allocation and rework. Track elapsed calendar time separately. | Matched baseline and assisted totals, sample size, quality differences and variability. |

For the **15-minute hypothesis**, time batch preparation and one complete file review consecutively on each run. Report both clocks and their actual combined time. Preselect the case mix, number of runs, machine and network conditions. Record cold and warm runs. Do not use a successful run as evidence that people reviewed the remaining files. A defensible future claim would specify the number of files prepared, the number flagged and the number reviewed by a person.

For the **60–80% target**, have the same staff perform comparable manual and assisted tasks on matched fictional sets. Alternate which method comes first. Define task boundaries before timing, include handoffs and rework, and log idle time separately. Compare outcomes and missed discrepancies against independent expected results. Calculate savings as 100 × (baseline person-minutes − assisted person-minutes) ÷ baseline person-minutes. A zero baseline is unmeasurable. Report workload and errors together, even when the target is missed.


### Private comments, highlights and reusable equivalencies

**Comment** saves information for authorized staff. It never requires resolution. **Highlight** lets a reviewer drag over a PDF and optionally attach text. Comments and Highlights have their own tabs and counts. Drag a corner or edge to adjust the selection before saving. Press Enter to save, or Shift + Enter for a new line. Cancel discards the current edit immediately. After **Save highlight**, drag again or select **Stop highlighting**. **Undo highlight** clears a draft region and preserves typed text.

Drag an open highlight to move it within its page. Drag a corner or edge to resize it. Use the arrow keys for fine adjustments. Click the checkmark, choose **Save placement** or press Enter to save the changes together. Cancel restores the last saved area. Resolve a highlight when the review is complete. Reopen it to make another adjustment. Use the × on a highlighted region or Delete on its card to remove it, including any text attached to it. Standalone comments have their own Delete button. The annotation disappears immediately from the reader, history and new exports. Authorized staff can undo removal for 90 seconds, even after reopening the file. Convex then erases the annotation text and all its saved rectangles, retaining the deletion actor and time. Previously downloaded copies remain unchanged. These actions preserve the PDF, document decision and student estimate.

The reader separates Comments and Highlights. The applicant’s History tab retains the audit trail. The clock shows the reviewer and time. If the PDF can be displayed but cannot be edited directly, the staff copy can use rendered pages where permitted. These pages may lose selectable text. The original stays intact. Private annotations are excluded from the student record and from other versions of a file.

In Courses choose Check equivalency on a verified transcript row. Staff can confirm or deny a requirement match with a private rationale. The outcome is visible to the student. Review GPAs still controls course inclusion. Program directors, co-directors and administrators can opt in to future suggestions. Exact matches require the same sending college, campus, code, title, unit amount and system, receiving pathway, cohort and rule version. Tester records have a separate scope. A saved match requires an explicit action on each new profile. Retiring a suggestion stops future reuse and preserves prior determinations. Withdraw a particular decision separately. Historical rows remain tied to the reviewed record version. Never transfer notes, applicant identifiers or grades into the shared match list.

The release command `node scripts/release-review.mjs --development` runs isolated browser checks, a checked development deployment and an aggregate comparison of shared records and science picks. Use `--release` for both targets after running type checks, tests and build. Keep the hosted onboarding and PDF runtime in place.
