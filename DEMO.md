# Continua institutional demo

Open `/demo` from the homepage. This browser-only walkthrough uses fictional records and a public reference program. It has no connection to campus systems or signed-in accounts. LBCC is a reference only. No affiliation, pilot or endorsement is implied.

## Run and verify

Use Node 24. Run `npm ci`, `npm run check`, `npm test` and `npm run build`. Serve the build with `npx vite preview` and open `/demo`. For a portable copy, run `node scripts/institution-preview.mjs` and open `.staff-preview/Continua-Institution-Demo.html` in a current browser. The example requires no credentials. Use fictional notes only. Reset restores the sample data for this tab. If session storage is unavailable the example works in memory until reload.

## Walkthrough for a college

1. Start in the staff applicant pool. Search Amelia Brooks, inspect the stage and compare file-based and projected totals. Select **Start as student**.
2. Open **Student record** and expand Human Anatomy. Check which evidence is missing for lab format. Report a different physiology grade. Open **Point tracker** and select Science GPA. The transcript still shows B. Compare Files with Projected. The language claim adds one possible point.
3. In **My application**, switch off sharing and return to Staff. Amelia’s row shows Private. Restore sharing, review the sample and submit. Open the staff view, start review and request the service letter.
4. Switch back to Amelia. Attach and resubmit the sample letter. In the tracker open Volunteer hours to inspect the source. File-based points move from 60 to 63 and the projection moves from 61 to 64. The program must verify the site, dates, eligibility and lab format.
5. Return to staff. Mark the file reviewed and choose a simulated outcome. An offer holds a place. In Amelia’s view confirm the seat or decline the offer. Compare the seat count under **Cohorts**.
6. Review a cohort’s saved criteria, explore program rules and try a change for a future intake. Check **Activity** for staff changes. Reset before another walkthrough.

## What the demo proves

| Area | Implementation | Boundary |
| --- | --- | --- |
| Student | The current point tracker, file viewer, program matcher and scoring functions use prebuilt readings and three locally generated sample PDFs. | The course list, sharing control and correction are simplified examples. The demo performs no document extraction. |
| Staff | The current applicant pool, filters, director rules editor, cohort snapshots and activity use local fixtures. | Of 32 examples, only Amelia has a calculated student record. Rule edits never change her fixed reference cohort. No live permissions are tested. |
| Handoff | The example exercises the cohort status and capacity checks. | Application submission, staff file details, evidence requests, decisions and seat responses are simulations. No message is sent and no signed record is created. |

## Separate component previews

The former staff queue and its applicant bookmarks return to the homepage. Student, school, task and gallery previews remain available at `/#/student/overview`, `/#/school/settings`, `/#/staff/tasks` and `/#/student/gallery`. Their records are separate from the new demo.

The [student access preview](http://localhost:3000/#/student/gallery/access) offers seven states and a full-screen view. It uses the same form as the student routes with a simulated service. Use 123456 to complete the preview. It sends no email and never contacts Clerk or Convex.

## Front end and provenance

React 19, Base UI, Tailwind v4 and Geist. The code in src/ingot comes from Ingot UI's [MIT Loopo system](https://github.com/jubayer910/Loopo/tree/191a4bcad8d17500ba97513cd3cbe34ffbbfeac4). See public/licenses for the upstream license, icon attribution and font license. Loopo's tokens and Tailwind bridge are imported before the Continua overrides.

Foundation controls include Button, Badge, AvatarGroup, Input, IconButton, Select, Switch, Checkbox, SearchField, Tabs, SegmentedControl, Tooltip, Dialog, DropdownMenu, EmptyState, SidebarNav, PillMeter, Donut, DataTable and Toast. The app adapts sizing, controlled state, accessibility and domain-specific rows. The Icon export also includes inlined Loopo block icons with source filenames. The checklist combines Loopo controls and the milestone indicator adapts the payout timeline. All icons come from the Loopo repository. Branding and campus artwork are original.

The integrated Loopo source has no standalone skeleton or full-panel error state. Skeleton rows use Loopo colors and a local reduced-motion-aware CSS animation. A retry panel composes EmptyState and Button. Input supplies form errors. Interaction transitions come from Loopo controls. The gallery is lazy loaded with the same skeleton.

## Authenticated development and the demo

The separate development route at `/local` stores an authenticated account in Convex. It has no demo role switcher and shares no state with this simulation. See the [setup guide](README.md).

The legacy preview module src/data/model.ts defines serializable application state, commands, validation and transitions. The UI reads a snapshot and dispatches typed commands via the AdmissionsClient in src/data/client.ts. For a Convex deployment, implement the client subscription with a reactive query and map each command to a validated mutation. Preserve student, program, file-version, task and review history relationships. Generate IDs and dates on the server. Read permissions and role checks must be enforced there before handling real data. Replace the browser-local storage adapter and demo role switcher. The demo itself requires no Convex runtime or credentials.

## Marketing homepage

The homepage opens `/demo`. The applicant pool snapshot shows three representative rows per stage from the initial fictional cohort. Selecting an applicant opens their record in the demo. The homepage always shows the original sample values.
