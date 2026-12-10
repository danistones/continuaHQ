# Continua

**The intelligence layer for allied health admissions.**

Continua is an AI-native institutional intelligence, academic planning, and admissions operations platform. It connects what a college has published, what a student has completed, and what an admissions office must decide, so the repetitive work of preparation is done before a person sits down to judge it.

We sell to educational institutions. Students, counselors, and admissions staff are the people who use the product. The first market is nursing at California community colleges. Long Beach City College’s Associate Degree in Nursing program is the primary reference pilot: an owner-reported interest, not a confirmed partnership, and not an endorsement. The same architecture is meant to carry vocational nursing, LVN-to-RN, concurrent enrollment, dental hygiene, and other allied health pathways as configuration, not as a second product.

Founder: Dani Stones. Public site: [Continua HQ](https://continua.sh/).

This document is the introduction. Requirements, feature inventory, agent contracts, and the build sequence live in the project documents named at the end. Those files are the authority for implementation detail. They are not yet in this git repository.

---

## Why Continua exists

Selective allied health admissions is still a document problem that happens to have a website.

A California community college nursing program does not publish one authoritative requirements object. Prerequisites, grade floors, science recency, lab modality, TEAS rules, information-session attendance, document names, and multicriteria worksheets are spread across catalog pages, PDFs, application portals, spreadsheets, and email. Neighboring colleges do not use the same rules. A single college does not keep one rule stable across ADN, vocational nursing, LVN-to-RN, and concurrent pathways, or even across cycles. Of 77 California community college ADN programs in the Chancellor’s Office 2023–24 nursing report, 63 reported multicriteria selection and 14 did not. Statute covering programs that adopt multicriteria selection on or after July 1, 2025 requires them to use specified criteria. The public record and a college’s current worksheet can disagree; Long Beach City College is listed among non-multicriteria programs in that 2023–24 report and also publishes a multicriteria worksheet. That drift is the normal state of this market, not an edge case.

Students pay for the fragmentation in semesters. They reconstruct prerequisites by hand, take courses a program will not accept, miss a short application window, or sit out a cycle because nobody could say what was still missing. Counselors repeat the same transcript reading: which attempt counts, whether a combined anatomy and physiology course can stand in for two requirements, whether an online lab is allowed, whether a course from another college is equivalent. Admissions staff then do a second reading of the same records, plus supporting documents, points evidence, and selection rules, often in a local portal built for form intake rather than judgment. Program offices answer the same policy questions all year. Directors cannot see, in one place, how many people are actually ready, where files stall, or which published statistic is a regulatory table and which is an applicant count the college has never released.

Systems already on campus cover slices of this. A student-information system records enrollment. A degree audit checks progress toward a credential for students already in a curriculum. A CRM manages campaigns. A centralized application service moves files between colleges. None of them is the institution’s own selective-admissions brain: versioned local policy, a confirmed academic record, an exception queue, and a person who still decides.

Continua is that layer. It holds the college’s requirements as versioned, sourced configuration; holds the student’s record as evidence with a provenance; runs the calculations that must be exact; and uses specialized agents to prepare everything else. The institution keeps authority over certification, equivalency, and admission.

---

## Mission and vision

Continua should change the working relationship between a student, a counselor, an admissions office, and the program that owns the rules.

The point is not a digital copy of today’s packet review. The point is coordination. A requirement the director publishes is the same requirement the student sees, the counselor briefs from, and the reviewer scores against. A transcript the student confirms is the record the engine evaluates. A question about a combined anatomy course arrives with the rule it touches, and the reply leaves only when a staff member sends it. An application freezes at submission. Later corrections are amendments, not silent edits.

The operating aim is to take repetitive preparation off people’s desks: transcript reading, prerequisite checks, points assembly, routine policy answers, file completeness, equivalency research. Professionals then spend their time on the decisions that require them: whether a course counts, whether a file is ready, who is admitted, what the program will certify as its own policy.

The pilot hypothesis is a **60–80% reduction in active time on defined repetitive workflows**, including the time staff spend correcting agent output. That is a measurement target. It is not a result, and it is not a claim about all staff time. Until paired cases are observed, Continua does not advertise a time saving.

The line that governs the product:

**Agents do the work. Your staff make the decisions.**

---

## Who Continua serves

Institutions are the customer. Everyone else is a user with a defined scope, or Continua itself operating the platform.

Go-to-market is institution-first. Students are essential: a program page they trust is how a college sees the product work, and a complete student journey is part of the pilot. Students are not the buyer. The current commercial hypothesis is that the college or program funds access, and that applicants are not charged for core Continua use. No price, contract, or procurement vehicle is established. Pricing research stays internal until interviews justify a public figure.

| Audience | What they are accountable for | What Continua is for |
|---|---|---|
| **Students** | Choosing a pathway, finishing the right courses, and filing a complete application | A personal record of programs, cycles, confirmed coursework, missing evidence, advisory points, and the next honest step |
| **Academic counselors** | Educational planning and prerequisite judgment for students who have authorized them | A consented caseload, an evidence-backed brief before the appointment, and a plan the counselor edits |
| **Admissions teams** | File review, equivalency, points evidence, applicant communication, and the recommendation a person will stand behind | An exception-first queue: complete files wait, unresolved files arrive with the rule, the record, and a draft |
| **Program directors and coordinators** | Requirements, cycles, capacity, and whether published policy is actually the program’s | Versioned rules, a certification step that is not the same as “we scraped the website,” and a cycle picture with sources |
| **College administrators** | Efficiency, program portfolio, reporting, and governance across the institution | Tenant-scoped configuration, audit, aggregate outcomes, and a separation between public statistics and private operations |
| **Continua platform administration** | Onboarding colleges, agent quality, provider spend, support, and commercial research | A private founder console: institutions, runs, cost, tickets, and public-source competitor and pipeline research |

Counselor access is not “every student who created an account.” It is an explicit grant: which records, which institution, what purpose, when it expires, and how it is revoked. Admissions authority stays with admissions roles. Publishing a policy is not the same act as the program certifying it. Platform staff do not have routine access to student records.

---

## How the work is organized

Six pillars describe the product. The feature register is the inventory behind them: 151 feature ids, plus 22 data-intelligence ids the build sequence adds. This page does not restate that inventory.

```mermaid
flowchart LR
  knowledge[Institutional knowledge]
  student[Student record]
  counsel[Counseling]
  files[Application file]
  decision[Staff decision]
  memory[Institutional record]

  knowledge --> student
  knowledge --> counsel
  student --> counsel
  student --> files
  counsel --> files
  files --> decision
  decision --> memory
  memory --> knowledge
```

### Institutional intelligence

Continua keeps a college as a structure, not a bookmark.

A profile runs from district and college through campus, department, credential, pathway, and cycle, including programs that are not nursing. Nursing is ingested in depth first: ADN, vocational nursing, LVN-to-RN, and concurrent enrollment where the college actually offers them. The rest of the catalog is an honest index. A program can be catalog-only, in review, source-reviewed, institution-certified, or closed. Those states are not synonyms.

Discovery reads public catalogs, program pages, and policy documents the college has published, under the site’s terms, and stores the original wording with a locator, a hash, and a retrieval date. Normalized rules live beside that wording. They never replace it. Restrictions are versioned configuration: course combinations, lab modality, recency, exam attempts, attendance, document names, selection rubrics. Long Beach observations, including filename patterns and science rules, are source notes in `docs/PROGRAM_RESTRICTIONS.md`. They are not certified LBCC policy, and they are not hardcoded.

Historical statistics enter the same way. A figure has a definition, a population, a period, and a provenance class: public official source, institution-provided import, first-party Continua activity, or synthetic demonstration. Known public series, such as Board of Registered Nursing program lists and NCLEX tables or Chancellor’s Office awards, are usable only at the grain those tables actually have. A statewide rate is not an LBCC ADN acceptance rate. An unpublished applicant count stays unpublished. Missing is not zero, and Continua does not invent the missing year.

Program staff review what was found. Only an authorized institutional reviewer can certify a policy version. Founder review does not light that badge. A material edit drops certification on what changed until the program signs again. Watchers propose diffs. They do not publish them.

### Student intelligence

A student should be able to see one pathway clearly, and more than one pathway without starting over.

Onboarding is adaptive and can skip optional steps. It cannot skip a consent that a specific disclosure requires. The student can track more than one institution, nursing track, and application cycle. Each target keeps its own deadline and its own evaluation.

Academic history enters as an unofficial transcript upload, manual entry, or both. Extraction proposes rows. The student confirms them before they become the canonical record. Self-reported, transcript-parsed and student-confirmed, and staff-verified are different facts. Confirming an unofficial transcript does not make it official. Official delivery, including a future Parchment receiving path, is a separate gated workflow: identity is correlated, mismatches are quarantined, and a sender address alone is never treated as proof.

From a confirmed record the deterministic engines compute prerequisite standing, GPA under the program’s own definition, and multicriteria points. Points shown to a student are advisory and provisional until staff verify the evidence. Unknown evidence does not earn points and does not count as met. A combined course is not silently accepted as two requirements. Where a rule is not confirmed, the result is needs-review, with the reason in words.

The same record drives a roadmap toward a chosen cycle, a document vault with the college’s filename rules previewed before export, deadlines, and a program assistant that answers from that student’s authorized context and the published policy version. The assistant cites the college’s wording or it says the college has not published the answer. It does not estimate the odds of admission.

### Counseling intelligence

Counselors work from a caseload they are allowed to see.

For each consented student, Continua assembles the record, the target programs, what the engine found, and what is still unresolved. An advising agent prepares a brief: what changed, what is missing, what a reasonable next plan would be. The counselor writes the note. The brief is not an admissions rank and not a decision.

Planning support covers course options and equivalency questions the counselor wants admissions to judge. Equivalency is a proposal with evidence and a scope. Course identification numbers are evidence. They are not approval. Workload signals can flag students who are close to a deadline or blocked on a requirement. They do not sort students for selection.

### Agentic admissions operations

The admissions product is the path from a submitted file to a human decision, with the repetitive reading already done.

An application is a checklist tied to a cycle and a policy version: forms, documents, attestations, information-session attendance where the program requires it. Submission writes an immutable snapshot and a receipt. Later uploads, equivalencies, and corrections are linked history. They do not rewrite what was submitted.

Before a reviewer opens the file, agents classify documents, compare them with the confirmed academic record, check completeness, and run the same eligibility and points engines the student saw. Staff then verify points. The engine’s arithmetic and the staff signature are different events. Coursework from another college becomes an equivalency case: the agent gathers catalog evidence and drafts a decision bounded to a program, a catalog span, and a rule version. A person approves it. Approved decisions can apply to later matching cases inside that scope. Conflicts go back to review.

The queue is exception-first. Files that are complete against the published rules wait. Files with a missing document, a failed rule, an unknown modality, or an unresolved course come forward with the rule text and the record. Staff admit, deny, waitlist, or ask for more. Nothing in the product admits a student because a model said so. Lottery, tie-break, and post-offer clinical clearance are real workflows in the inventory. They run only under an approved policy, and clinical documents stay out of the pilot until data governance allows them.

Exports follow the institution’s naming and packaging rules. Names are generated from a template, previewed, and tested. An unknown name blocks with a reason. It is not guessed. Original uploads stay immutable.

### Institutional communications

Program knowledge and the person’s file should travel with the message.

Each program can have its own assistant for public and signed-in questions, and its own inbox for student and staff threads. In-app messages are the canonical record. Dedicated program email addresses are an intended pilot capability once a domain, DNS, and a provider are approved. Until then, external mail is not pretended to be live.

Students send when they explicitly submit. Agent-written replies wait for an authorized staff send, unless the institution has configured a narrow class of low-risk notices. Those automatic categories are not approved yet. SMS is deferred until consent, registration, and an owner decision exist. Message bodies do not carry transcript contents into an email notification. A link back into the authenticated thread is enough.

Information sessions are part of the same system, because some programs make attendance an admission rule. Guests can register and later claim the registration. Check-in and roster corrections are auditable. Attendance counts toward readiness only when the program’s rule says it does, and only when the attendance event is verified.

### Institutional analytics

Directors should be able to see demand, readiness, capacity, decisions, and outcomes without mistaking one of those for another.

The metric catalog covers identity and published program facts, applicant demand, seats and regulatory capacity, the admissions funnel, score and GPA distributions, information-session engagement, completion and licensure, cost, processing time, and how much of the catalog is actually covered. Every number is defined: numerator, denominator, grain, period, and source. Applications and unique people are counted separately. Regulatory approved enrollment is not a cohort’s seat count. A Board of Registered Nursing pass rate is not an acceptance rate. Integrated Postsecondary Education Data System and College Scorecard figures stay at their own scope. They are not used as a substitute for a program’s applicant pool.

Four origins stay visually distinct:

| Origin | What it is allowed to mean |
|---|---|
| Public official | A regulator, system office, or college page, at the grain that source published |
| Institution-provided | A file or export the college authorized, reviewed before it is treated as history |
| Continua-live | Events this platform recorded, labeled as Continua’s population, not as the college’s entire pool |
| Synthetic | Demonstration data, marked as simulated |

If a value was not published and was not imported, the interface says so. Suppression rules apply to small cells. Continua-live funnel counts are not described as total college applications unless coverage really is the whole population. Process metrics, including the time-study, are operational measurements. They are not official admissions outcomes, and they are not quoted as savings until the study exists.

---

## Agentic architecture

Continua is not an admissions portal with a chat box on the side. The assistants are capabilities inside the workflows above. They share one runtime.

That runtime is a single backend, one typed tool registry, versioned prompts, tenant and purpose checks on every call, durable workflows, and a queue for anything a person must approve. Agents are identities with a job, not separate services. The registry in `docs/AGENT_REGISTRY.md` defines them. Representative capabilities:

| Capability | What it prepares | What it does not do |
|---|---|---|
| Program guide | Answers from a published policy version, cited | Invent a rule the college has not published |
| Transcript reader | Staged course rows from an uploaded document | Write the canonical record before the student confirms |
| Academic planner | A course plan toward a cycle, checked by the engine | Treat a planned course as completed |
| Readiness and points assistants | An explanation of engine results and missing evidence | Calculate GPA or points in prose |
| Application and document assistants | A completeness picture and discrepancy flags | Submit an application the student did not submit |
| Counselor copilot and caseload triage | A brief and a queue of students who asked for help | Rank anyone for admission |
| Application review | A file brief and proposed findings | Admit, deny, or alter the snapshot |
| Equivalency researcher | A scoped draft decision with catalog evidence | Approve the equivalency |
| Program inbox and attendance assistants | A reply draft, a roster, a claim to verify | Send staff-facing mail, or mark attendance, on their own |
| Policy discovery and watcher | A sourced draft and a diff against the prior version | Certify or publish |
| Catalog and statistics researcher | Coverage gaps, definition mismatches, import mappings | Invent a count or release a metric |
| Institution reporting | Aggregates under the tenant’s authorization | Export raw student records without a purpose |
| Platform cost, support, onboarding, access review | An explanation of the ledger, a ticket draft, a setup checklist | Become the ledger, or grant access |
| Competitor and opportunity research | Internal memos from public sources | Touch student data, or send outreach |

The catalog and statistics researcher is specified in the build sequence as capability A31 and is not yet rowed into the agent registry file. Competitor and opportunity research are founder-only, on public information, with no automated outreach.

Specialized agents share tools: policy, records, documents, the deterministic engines, proposals, mail, sessions, exports, audit, and the usage ledger. A tool checks the actor, the tenant, the record, and the purpose on the server. The model is not the authorization layer. Uploaded files, web pages, and prior messages are untrusted data. They are not instructions.

Deterministic engines own eligibility, GPA, multicriteria points, filename generation, and selection math. Agents explain those results, research what the engines cannot know, and draft what a person might do. Numbers come from tools. If the evidence is missing, the answer is missing. If the model is unavailable, the staff workflow still functions.

Every agent has a scope, a tool list, a version, an evaluation, and a spending cap. Every chargeable provider operation — model calls, document extraction, email, web retrieval, embeddings, retries, and errors — is reserved and recorded at a shared boundary before it runs. Attribution includes the agent, the institution, the workflow, and, when the work is about a person, the student. Shared jobs and business research are not assigned a fake student. Cost is computed by the ledger from measured quantities and a versioned rate card. The model does not invent the bill. Unknown cost is pending, not zero. No Continua feature may call a paid provider until that ledger exists in the environment.

Consequential writes are proposals. Approval rechecks permission and version, then applies once. A stale proposal is reviewed again. Ordinary student actions, such as submit and confirm, are the student’s own actions, not an agent’s inference from a chat.

---

## What this product is for, commercially

Continua’s differentiation is a product strategy, not a claim to have won a category. Incumbents are real. NursingCAS and its review tools move applications across participating schools. CRMs such as Slate run broad enrollment operations. Degree audits and transfer tools evaluate progress and articulation for a different job. Local college portals, PDFs, and spreadsheets are the system of record for many ADN offices today. Continua is not a student-information system, not the statewide application to the college, not a generic CRM, and not a replacement for a centralized application service.

The strategy is to be the selective-admissions layer those systems do not provide:

- Intelligence is specific to one institution’s published rules, not a generic nursing FAQ.
- The student journey and the staff journey share one policy version and one academic record.
- Evaluations cite a source, a version, and an evidence class, and they separate advisory results from staff-verified ones.
- Restrictions and rubrics are configuration, so a second college is a new policy, not a fork.
- Agents sit inside operational steps, with a named job, a budget, and a human gate on anything that admits, certifies, or sends.
- The institution sees program demand, file flow, and platform cost in the same product, with provenance on every figure.
- The interface is an enterprise surface a director can put in front of a colleague. That is a sales requirement, not a coat of paint.
- Provider spend is attributable, so the college and Continua can see what a workflow costs.

Where a competitor already does a slice well, Continua should integrate or stay out. Official transcripts, statewide articulation licensing, and the SIS are examples. Bulk scraping of ASSIST is prohibited. Manual course identification and staff equivalency decisions cover the pilot.

---

## Trust, security, and governance

These are design commitments for the system we are building. They are not certifications. Continua does not claim FERPA compliance, HIPAA, SOC 2, or a completed security program because a document describes the intended controls. Institutional counsel, a data agreement, and a production review decide what a real deployment may do. A privacy notice and a consent checkbox are not that agreement.

Intended controls:

- **Privacy and consent.** Separate privacy notice and consent. Optional steps can be skipped. Consent that authorizes a disclosure cannot. Grants name the records, the recipient, the purpose, and the expiry, and they can be revoked.
- **Isolation.** Access is denied by default and enforced on the server: tenant, role, record, and purpose. A counselor, an admissions reader, a director, and a platform administrator are not the same scope. Support access to real records is exceptional, time-limited, and audited.
- **Human oversight.** Staff approve equivalencies, policy publication, certification, admissions decisions, and agent-authored outbound messages. Agents prepare.
- **Source honesty.** Original college wording is immutable. Normalized rules, summaries, and model drafts are stored apart. Every policy claim carries source, locator, retrieval date, and review status. Public pages read published versions only. Drafts do not leak.
- **Certification.** “Verified by [program]” requires an authorized institutional approver and a version. Source-reviewed and awaiting confirmation are the labels until then. A synthetic demo says it is simulated.
- **Versioning.** Submitted applications keep the policy version they were filed against. A later rule change does not silently rescore a submitted file.
- **Audit.** Consequential actions append history: who, what changed, and which proposal or version was applied.
- **Providers.** Student records go only to vendors approved for that data. Document-extraction plans that train on customer content are not acceptable for education records. Viewers are separate from extractors, so opening a file does not require a paid parse.
- **Evaluation.** Each agent capability is tested for grounded citations, unknown answers, denied tools, prompt injection, tenant boundaries, stale approvals, and budget stops. Quality is per workflow. The number of agents is not a metric.
- **Uncertainty.** Unknown is not a pass, not a zero, and not a guess. The product returns needs-review or an explicit unknown, with the reason.

Development and demonstration use synthetic students. Real records wait on a written institutional scope, a lawful basis, vendor terms, and the operational controls in the pilot roadmap. Demo reset cannot run against production.

---

## Design and experience

The interface is part of the sale. A director judging whether to pilot the product will believe the workflow only if the software looks like something the college could adopt.

Continua uses **Axon**, a design system from Ingot UI. Commercial use of Ingot is licensed. Product surfaces are built from Axon components, tokens, type, icons, and charts. We do not draw a second component library for pieces Axon already has, and we do not restyle the system into an unrelated palette. Marketing chrome around those components stays on Axon type and color.

The public site should show the product as realistic, interactive workflow demonstrations: a question in, a sourced answer out, an exception a person can hold, a cycle a director can switch. Demonstration numbers are labeled illustrative. The application itself is the same visual language for students and for staff: dense where staff review files, clear where a student is on a phone, with loading, empty, error, permission, and retry states that match what the system actually did. Prototypes are marked as prototypes.

Accessibility target is WCAG 2.2 AA as a design and test bar. Ingot does not certify conformance, and neither does a component import. Keyboard use, visible focus, text with status icons, contrast, and reduced motion are part of the work.

An earlier design proposal, `docs/DESIGN_SYSTEM.md`, recommends a different direction, Operational Glass, and is explicitly not approved. Axon is the system this product is being designed against. That document has not yet been revised to match, and no Axon components are in this repository.

---

## Technical foundations

**Convex** is the selected backend: data, file storage, functions, scheduled work, agent and workflow runtime, and HTTP endpoints for webhooks. One application, one tenant model, shared domain operations. There is no second database and no microservice per agent.

**Axon by Ingot UI** is the selected design system, as above. Ingot’s tools are for building the interface. They are not a production dependency of the running product.

Everything else is classified the way the research register and the provider matrix left it. A recommendation is not an install.

| Layer | Standing | Current position |
|---|---|---|
| Application framework and hosting | Under evaluation | Next.js App Router on Vercel is the recommendation. Not locked by an implementation in this repository. |
| Auth | Under evaluation | Clerk for speed. Better Auth where we want more control. WorkOS if pilot SSO requires it. |
| Email | Under evaluation | Resend is the recommended single vendor for transactional mail and program inboxes. AgentMail is the alternative if inbox behavior fails a head-to-head. In-app threads are canonical either way. |
| Documents | Under evaluation, purchase not approved | Reducto for extraction with citations. Growth-tier terms, or better, before any student-like document. A PDF viewer is a separate, local capability. |
| Public web and official datasets | Under evaluation | Official downloads first for regulatory and system data. Native fetch for simple public pages. Context.dev is the recommended paid crawler. Firecrawl is the fallback if specific pages fail. |
| Models | Under evaluation | Convex agent runtime, the AI SDK, and Anthropic. Model choice follows evaluation, not a default to the largest model. |
| Observability | Under evaluation | Sentry, with student content stripped. Product analytics that would collect personal behavior are deferred. |
| QA | Planned with the foundation | Vitest, Playwright, and axe. Recorded agent fixtures in CI. Live model evals are opt-in and cost-capped. |
| SMS, SIS, official transcripts, ASSIST licensing | Deferred or gated | Kept in the inventory. Not January blockers, and not implied by a button that does nothing. |

Engineering principles for the build:

- Prefer the smallest architecture that can carry the full product. Shared modules, not a parallel stack per feature.
- Build in dependency order. A later workflow may not invent its own eligibility check, its own auth, or its own bill.
- One engine for academic rules. One matcher. One authorization policy per action. One tool registry. One status vocabulary.
- Validate at the boundary. Keep types strict. Keep institution rules in data.
- Test the LBCC-shaped configuration and a deliberately different synthetic college. A policy that only works because it was written into a prompt is a defect.
- Meter before the first paid call. Attribute cost to the agent, the institution, the workflow, and the student when there is one.
- Keep the product institution-agnostic. LBCC is reference data. It is not a branch of the code.
- Do not add a dependency because it appeared in a research table.

---

## Development strategy

Continua is being built from scratch, in an order set by dependencies rather than by a flat feature list. Dani Stones provisionally approved that sequence on December 10, 2026. The approval guides planning. It does not approve visual comps, and it does not authorize application code. Design-system and marketing gates still come first. The full playbook is `docs/BUILD_SEQUENCE.md`. An earlier revision, `docs/CONTINUA_BUILD_SEQUENCE_V2.md`, is retained and superseded. The day-by-day calendar in `docs/PILOT_ROADMAP.md` is the prior schedule, not the governing sequence.

```mermaid
flowchart TD
  M01[M01 Design system and marketing]
  M02[M02 Convex, metering, founder shell]
  M03[M03 Institutional knowledge, thin]
  M04[M04 Deterministic engines]
  M05[M05 Public program pages]
  M06[M06 Identity and consent]
  M07[M07 Student records]
  M08[M08 Profile and advising]
  M09[M09 Messages and attendance]
  M10[M10 Application and staff decision]
  M11[M11 Analytics and founder operations]
  M12[M12 QA and rehearsal]

  M01 --> M02
  M02 --> M03
  M02 --> M06
  M03 --> M04
  M03 --> M05
  M04 --> M07
  M06 --> M07
  M07 --> M08
  M07 --> M09
  M06 --> M09
  M04 --> M10
  M07 --> M10
  M02 --> M11
  M10 --> M11
  M10 --> M12
```

| Milestone | What it makes true |
|---|---|
| M01 | One design system and an institution-first marketing site with honest claims |
| M02 | Convex foundation, usage ledger, audit, proposal queue, and a private founder shell |
| M03 | A whole-college catalog index, deep nursing, metric definitions, and only those public statistics that exist |
| M04 | Versioned policy, GPA, points, restrictions, and filename rules, proven on two different colleges |
| M05 | Public college, program, and pathway pages, including a grounded guide for signed-out visitors |
| M06 | Sign-in, staff invitations, and consent that can be granted and revoked |
| M07 | Onboarding, unofficial transcripts, student confirmation, and a document vault |
| M08 | A student profile that changes with the target cycle, and a counselor workspace on consented records |
| M09 | In-app threads, staff-approved replies, and information-session attendance |
| M10 | Submit, immutable snapshot, exception review, equivalency, verified points, and a human decision |
| M11 | Cycle analytics that reconcile live events with imported statistics, plus founder cost and support |
| M12 | End-to-end rehearsal across roles, with unfinished work listed rather than hidden |

The demonstration target is **January 6, 2027**. The intended demonstration is a polished synthetic walkthrough of LBCC ADN across student, counselor, admissions, college administration, and founder surfaces: catalog index, deep nursing, confirmed records, an exception queue, and a visible cost ledger. It is not a production deployment, not a real-student pilot, and not “every California program fully modeled.” Depth beyond that spine depends on capacity. The feature inventory stays; items that do not make the demonstration are labeled, not deleted and not faked.

A real-data pilot is a separate gate: institutional sponsor, written scope, agreements, vendor terms, and the security checklist in the pilot roadmap. January 6 does not waive it.

---

## Project status

Inspected against this repository on December 10, 2026.

| State | What is actually true |
|---|---|
| **In this repository** | This `README.md` only. No application, no design-system package, no tests, and no install or dev-server scripts. There is nothing to clone and run here yet. |
| **Public site** | [continua.sh](https://continua.sh/) is a deployed Next.js site titled Continua HQ. It currently presents a browsable catalog of California nursing admissions requirements. That deployment is not the source tree of this repository, and it does not provide the student, counselor, or admissions workspaces described above. Its public headline, “the data layer for higher education,” is narrower than the product in this document. |
| **Decided** | Institution-first product. Convex as the backend. Ingot UI licensed for commercial use, with Axon as the interface system to build from. Canonical domain `https://continua.sh/`. Broad pilot rather than a three-agent slice. January 6, 2027 synthetic demonstration. 60–80% as a measurement target. Build sequence provisionally approved for planning. |
| **Specified, not built** | The pillars, agents, engines, consent model, and milestones in the project documents. All of that is planned product, not shipped functionality. |
| **Still research or unapproved** | Auth vendor, email vendor, document-extraction contract, paid web crawler, model choices, the monthly variable-spend cap, SMS, official transcript receipt, ASSIST licensing, and any production security or compliance claim. |
| **Explicitly not claimed** | LBCC as a customer. Measured time savings. Institution-certified LBCC policy. Live agent review of real applications. |

Local development instructions will be added when this repository contains an application and a verified way to run it.

---

## Documentation

The documents below are the planning authority used to write this introduction. Paths are where they belong in the project. **They are not in this git repository yet.** When they are added, this index is the map. Deeper implementation detail belongs in them, not in a second copy here.

| Document | What it decides or records |
|---|---|
| `AGENTS.md` | How engineers and coding agents work: phase gates, data rules, agent runtime, design bar, security, and verification. |
| `docs/SPEC.md` | Product and functional specification: roles, journeys, candidate domain model, and discovery gates. Later owner decisions supersede conflicting passages. |
| `docs/FEATURES.md` | Feature inventory with ids, roles, agents, tools, and January scope labels. The index and founder decisions govern priority. Older cut-lines do not. |
| `docs/AGENT_REGISTRY.md` | Named agent capabilities, shared tools, the metering contract, and proposed per-run caps. |
| `docs/TECH_STACK.md` | Technology research register: what is selected, what is only recommended, and what was rejected or deferred. |
| `docs/DESIGN_SYSTEM.md` | Earlier enterprise design proposal. Not approved, and not the Axon decision. |
| `docs/PROGRAM_RESTRICTIONS.md` | How institution-specific rules are configured, and the initial LBCC source observations. |
| `docs/PILOT_ROADMAP.md` | Prior dated plan through January 6, measurement protocol, demo narrative, and the real-data checklist. |
| `docs/BUILD_SEQUENCE.md` | Provisionally approved, dependency-driven implementation sequence. |
| `docs/CONTINUA_BUILD_SEQUENCE_V2.md` | Previous sequence, kept for history, including the metric catalog. Superseded by `BUILD_SEQUENCE.md`. |
| `docs/PROVIDER_MATRIX.md` | Email, web, document, and UI provider comparison. Recommendations, not purchase orders, except the Ingot license already bought. |
| `docs/LANDING_DIRECTION.md` | Proposed marketing-page direction on Axon. Awaiting approval before that page is built. |
| `docs/COMPETITORS.md` | Internal competitor register. Public sources. Not a market-share claim. |
| `docs/BUSINESS_OPPORTUNITIES.md` | Internal commercial research: buyers, motions, and pricing hypotheses. Not a price list. |
| `docs/FOUNDER_DECISIONS.md` | Owner decisions. Where a planning document disagrees with this file, this file wins. |
| `docs/FEATURE_AUDIT.md` | Audit that aligned the feature register to those decisions. |

`docs/FOUNDER_DECISIONS.md` is the conflict rule for product scope. `AGENTS.md` is the conflict rule for how to change the system. Neither is a substitute for reading the code once code exists.
