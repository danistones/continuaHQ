# Continua interface decisions

## Build with Ingot UI

Use the [component gallery](http://localhost:3000/#/student/gallery/access) to try a state before adding a new control. The source for the current controls is the [Ingot UI Loopo system](https://ingotui.com/systems/loopo), pinned in [DEMO.md](../DEMO.md). Import controls through `src/ui.tsx`. Preserve the upstream licenses. New shared arrangements go in `src/patterns`. Feature folders own workflows, content and calls to services.

The [Axon sign-in](https://ingotui.com/components/axon-sign-in-page-80954819) and [sign-up](https://ingotui.com/components/axon-sign-up-page-80955210) templates inform the type hierarchy, visible field labels, email icon and account switch. The [Loopo signup](https://ingotui.com/components/loopo-sign-up-page-25452578) is a second reference. Their full layouts include unrelated products and authentication choices. We use the functional Loopo primitives, the original Continua campus and the existing indigo mark. No Pro source files were imported. For future Axon work, use [authenticated Ingot access](https://ingotui.com/mcp) to check the component, tokens and distribution terms before adding source to the public repository.

| Student task | Chosen building blocks | Behavior to review |
| --- | --- | --- |
| Sign in, register and verify | FormSurface, FormIntro, Input, FormAction, Button, Icon | One field per step. Edit email, paste a code, resend, recover from an error. |
| Personal information | Input, Select, Checkbox, FormAction | Keep original name spelling, link validation to each field, handle optional address units and require explicit contact consent to advance. |
| Schools of interest | SearchField, Checkbox, Badge, EmptyState | Filter without losing selections. Keep interests separate from attendance. |
| Pathways | Checkbox, Icon, Badge | Allow multiple selections. Show when a choice has been deferred. |
| Documents | FileUpload and FileTypePdfBulk icons, Button, Dialog, Toast, EmptyState | Label the native file picker. Show per-file progress and errors. Confirm replacement. Keep TEAS independent of schools. |
| Review and student profile | Panel, Badge, Button, Dialog | Summarize saved data, link to the relevant editor and show incomplete sections. Only Finish setup completes onboarding. |

The first row is implemented in this branch. The other rows guide the next iterations. Use the [Axon review queue](https://ingotui.com/systems/axon) and permissions views as candidates for staff work later.

## Applying the Intelligent UI article

[How we built Intelligent UI in ChatGPT](https://openai.com/index/how-we-built-intelligent-ui/) describes a response system that generates interactive views. Continua uses the following principles in a conventional React app.

1. **Compose at the task level.** Start with semantic elements and existing controls. Let each page supply the order, copy and actions. For example, one verification field supports native paste and autofill across phones and laptops.
2. **Set the defaults once.** Use Loopo’s `--fu-*` tokens, Geist and the shared form spacing, typography and primary action. The larger Input supports touch and browser zoom while keeping compact controls available for dense views.
3. **Keep the interface useful during loading.** Render the form immediately. Allow typing while Clerk connects. Enable submission when ready. Preserve the email when switching modes, discard obsolete codes and never put either value in the URL or persistent browser storage.
4. **Keep service access narrow.** The form can only send, resend and verify. The real adapter uses Clerk. The gallery uses an isolated simulation. Convex validates identity, roles and ownership. A preview can never create an account. Authentication does not need model-generated code or a runtime for executing it.
5. **Fit the interaction to the device.** Use native form submission, a numeric keyboard for verification, one keyboard focus target per input and visible errors. Keep decorative artwork separate from the controls. Honor reduced motion.
6. **Check states, sizes and cost.** Exercise the gallery, then test the real integration in development. Compare the production-mode bundle and check that the preview loads on demand. Add a new primitive only after identifying a specific gap in Ingot.

## Acceptance checks for student access

- Open [the sign-in preview](http://localhost:3000/#/student/gallery/access-sign-in) or [the registration preview](http://localhost:3000/#/student/gallery/access-sign-up). Use the example email. Any incorrect six digits should show a field error. Use 123456 to finish the simulation. No code is delivered.
- Check 320, 390, 768 and desktop widths. Try keyboard-only navigation, paste, change email, re-send, invalid and expired codes, service errors, slow requests and reduced motion. Inspect the accessibility tree for names and error associations.
- Use [local sign-up](http://localhost:3000/sign-up) for a real Clerk **development** test. Follow the [development instructions](../README.md) for test addresses. Check exactly one active student user, one linked profile and no staff membership. A reload or returning sign-in must reuse those records. Confirm progress, sign-out and signed-out deep links.
- Keep production changes separate from a design review. The landing page, demo, legacy routes, Clerk configuration and Convex schema stay independent of this branch.
