# Continua interface decisions

## Build with Ingot UI

Use the [component gallery](http://localhost:3000/#/student/gallery/access) to try a state before adding a new control. The source for the current controls is the [Ingot UI Loopo system](https://ingotui.com/systems/loopo), pinned in [DEMO.md](../DEMO.md). Import controls through `src/ui.tsx`. Preserve the upstream licenses. New shared arrangements go in `src/patterns`. Feature folders own workflows, content and calls to services.

### Visual direction

Use [Axon](https://ingotui.com/systems/axon) as the visual reference for the student app. Choose components from any Ingot system based on how well they serve the student. Use Geist, the blues from Axon's access templates (`#4eb0ff` and `#1b8ce8`), neutral surfaces, understated borders and Ingot icons. Darken the blue behind white text and on links for contrast. Axon embeds styles in each component. Map those styles to Continua's shared `--fu-*` variables when adapting controls. Keep success, warning and error states distinct from the primary action.

Preserve the order and emphasis of the page title, section heading, field label, help or error message and actions. Give the main action the strongest treatment. Keep secondary actions such as Back and Skip visually distinct from Continue and Finish. Check reading order, keyboard focus, contrast and mobile layout when combining components. Compare alternatives with the same content and states in the gallery before choosing one.

### Component references

The [Axon sign-in](https://ingotui.com/components/axon-sign-in-page-80954819) and [sign-up](https://ingotui.com/components/axon-sign-up-page-80955210) templates inform the type hierarchy, visible labels, button treatment and account switch. Loopo controls handle input and actions. The two illustrations share a coastal watercolor palette. Sign-up shows a student's books and stethoscope on a terrace overlooking the bay. Sign-in follows nursing students from campus toward the hospital. The original campus panorama stays on the landing page.

Limit background motion to the waves in the bay on sign-in and the steam rising from the coffee on sign-up. Keep the cup, the surroundings and the forms stationary. Align each detail with the painting’s crop at each breakpoint. Respect Reduce Motion on first load and when the system setting changes. Check that the pause button works from the keyboard and that switching between forms preserves the motion setting and the typed email.

Use [BrandMark](../src/BrandMark.tsx) beside the Continua wordmark. Only the dot moves. It hops into the gap beside the C, follows the upper curve, retraces the arc and settles back once. Keep the curves and wordmark still, leave the gap clear at mobile sizes and skip the animation when reduced motion is enabled. Use the static assets for favicons, small message icons and email.

Use [Clerk's custom email code flow](https://clerk.com/docs/guides/development/custom-flows/authentication/email-sms-otp) for both pages. Render the sign-up challenge container before creating a registration attempt. Keep codes in memory, verify through Clerk, finalize the session and hand off to `/student` for Convex to resolve the saved route. Omit template passwords, social providers, SSO and unrelated dashboard content.

The [Loopo Search field](https://ingotui.com/components/search-field) provides the school input. Base UI handles the searchable dropdown. The [Spendix Queue list](https://ingotui.com/components/spendix-queue-list-3632222) supplies the selected-row layout. Each row has an Ingot school icon, its BRN name and one Remove action. Keep the list hidden when empty and leave unverified program details out.

Other candidates reviewed through [Ingot UI](https://ingotui.com/mcp) are ready for comparison in the gallery.

| Candidate | How to adapt it |
| --- | --- |
| [Montra stepper](https://ingotui.com/components/montra-stepper-3830712) | Show the four onboarding steps and review. Use the saved step and distinguish skipped steps from completed ones. |
| [Axon filter popover](https://ingotui.com/components/axon-filter-popover-73237582) | Try filters when the school catalog grows. Preserve selections when changing or clearing filters. |
| [Abotix upload evidence](https://ingotui.com/components/abotix-upload-evidence-826280) | Reuse the file list and progress layout. Use real upload states and the 5 MiB PDF limit. Keep college transcripts separate from the TEAS report. |

### Student workflows

| Student task | Chosen building blocks | Behavior to review |
| --- | --- | --- |
| Sign in, register and verify | FormSurface, FormIntro, Input, FormAction, Button, Icon | One field per step. Edit email, paste a code, resend, recover from an error. |
| Personal information | Input, Select, Checkbox, FormAction | Keep original name spelling, link validation to each field, handle optional address units and require explicit contact consent to advance. |
| Schools of interest | SearchField, Combobox, Spendix Queue list, Badge, Button | Search or browse multiple ADN schools. Enable Continue after a selection. Offer Skip while the list is empty. |
| Pathways | Checkbox, Icon, Badge | Allow multiple selections. Show when a choice has been deferred. |
| Documents | FileUpload and FileTypePdfBulk icons, Button, Dialog, Toast, EmptyState | Label the native file picker. Show per-file progress and errors. Confirm replacement. Keep TEAS independent of schools. |
| Review and student profile | Panel, Badge, Button, Dialog | Summarize saved data, link to the relevant editor and show incomplete sections. Only Finish setup completes onboarding. |

Use the [Axon review queue](https://ingotui.com/systems/axon) and permissions views as candidates for staff work later.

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
- In onboarding, confirm Skip and disabled Continue are visible before selection. Choose a school and continue, return, then remove it. Check autosave, reload, review and the completed profile. Cancelling profile edits must leave saved interests untouched.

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

Put Articulation after Details. The integrated view includes the comparison table, school notes and coverage. Keep the technical rollout plan in the separate research file. On narrow screens the six program tabs use two rows. Check a course opens from both Prerequisites and Articulation, carrying over the selected sending college. The receiving selector defaults to LBCC Generic ADN. Choosing a college alone switches to a catalog-only lookup and hides admission conditions. A changed college or requirement clears the previous inputs.

Exercise a matching source and receiving designation, a term before the catalog record, an unknown campus, an incomplete sequence, a combined science, an online lab, and a private exception. Check records with no earned credentials separately from those with a posted non-health degree. Provisional GPA rows list the units and grades used. A below-minimum grade cannot be silently dropped from an otherwise matched course to improve ranking.

### School guide

Use the selected school's existing queue row for one link to its verified route. Preserve the current tab and the draft. Reuse the same link in the saved profile. The public guide has no reviewer controls, demo records or account messages. It reads PDFs only after explicit selection. Check that the course dialog shows one option per college first, keeps sequences together and expands alternatives. Count a grade- and term-qualified course as met while keeping any pending lab proof visible. Keep transcript totals collapsed inside the GPA explanation.
