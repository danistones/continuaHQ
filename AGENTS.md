<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

`node_modules/convex/docs/index.md` lists every page.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

## Component sourcing

Ingot UI is the primary component source. Axon is the primary design system.
Other Ingot design systems may be used when they provide relevant functionality,
adapted to Axon tokens: Geist, accent #0f766e, dark teal #03363d, positive #17a673, ink #15171c.
Do not trust get_tokens for Axon if it returns another system's colors. Source Axon tokens from Axon component code and catalog data.

Search the authenticated Ingot UI catalog before concluding a component does not exist.
Reuse order: an existing Axon component; another Ingot system adapted to Axon tokens; adapt an existing Ingot component; compose existing Ingot components; custom only when absolutely necessary and only after Dani Stones approves.
Reworking an Ingot component is acceptable. Recreating an available component is not.
Do not introduce independently designed buttons, cards, charts, icons, loaders, animations, or other primitives.
Do not install additional UI libraries. @base-ui/react is an Ingot primitive dependency, not a separate design system.
If something is unavailable, report the gap. If Ingot MCP access is unavailable, report the blocker instead of presenting a custom implementation as Ingot UI.

## Sandbox development

The component laboratory is interface exploration, not product implementation.
Use Storybook. Proposed components must be individually interactive, with realistic synthetic data and lightweight local state.
Do not implement production backend behavior, external APIs, or AI credits for a demonstration.
Keep mock data separate from production logic.
Keep screens independent. Do not finalize workflows, onboarding sequences, database schemas, production agents, or authentication as part of laboratory work.
Organize Storybook only into categories that contain useful demonstrations.
Maintain the inventory at shared/ingot/INVENTORY.md.
Run audit_ui before finishing UI work.
