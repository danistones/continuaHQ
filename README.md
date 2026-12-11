# Continua

The intelligence layer for allied health admissions.

Continua is an institutional platform for selective allied-health admissions. Published requirements, a confirmed student record, and staff review share one policy version. Preparation finishes before a person decides.

## Problem

- Requirements, rubrics, and deadlines are scattered across catalogs, PDFs, portals, and email, and differ by college, pathway, and cycle.
- Students cannot tell met, missing, and unverified prerequisites apart.
- Counselors and admissions staff repeat transcript, equivalency, and document review by hand.
- Applications have no shared path from completeness to a decision.
- Programs lack demand, readiness, capacity, and outcome figures with a definition and a source.

## Platform

| Domain | Capabilities |
|---|---|
| Institutional intelligence | Pathway maps, sourced policy ingestion, source review distinct from certification, published statistics only |
| Student intelligence | Transcript extraction with confirmation, prerequisite and GPA checks, advisory points, cycle roadmap |
| Counseling | Consented profiles, plans, caseload signals, counselor-edited briefs |
| Admissions | Pre-review, document checks, equivalency proposals, rubric scoring, exception queue on an immutable submission |
| Communications | Cited program assistance, inboxes, in-app messaging, information-session attendance |
| Analytics | Demand, seats, completion and licensure, review throughput, labeled by data origin |

## Architecture

- Convex is the backend for data, files, functions, workflows, and webhooks.
- Axon by Ingot UI is the design system.
- Agents share one runtime, tool registry, and proposal queue.
- Deterministic engines own eligibility, GPA, points, and document names.
- Campus rules are versioned configuration.
- Authorization, audit, and provider cost run once on the server.

| Standing | Technologies |
|---|---|
| Approved | Convex. Axon by Ingot UI (license purchased). |
| Under evaluation | Next.js and Vercel; Clerk, Better Auth, or WorkOS; Resend; Reducto; Context.dev; AI SDK with Anthropic. |

External email, extraction, and web retrieval wait on vendor approval. In-app messages are canonical. Official transcripts and SMS are outside the first demonstration.

## Market

Customers are educational institutions. Users are students, counselors, admissions teams, program directors, and administrators.

Initial market: California community college nursing. Reference pilot: LBCC ADN, reported interest, no signed partnership. Next: vocational nursing, LVN-to-RN, concurrent enrollment, then dental hygiene and other allied health.

## Engineering principles

- Build in dependency order on one engine, authorization layer, and cost ledger.
- Treat agents as scoped capabilities on shared infrastructure.
- Validate with strict types at boundaries.
- Keep source wording and submitted applications immutable and attributable.
- Leave missing evidence unresolved.
- Agents prepare. Staff certify policy, approve equivalencies and replies, and decide admission.

## Landing page

The public site is `apps/landing`. Figures on it are examples. The walkthrough form checks an inquiry and does not store or send it.

```bash
npm install --prefix apps/landing
npm run dev
```

`npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` from the repository root run in `apps/landing`.

## Product foundation

The product app is `apps/web`. Convex is the backend. Authentication uses Convex Auth with email and password, which is provisional while the auth vendor remains open.

Students sign up from the landing page. Program staff join by invitation. Roles are student, counselor, program director, program coordinator, program admin, and founder. Staff roles currently receive every staff permission.

```bash
npm install
npm install --prefix apps/landing
npx convex dev
npm run dev:web
npm run storybook
```

Copy `.env.example` when configuring a deployment. `NEXT_PUBLIC_CONVEX_URL` must point at the Convex deployment. External email and other side effects stay off unless `CONTINUA_EXTERNAL_EFFECTS=on`.

The first staff invitation is created from the Convex CLI with the internal function `bootstrap.firstInvitation`, because invitation email is not sent.

Transcript intake uses simulated inbound messages and synthetic students. Staff review the queue at `/staff/transcripts`. Students track their own deliveries at `/transcripts`. No mailbox is configured, and notices stay in the app.

## Project status

The institution-first marketing site and the Convex authentication foundation are in this work. Later feature modules are not built yet. Target pilot demonstration: January 6, 2027, synthetic LBCC ADN, not a production launch. Founder: Dani Stones.

[continua.sh](https://continua.sh/) is a separate Continua HQ catalog, not these workspaces.

## Documentation

Canonical planning documents. Not in this repository yet.

| Document | Responsibility |
|---|---|
| [AGENTS.md](AGENTS.md) | Engineering rules |
| [docs/FOUNDER_DECISIONS.md](docs/FOUNDER_DECISIONS.md) | Owner decisions |
| [docs/SPEC.md](docs/SPEC.md) | Product behavior and domain model |
| [docs/FEATURES.md](docs/FEATURES.md) | Feature inventory and scope |
| [docs/AGENT_REGISTRY.md](docs/AGENT_REGISTRY.md) | Agents, tools, and metering |
| [docs/TECH_STACK.md](docs/TECH_STACK.md) | Technology research |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Prior visual proposal, not Axon |
| [docs/PROGRAM_RESTRICTIONS.md](docs/PROGRAM_RESTRICTIONS.md) | Versioned campus rules |
| [docs/BUILD_SEQUENCE.md](docs/BUILD_SEQUENCE.md) | Implementation order |
| [docs/PILOT_ROADMAP.md](docs/PILOT_ROADMAP.md) | Demonstration and real-data gate |
| [docs/COMPETITORS.md](docs/COMPETITORS.md) | Competitor research |
| [docs/BUSINESS_OPPORTUNITIES.md](docs/BUSINESS_OPPORTUNITIES.md) | Commercial research |
