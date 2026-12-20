# Continua

The interactive demo is a browser-local nursing admissions simulation. The Long Beach City College ADN program is the reference for the scenario. All requirements, dates, applicants, staff, files and admissions outcomes are fictional. The demo never uploads files or sends mail.

## Run and test

With Node 24, run `npm ci`, `npm run check`, `npm test`, and `npm run build`. Serve the static `dist/` directory. Hash navigation requires no special route handling. The Demo guide in the app provides the walkthrough. Reset demo restores the original sample database. Reloading or changing views retains changes in the current browser.

## Portfolio and admissions workflow

- Complete English Composition and attach the simulated score report as Maya Chen. Confirm and submit.
- School admin manages seats, dates, intake and an optional prerequisite. Changes to the course list affect drafts. A submission preserves the required course count.
- Staff can manage personal tasks independently. Search for ADN-1042 in the review queue, start a review and open each file. A correction request unlocks only that file. Return as Maya, attach the replacement and resubmit, then restart review as staff. Both files must be approved to release a simulated decision. Return to Application status as Maya.
- Open the Component gallery to inspect 29 reusable examples across 99 states. All gallery data is isolated from the workflow.

The [student access preview](http://localhost:3000/#/student/gallery/access) offers seven states and a full-screen view. It uses the same form as the student routes with a simulated service. Use 123456 to complete the preview. It sends no email and never contacts Clerk or Convex.

## Front end and provenance

React 19, Base UI, Tailwind v4 and Geist. The code in src/ingot comes from Ingot UI's [MIT Loopo system](https://github.com/jubayer910/Loopo/tree/191a4bcad8d17500ba97513cd3cbe34ffbbfeac4). See public/licenses for the upstream license, icon attribution and font license. Loopo's tokens and Tailwind bridge are imported before the Continua overrides.

Foundation controls include Button, Badge, AvatarGroup, Input, IconButton, Select, Switch, Checkbox, SearchField, Tabs, SegmentedControl, Tooltip, Dialog, DropdownMenu, EmptyState, SidebarNav, PillMeter, Donut, DataTable and Toast. The app adapts sizing, controlled state, accessibility and domain-specific rows. The Icon export also includes inlined Loopo block icons with source filenames. The checklist combines Loopo controls and the milestone indicator adapts the payout timeline. All icons come from the Loopo repository. Branding and campus artwork are original.

The integrated Loopo source has no standalone skeleton or full-panel error state. Skeleton rows use Loopo colors and a local reduced-motion-aware CSS animation. A retry panel composes EmptyState and Button. Input supplies form errors. Interaction transitions come from Loopo controls. The gallery is lazy loaded with the same skeleton.

## Authenticated development and the demo

The separate development route at `/local` stores an authenticated account in Convex. It has no demo role switcher and shares no state with this simulation. See the [setup guide](README.md).

The demo module src/data/model.ts defines serializable application state, commands, validation and transitions. The UI reads a snapshot and dispatches typed commands via the AdmissionsClient in src/data/client.ts. For a Convex deployment, implement the client subscription with a reactive query and map each command to a validated mutation. Preserve student, program, file-version, task and review history relationships. Generate IDs and dates on the server. Read permissions and role checks must be enforced there before handling real data. Replace the browser-local storage adapter and demo role switcher. The demo itself requires no Convex runtime or credentials.

## Verification

Automated tests cover gates, course-policy snapshots, corrections, versioning, available seats, alternative decisions, staff tasks, invalid inputs and reset. Browser QA covered the role switcher, settings, tasks, the complete correction and admission path, reload, gallery controls and state selection, and desktop, 768, 390 and 320 pixel layouts.

## Marketing homepage

The site root opens the public marketing page. Its only marketing action opens the interactive demo at `#/staff/queue`. Select the Continua wordmark to return home. Direct routes such as `#/student/overview`, `#/school/settings` and `#/student/gallery` remain available.

The homepage uses the existing Loopo components, plus a marketing layout and a campus illustration. Newsreader Italic is served locally under the Open Font License. The three-role preview uses a separate, ephemeral copy of the fictional records. Changing the program's course policy updates the student preview. The correction walkthrough and the scripted Ask Continua examples run entirely in the browser. They neither access the user's demo state nor send information to an external service.
