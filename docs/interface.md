# Continua interface decisions

## Build with Ingot UI

Use the [component gallery](http://localhost:3000/#/student/gallery/access) to try a state before adding a new control. The source for the current controls is the [Ingot UI Loopo system](https://ingotui.com/systems/loopo), pinned in [DEMO.md](../DEMO.md). Import controls through `src/ui.tsx`. Preserve the upstream licenses. New shared arrangements go in `src/patterns`. Feature folders own workflows, content and calls to services.

### Visual direction

Use [Axon](https://ingotui.com/systems/axon) as the visual reference for the student app. Choose components from any Ingot system based on how well they serve the student. Use Geist, the blues from Axon's access templates (`#4eb0ff` and `#1b8ce8`), neutral surfaces, understated borders and Ingot icons. Darken the blue behind white text and on links for contrast. Axon embeds styles in each component. Map those styles to Continua's shared `--fu-*` variables when adapting controls. Keep success, warning and error states distinct from the primary action.

Preserve the order and emphasis of the page title, section heading, field label, help or error message and actions. Give the main action the strongest treatment. Keep secondary actions such as Back visually distinct from Continue and Complete. Check reading order, keyboard focus, contrast and mobile layout when combining components. Compare alternatives with the same content and states in the gallery before choosing one.

### Component references

The [Axon sign-in](https://ingotui.com/components/axon-sign-in-page-80954819) and [sign-up](https://ingotui.com/components/axon-sign-up-page-80955210) templates inform the type hierarchy, visible labels, button treatment and account switch. Loopo controls handle input and actions. The two illustrations share a coastal watercolor palette. Sign-up shows a student's books and stethoscope on a terrace overlooking the bay. Sign-in follows nursing students from campus toward the hospital. The original campus panorama stays on the landing page.

Limit background motion to the waves in the bay on sign-in and the steam rising from the coffee on sign-up. Keep the cup, the surroundings and the forms stationary. Align each detail with the painting’s crop at each breakpoint. Respect Reduce Motion on first load and when the system setting changes. Check that the pause button works from the keyboard and that switching between forms preserves the motion setting and the typed email.

Use [BrandMark](../src/BrandMark.tsx) beside the Continua wordmark. Only the dot moves. It hops into the gap beside the C, follows the upper curve, retraces the arc and settles back once. Keep the curves and wordmark still, leave the gap clear at mobile sizes and skip the animation when reduced motion is enabled. Use the static assets for favicons, small message icons and email.

Use [Clerk's custom email code flow](https://clerk.com/docs/guides/development/custom-flows/authentication/email-sms-otp) for both pages. Render the sign-up challenge container before creating a registration attempt. Keep codes in memory, verify through Clerk, finalize the session and hand off to `/student` for Convex to resolve the saved route. Omit template passwords, social providers, SSO and unrelated dashboard content.

The [Loopo Search field](https://ingotui.com/components/search-field) provides the school input. Base UI handles the searchable dropdown. The [Spendix Queue list](https://ingotui.com/components/spendix-queue-list-3632222) supplies the selected-row layout. Each row has an Ingot school icon, its BRN name and one Remove action. Keep the list hidden when empty and leave unverified program details out.

Other candidates reviewed through [Ingot UI](https://ingotui.com/mcp) are ready for comparison in the gallery.

| Candidate | How to adapt it |
| --- | --- |
| [Montra stepper](https://ingotui.com/components/montra-stepper-3830712) | Show the four onboarding steps and review. Show the saved step and completed steps. |
| [Axon filter popover](https://ingotui.com/components/axon-filter-popover-73237582) | Try filters when the school catalog grows. Preserve selections when changing or clearing filters. |
| [Abotix upload evidence](https://ingotui.com/components/abotix-upload-evidence-826280) | Reuse the file list and progress layout. Use real upload states and the 5 MiB PDF limit. Keep college transcripts separate from the TEAS report. |

### Student workflows

| Student task | Chosen building blocks | Behavior to review |
| --- | --- | --- |
| Sign in, register and verify | FormSurface, FormIntro, Input, FormAction, Button, Icon | One field per step. Edit email, paste a code, resend, recover from an error. |
| Personal information | Input, Select, Checkbox, FormAction | Keep original name spelling, link validation to each field, handle optional address units and require explicit contact consent to advance. |
| Schools of interest | SearchField, Combobox, Spendix Queue list, Badge, Button | Search or browse multiple ADN schools. Enable Continue after a selection. |
| Pathways | Checkbox, Icon, Badge | Require a selection for each college. Allow multiple pathways. |
| Documents | Combobox, Select, FileUpload, Button, Dialog | Search attended colleges by directory ID. Put each upload under its requirement, with progress, errors and replacement confirmation. Ask for the specific college transcript or an external certificate for each course. Keep TEAS independent. |
| Review and student profile | Panel, Badge, Button, Dialog | Confirm each section in order, keep corrections available and distinguish student action, pending grades and college decisions. Show documented and projected points separately. Only Complete finishes onboarding. |

Use the shared workspace shell for admissions staff. Keep private prospects separate from shared records and signed submissions. Never imply that attendance grants access to coursework.

## Applying the Intelligent UI article

[How we built Intelligent UI in ChatGPT](https://openai.com/index/how-we-built-intelligent-ui/) describes a response system that generates interactive views. Continua uses the following principles in a conventional React app.

1. **Compose at the task level.** Start with semantic elements and existing controls. Let each page supply the order, copy and actions. For example, one verification field supports native paste and autofill across phones and laptops.
2. **Set the defaults once.** Use the shared `--fu-*` variables, Geist and common form spacing, typography and primary action across Ingot systems. The larger Input supports touch and browser zoom while keeping compact controls available for dense views.
3. **Keep the interface useful during loading.** Render the form immediately. Allow typing while Clerk connects. Enable submission when ready. Preserve the email when switching modes, discard obsolete codes and never put either value in the URL or persistent browser storage.
4. **Keep service access narrow.** The form can only send, resend and verify. The real adapter uses Clerk. The gallery uses an isolated simulation. Convex validates identity, roles and ownership. A preview can never create an account. Authentication does not need model-generated code or a runtime for executing it.
5. **Fit the interaction to the device.** Use native form submission, a numeric keyboard for verification, one keyboard focus target per input and visible errors. Keep decorative artwork separate from the controls. Honor reduced motion.
6. **Check states, sizes and cost.** Exercise the gallery, then test the real integration in development. Compare the production-mode bundle and check that the preview loads on demand. Add a new primitive only after identifying a specific gap in Ingot.

## Acceptance checks for schools

- Use the [isolated picker](http://localhost:3000/#/student/gallery/schools) to browse, search for LBCC or Los Angeles City, add multiple schools and remove the last one. Try a long campus name at 320px. Verify Enter selects a highlighted result, an unmatched search stays on the same step and Escape and Tab close the list.
- In onboarding, verify that Skip is absent and Continue is disabled before selection. Choose a school and continue, return, then remove it. Check autosave, reload, review and the completed profile. Cancelling profile edits must leave saved interests untouched.

## Acceptance checks for student access

- Open [the sign-in preview](http://localhost:3000/#/student/gallery/access-sign-in) or [the registration preview](http://localhost:3000/#/student/gallery/access-sign-up). Use the example email. Any incorrect six digits should show a field error. Use 123456 to finish the simulation. No code is delivered.
- Check 320, 390, 768 and desktop widths. Try keyboard-only navigation, paste, change email, re-send, invalid and expired codes, service errors, slow requests and reduced motion. Inspect the accessibility tree for names and error associations.
- Use [local sign-up](http://localhost:3000/sign-up) for a real Clerk **development** test. Follow the [development instructions](../README.md) for test addresses. Check exactly one active student user, one linked profile and no staff membership. A reload or returning sign-in must reuse those records. Confirm progress, sign-out and signed-out deep links.
- Keep production changes separate from a design review. The landing page, demo, legacy routes, Clerk configuration and Convex schema stay independent of this branch.

### Landing page review

The marketing page keeps the campus illustration, Geist for navigation and controls, and a more open Newsreader italic for headline emphasis. Its blues follow student access. The [Axon tabs](https://ingotui.com/components/axon-tabs-73237429) inform the segmented treatment in the interactive preview. The existing Ingot Tabs retain their keyboard navigation, panels and focus behavior. The sample label uses Badge. Student account links sit together in the header on wide screens and move into the menu on phones.

Check the demo switcher, queue filters, review dialog, scripted questions, correction sequence, FAQ, mobile menu, and both student links before release. The public demo continues to use fictional records. The landing palette extends to its open dialogs and dropdowns and leaves the student workspace unchanged.

### Internal program review

Use the [program review workflow](lbcc-program-review.md) for the standalone development shell. Keep the program page and founder operations separate. The Loopo [data table](https://ingotui.com/components/data-table) supplies the row pattern. Keep course, alternatives, grade, recency and lab visible together. A course check opens an Ingot dialog. The selection view shows every band, optional criteria and evidence with the advisory subtotal. Use separate entry pathways rather than overlaying one scoring method on another. Preserve source links and hold disputed rules for review.

For the Generic ADN pilot, order the tabs Prerequisites, Selection, Application, Comparison, Details and Articulation. Keep one course checker and a compact course table. Keep the worksheet in Selection. Adapt the Ingot Vigil tray checklist with Loopo Checkbox, PillMeter and Badge for the application steps. Group optional and conditional checks separately. Adding a program saves a local draft. Keep submission on the college portal.

Group links in Details. Promote the official portal and science equivalency form and keep full citation lists in founder review. Use the existing EmptyState and Select components for signed-out, missing documents, awaiting confirmation and synthetic comparison views. Provide no personal admission forecast.

### Academic comparison

Adapt the [Axon workflows table](https://ingotui.com/components/axon-workflows-table-73237151) with semantic row headers, a transcript column and filters. Put unmet or missing courses first, followed by planned courses, review items and matches. Pair tints with icons and words. Green indicates a passing grade or matched rule, blue a planned attempt, red an absent match or an unmet rule, amber an unresolved decision. A passing transfer grade can appear in a review row. Open a row to see the evidence page and what would resolve it.

The read-only matrix and auto-scored factors use one evaluation result. Never let a manual Selection scenario, application task or profile field change that result. Preview controls model missing files and account states. Check that turning off one file withdraws its matches and points, that a missing transcript holds overall GPA and that restoring sources restores the estimate. Check keyboard disclosure, narrow layouts, the empty filter and all files removed. Student Record will show detailed chronology separately.

Show current science points with the number of graded courses and a provisional label. Keep the cumulative minimum, the ranking course list and the worksheet subtotal distinct. Show the source of a missing transcript even if all uploaded files are selected. A completed qualification can be visible without earning points. Show both the supplemental course and its point value. Test the fictional Approved transfer state independently from real evidence. Review and copy draft questions in the comparison without sending them.

Keep Questions for LBCC in a single 44 px summary row. Show a preview of the full email on expansion. Group unresolved lab checks, omit answered questions and offer an optional signature that lasts only in the current view. Copy email includes the subject and body. When clipboard permission is unavailable, select the draft for manual copying. No delivery occurs.

Use the existing Ingot select and panels for the articulation preview. Separate alternatives from all-required sequences. Label missing catalog coverage explicitly. A shared descriptor gives evidence of a course match. It cannot verify a particular student's grade or lab attendance.

### Course lookup

Put Articulation after Details and Notes last. Show each course code with its title and label required sequences. Keep program notes grouped by category and leave the technical coverage audit in the offline review tool.

Exercise a matching source and receiving designation, a term before the catalog record, an unknown campus, an incomplete sequence, a combined science, an online lab, and a private exception. Check records with no earned credentials separately from those with a posted non-health degree. Provisional GPA rows list the units and grades used. A below-minimum grade cannot be silently dropped from an otherwise matched course to improve ranking.

### School guide

Open the program guide from the selected college or the saved profile in a separate tab. Use the same guide for both. Comparison opens the authenticated student view with confirmed records or sends the student to Documents. Cost and NCLEX results appear only in the summary.

### Auton onboarding and document package

Use a noninteractive score ring and two values. Honor reduced motion. Keep the points breakdown in the admissions report. Present the package as grouped rows with one source eye and a separate Edit action. Keep eligibility checks and unclaimed optional criteria out of this file inventory. Grade matched means the posted grade was identified. It leaves lab and transfer decisions with the college.

Check keyboard navigation, the narrow-screen modal, zoom, the profile fallback and the three-task pager. A science selection should highlight the same row in the live viewer and in the report for its own program. Repeated courses without a unique match should show the page only. Test that replacing a file removes old matches, that deferring a course removes its highlight and that unselected transcript rows are unchanged. Test the ZIP originals byte for byte.

### Local onboarding review

Use the Auton shell, Geist, Ingot icons, college marks and the same meter used in Documents. Keep Review in the stepper. Use Review and finish as the card heading with task access on the right. Keep personal details, the program selection and preliminary points in three independently reviewable sections. An unavailable score is distinct from zero. Show only published application windows and never substitute another program’s scoring guide. Reopen only what changed. Keep keyboard focus on the next section and respect reduced motion. Celebrate only a saved onboarding completion. Applications are separate.

### Student portal arrival

Use the existing Auton controls, Continua wordmark and Ingot icons. After a confirmed save, animate the six nursing cutouts in three pairs. The graduate lands last. Center the recap on a soft blue and lilac gradient. A single silver reflection crosses the portal button after it settles. Omit the reflection with reduced motion. Keep the same Geist weight, spacing and mark proportions in the student header and welcome. Hold the final welcome until the student opens the portal. The saving state has no completion indicators. Short copy reflects the actual file count, program choices and open tasks. Keep the portal inert while it loads underneath. Skip intro, Open student portal and Escape lead to the same destination. Restore focus to the portal when the welcome closes, or the review action when a save fails. Stagger portal sections once at entry, preserve their document order, and honor Reduce Motion.

The signed-in account marker and the Accounts search, tester filter, status badge and confirmation dialogs share the onboarding palette in src/patterns/auton.css. The blue flask and visible Tester account label identify the session even when the user has reduced motion enabled. Reset still requires the account-specific confirmation and administrator code.

### Administration

Use the shared Auton palette for the admin and staff workspaces, their loading states, attendance roster and dialogs. Keep the college branding on the public QR poster and check-in. Display each section title once. At tablet and phone widths the section picker replaces the sidebar and follows the same URL and unsaved-change checks.

In Admin, Workspace contains Overview, Accounts, Staff and Provider cleanup. Programs contains Program rules, Cohorts, Info sessions and Brand kit. Activity is hidden in both portals. Existing activity records remain available to the backend and old admin bookmarks for Activity open Overview.

On desktop, hover or focus a page to see what it does. The button at the right of the sidebar header switches between icons and the last expanded width. In the icon rail, click the Continua mark to expand. Drag the divider to resize the sidebar and workspace together. Release to save or press Escape to cancel. Use the arrow keys on the focused divider to resize. Double-click to reset. Each browser remembers Admin and Staff separately. Offline previews use separate preferences.

Show PDF upload health at the top of Overview. Active failures, stale checks, refresh errors and recent recoveries also appear on other admin tabs. Expand the row for individual checks and incident times. Refresh the visible workspace every 30 seconds and on reconnect or return. Mark results overdue after 11 minutes. Show Recovered for one hour after the first passing check, then keep the most recent incident available under Healthy.

Count unfinished students at their current step. The document success rate uses measured attempts only. Show a dash when the rate is unknown. The cost breakdown keeps historical reads and the existing pricing controls.

The offline admin preview uses fictional accounts. Search, tester filtering and record counts are available without a login. Changes to these accounts are disabled. Keep the original-layout comparison out of authenticated builds.


### Admin visual checks

Run `npm run test:visual` with Chrome or Chromium installed. Set `CHROME_BIN` if it is outside the standard installation locations. The offline build renders the admin workspace at 15 widths from 320 to 1440 pixels, including both sides of the sidebar and table breakpoints. It checks focus styling, icon spacing, button alignment, overflow and the transition from a pending tester to a completed deletion with a separate Reducto warning. The browser uses a temporary profile and synthetic accounts only. To inspect the same checks interactively, run `node scripts/staff-preview.mjs --visual-check` and open `.staff-preview/accounts-visual.html`.

The same offline check follows a closed account into **Provider cleanup**, verifies its receipt filter and expanded task details, and tests the search focus indicator, narrow layouts and missing references. Task names, requests, badges, results and timestamps share a first line on desktop. Align task IDs and account status on the second line. Provider task counts come from the full queue independently of account deletion history. Keep task references and receipt filters out of URLs.

Check every new admin table in `tests/admin-tables.jsx`. On desktop, match headings to cells and align first lines even when a name, email or timestamp wraps. On small screens, keep the column labels with their values and give actions space outside the data fields. The checks cover both agent cost views, alert details, PDF incident metrics, the staff directory, linked account records, deletion history, program rules, cohorts, responsive navigation, session schedules, attendance, both analytics tables, the college roster and both export history dialogs.

### Loading and access

All page entries with a loading screen use the same blue dither animation in `public/session-entry.js` and `public/session-entry.css`. The grid lives outside React so navigation, identity checks and data retrieval can hold the same frame. Both public program guides and the student flow use it too. Use SessionPending for blocking waits and GridPending with a descriptive label for a single section. Preserve the current view during background refreshes. Motion pauses when the grid is hidden and stays still with Reduce Motion.

The staff pool reads the current college through Convex. Each row represents a pathway or application, so a student can appear more than once. Record access is scoped to the viewer and pathway. It identifies a shared profile, signed packet or limited listing. The profile query checks authorization again when opened.
