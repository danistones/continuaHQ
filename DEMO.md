# Continua

The interactive demo is a browser-local nursing admissions simulation. The Long Beach City College ADN program is the reference for the scenario. All requirements, dates, applicants, staff, files and admissions outcomes are fictional. The demo never uploads files or sends mail.

## Run and test

With Node 24, run `npm ci`, `npm run check`, `npm test`, and `npm run build`. Serve the static `dist/` directory. Hash navigation requires no special route handling. The Demo guide in the app provides the walkthrough. Reset demo restores the original sample database. Reloading or changing views retains changes in the current browser.

## Portfolio and admissions workflow

- Complete English Composition and attach the simulated score report as Maya Chen. Confirm and submit.
- School admin manages seats, dates, intake and an optional prerequisite. Changes to the course list affect drafts. A submission preserves the required course count.
- Staff can manage personal tasks independently. The public sample on the homepage shows a document correction with separate fictional data.
- Open the Component gallery to inspect 29 reusable examples across 99 states. All gallery data is isolated from the workflow.

The [student access preview](http://localhost:3000/#/student/gallery/access) offers seven states and a full-screen view. It uses the same form as the student routes with a simulated service. Use 123456 to complete the preview. It sends no email and never contacts Clerk or Convex.

## Front end and provenance

React 19, Base UI, Tailwind v4 and Geist. The code in src/ingot comes from Ingot UI's [MIT Loopo system](https://github.com/jubayer910/Loopo/tree/191a4bcad8d17500ba97513cd3cbe34ffbbfeac4). See public/licenses for the upstream license, icon attribution and font license. Loopo's tokens and Tailwind bridge are imported before the Continua overrides.

Foundation controls include Button, Badge, AvatarGroup, Input, IconButton, Select, Switch, Checkbox, SearchField, Tabs, SegmentedControl, Tooltip, Dialog, DropdownMenu, EmptyState, SidebarNav, PillMeter, Donut, DataTable and Toast. The app adapts sizing, controlled state, accessibility and domain-specific rows. The Icon export also includes inlined Loopo block icons with source filenames. The checklist combines Loopo controls and the milestone indicator adapts the payout timeline. All icons come from the Loopo repository. Branding and campus artwork are original.

The integrated Loopo source has no standalone skeleton or full-panel error state. Skeleton rows use Loopo colors and a local reduced-motion-aware CSS animation. A retry panel composes EmptyState and Button. Input supplies form errors. Interaction transitions come from Loopo controls. The gallery is lazy loaded with the same skeleton.

## Authenticated development and the demo

The separate development route at `/local` stores an authenticated account in Convex. It has no demo role switcher and shares no state with this simulation. See the [setup guide](README.md).

The demo module src/data/model.ts defines serializable application state, commands, validation and transitions. The UI reads a snapshot and dispatches typed commands via the AdmissionsClient in src/data/client.ts. For a Convex deployment, implement the client subscription with a reactive query and map each command to a validated mutation. Preserve student, program, file-version, task and review history relationships. Generate IDs and dates on the server. Read permissions and role checks must be enforced there before handling real data. Replace the browser-local storage adapter and demo role switcher. The demo itself requires no Convex runtime or credentials.

## Marketing homepage

The homepage and `/demo` both offer the embedded review sample. The former standalone staff queue and applicant bookmarks return to the homepage. Student, school, task and gallery previews remain available at `#/student/overview`, `#/school/settings`, `#/staff/tasks` and `#/student/gallery`.

Select Maya, approve the transcript, request a replacement and resubmit as the student. Approve the revised report to reach the decision-ready state. The sample resets on reload. It does not read or change the separate previews or authenticated records.
