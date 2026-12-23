# Program data and LBCC review

Continua should help a student answer two questions. Which of my courses count toward this application? How does the program choose among qualified applicants? Keep those answers separate. An academic prerequisite, an optional course worth points and a graduation requirement have different consequences.

## Run the internal review

Use Node 24, Python 3.10+ and Poppler's pdftotext from the project directory after installing dependencies. No Clerk, hosted Convex or Firecrawl credential is needed for the default workflow.

```sh
npm run lbcc:collect
npm run lbcc:review
python3 -B program-review/test_collect.py
npm test
```

The first command reads ten approved public sources. The second prints the paths to an offline Generic ADN review and database map and exercises the development schema with convex-test. The data directory defaults to ~/.continua/lbcc-review. Set LBCC_REVIEW_DIR to another private location outside the checkout to isolate a run. Keep raw files, local reports and review packets out of version control and public bundles.

1. **Capture.** The [collector](../program-review/collect.py) stores the original file, normalized text, extraction date, SHA-256 digests and candidate links. Each capture has an immutable manifest. The latest manifest includes failed downloads. Check the program landing page, admissions instructions, portal, event page, scoring worksheet, state regulator and linked PDFs. Use web search to discover gaps. Check the issuer, pathway, credential and effective date before allowlisting a URL.
2. **Extract.** [LBCC's adapter](../program-review/draft.ts) reads bounded sections for academic codes, grade, recency, dates, rooms, GPA, outcomes and other values. The [worksheet parser](../program-review/rubric.ts) reads numeric bands. It also uses manually mapped labels, caps, proof instructions and advising notes. This is a curated first adapter. It cannot infer a new school's policies from arbitrary prose. Recheck each interpretation against the original layout. Historical applications and contextual guidance cannot establish a current rule.
3. **Check source changes.** Compute digest and URL matches before extraction. Missing, duplicate or changed pages suppress affected entries. A new run with changes produces needs-review.json with affected records when the baseline is available. Compare the old and new normalized files with the original page or PDF. Revise the adapter, update tests and change the pinned digest only after examining the differences. A matching digest means unchanged evidence, not approval. OCR or a changed template requires new review.
4. **Check the student page.** Open Continua-LBCC.html for Generic ADN. Use `npm run lbcc:review -- --check` to validate all captured pathways without rendering them. Compare each proposed course with a differently titled transfer class. Verify the timing, lab and grade, supporting evidence and scoring boundaries. The application tab separates past events, public registration and application dates. Course comparisons and point inputs stay in memory.
5. **Founder review.** In Review data, inspect each entry and original source. Confirm, hold or request correction with a note. Resolve conflicts with dated evidence in a new draft. A content or source change creates a new pathway digest. Prior approvals cannot be replayed against it. Keep all notes free of personal data. Export a separate JSON packet for each pathway before changing browsers or devices. Browser storage is local and may be unavailable in embedded viewers.
6. **Replay privately.** Run `npm run lbcc:review -- --decisions /path/to/export.json`. This checks the exact revision and replays the history under a synthetic operator in an ephemeral local Convex database. Replayed HTML gets a separate filename. Keep it private. A packet is untrusted input and cannot grant staff authority or publish anything.
7. **School confirmation and release are later builds.** Add server-side founder authorization, protected packet access and program membership checks before inviting anyone. Route questions back for correction. Require school approval of the same complete revision and a separate explicit publication action. Never infer acknowledgment from email delivery. Future evaluation and application snapshots pin one approved release. A correction yields a superseding release. Preserve old decisions.

## Database contract

The [proposed Convex catalog](../program-review/programCatalog.ts) is loaded only by [the local review schema](../program-review/tables.ts). There are no deployed catalog mutations, network imports or public queries. The preview renders the same typed candidate values that the test importer validates. The program data model reuses institutions, programs and programMemberships. Existing school interests use long-beach-city-college. A saved interest grants no access to transcripts or student records.

| Table | Purpose |
| --- | --- |
| programPathways | Entry route and credential under a program. Keep a certificate separate from a degree. |
| admissionCycles | Entry cohort per pathway and IANA time zone. No invented intake for a missing application date. |
| programSources | Canonical program URL, title, medium and permitted use. |
| sourceVersions | Capture time and hashes for original and normalized text. Identical content reuses the capture. |
| programRevisions | Immutable snapshot identity per pathway and optional cycle, prior revision and coverage gaps. |
| programEntries | Typed, individually reviewable course, condition, selection plan, factor, window, event, cost, outcome or reference. Each points to exact source versions and sections. |
| courseArticulations | Evidence-backed public mapping scoped by requirement, sending college and catalog year. No mappings seeded. A personal exception stays private. |
| entryReviews | Append-only decision history by reviewer, scope and time. School decisions are reserved for a future authenticated workflow. |
| programReleases | Future immutable cycle-specific release pointing to reviewed data. Empty in this pilot. |

### Generic ADN reference and interview

Open Continua-Database.html or choose Review data → Database map. The directory reads actual validators and app-defined indexes. The build checks table and field explanations in [dictionary.mjs](../program-review/dictionary.mjs). Explore programEntries, select a value format and open the LBCC example. The citations resolve through evidence[].versionId to sourceVersions and then through sourceId to programSources. Resource links use the same reviewed captures. A source change withholds the affected link.

Application conditions use an optional applicability classification. Only explicit requirements and the course group affect the checklist count. Conditional uploads, reminders and later obligations stay separate. The add/remove flag and checklist keys are stored locally per draft digest. A revised policy starts fresh. The browser never submits an application or writes to hosted Convex.

### Record comparison

The regular explorer uses fictional files. To inspect a separate private record, run `npm run lbcc:review -- --records /private/folder/*.pdf` with Poppler and the reviewed program snapshots available. The process reads the PDFs locally and writes Continua-LBCC-Comparison.html under the external review directory. Keep that HTML private. It embeds the extracted academic fields. It does not embed names, student numbers, filenames or PDF bytes. Source switches and view modes only change what is displayed. Never share this file as a fictional demo or add it to a release. The review packet and record input modes are mutually exclusive.

- **Input.** The [local readers](../program-review/readRecords.mjs) recognize text layouts for LBCC, LACCD, UCLA undergraduate totals, a district enrollment schedule and ATI TEAS 7. They handle up to five files, each up to 12 pages and 5 MiB. The pilot extracts selected codes and totals. A known layout can omit unfamiliar rows. Scans, duplicate versions and unsupported layouts require review. No automated check can detect a missing institution that leaves no trace in any record.
- **Coverage.** Reconcile declared institutions with district campuses and transfer origins. Count graded totals at their original institutions. Receiving-school transfer units can reveal an omitted school but cannot establish grades. The preview converts quarter grade points and units by the same factor of two thirds. The partial cumulative GPA uses posted totals. Confirm repeat exclusions and completeness before applying minimums.
- **Scoring.** [Evaluation](../program-review/record.ts) shares the manual worksheet bands but never its inputs. The [application minimum](https://www.lbcc.edu/pod/adn-application-info) covers grades from all colleges. The [selection worksheet](https://www.lbcc.edu/pod/multicriteria-worksheet) refers to relevant coursework. The Generic ADN preview estimates the ranking GPA using graded prerequisite matches and mapped supplemental courses. Weight by semester-equivalent units. Exclude unrelated coursework, including accounting, language, literature and advanced statistics. Show counted attempts and keep the estimate provisional until LBCC confirms the inclusion, repeat and conversion rules. Hold ambiguous repeats, honor explicit GPA scopes and compute science GPA separately. Non-health awards alone contribute zero of five points. Missing, unknown or ambiguous credential evidence stays pending. Do not substitute a planned grade, a rejected transfer, a duplicate or an ambiguous band. LBCC still needs to confirm all three sciences, including lab evidence.
- **Awards and exams.** The LBCC reader uses conferred degrees and dated certificates in award sections. Treat enrollment and anticipated awards separately. Display unrecognized awards for checking and never automatically infer health care status from a major. The local UCLA and district adapters recognize narrow, explicitly dated award layouts. Unsupported blocks need manual review. One qualifying credential can score. Count each mapped supplemental course once with a cap. The earliest reported passing exam before the deadline excludes practice scores.
- **Equivalencies.** Use [catalog decisions](../program-review/articulation.ts) scoped to the exact program revision, requirement, source institution, code and catalog year. Read evidence through the corresponding version and program. Confirm summer catalog years explicitly. Missing, expired, overlapping conflicting, uncited and multi-course decisions stay unresolved. Approved transfer matches must still pass the independent course checks. Never promote an individual exception to a general agreement. The local catalog has no institutional approvals seeded. The Approved transfer example is a separate fiction. The [LBCC numbering guide](https://www.lbcc.edu/post/common-course-numbering) covers the home course renumberings.
- **Questions.** Unresolved courses, supplemental evidence and the ranking course list produce reviewable drafts. No delivery or access to a student account is enabled. A future school question bank should preserve policy version, author, recipient and consent, and route confirmed responses through review before reuse.
- **Reuse.** [RecordComparison](../program-review/RecordComparison.tsx) receives the result without the preview controls. The next integration needs student-confirmed records, a declared institution list, field-to-page references, official status, a correction history and authorized staff access. Compare any extraction provider to these local examples using fictional data. Test scans, shifted columns, incomplete pages, duplicate district coverage, repeats and ungraded attempts. Keep private attempts, individual exceptions and evaluation history separate from the catalog and generic equivalencies.


After schema and page approval, build the founder and staff questionnaire from the Staff interview outline. Prefill available information, ask about unresolved issues first, capture evidence for each change and create a new reviewable revision. Do not convert meeting notes directly into a release. The current outline neither collects responses nor contacts the school.

### Course articulation pilot

Build the public-data preview with `LBCC_REVIEW_DIR=/private/preview node program-review/plan.mjs /input/ccc-cid-courses.csv /input/ccc-cid-counts-by-college.csv`. Use an existing directory outside the repo. The [audit](../program-review/cid.py) verifies the raw subject counts by college before grouping, removes cross-list duplicates from display and retains all members of each approval. Test with `python3 -B program-review/test_cid.py`. For the integrated explorer, put both CSVs beside the reviewed snapshots or set `CONTINUA_CID_DIR` to their directory and run `npm run lbcc:review`. The school view shows six nursing-related descriptors plus microbiology. The standalone course checker can compare courses across the full audited extract when a college is selected as the destination. A missing pair of files disables catalog coverage. Partial or inconsistent imports stop the build. The catalog stays in the offline previews. No new Convex data or deployment is involved.

The [shared resolver](../program-review/transfer.ts) checks exact campus, course code, grouped approval and effective term. It preserves leading zeros and requires matching descriptors on both sides. The Generic ADN notes explicitly exclude combined A&P from the two separate sciences. Only ELAC MICRO 020 has a program-level planning match to BIOLOGY 2. Identically numbered courses at other campuses require independent evidence. Personal confirmations stay within their own preview. Documented denials and conflicts override proposed catalog matches. A shared descriptor does not attest to lab attendance or automatically earn a supplemental bonus.

- Start with matching [C-ID designations](https://asccc.org/sites/default/files/2022-11/C-ID%3ATMC%3AADT%20Handbook%20Fall%202022%20V3.pdf) for both colleges, including the correct term and all components. See the reciprocity guidance on page 48. Verify current approvals, dated aliases and the exact campus before automating. Do not infer a sequence from an S suffix or equate a combined course with both sciences. A missing row is unknown.
- Add a catalog of versioned approval groups keyed by institution and descriptor after source review. Retain effective intervals, ordered course members, source IDs and review state. The extract does not establish withdrawal dates or reliable member-to-term alignment. Hold ambiguous groups. Resolve uncovered courses through reviewed direct decisions in `courseArticulations`. Keep program GPA scope, point caps and lab checks separate. Do not materialize every pair of colleges.
- Run a shadow comparison on school-reviewed examples first. Include course aliases, ambiguous terms, changed rules, negative decisions, partial sequences, repeats, missing records and verified vs unknown lab format. Track incorrect approvals, missed matches, review volume and minutes saved. Block conflicting decisions from reuse. Preserve the previous evaluation and rerun only affected students on change.

For private local previews, `npm run lbcc:review -- --case-notes /private/notes.json --records /private/records/*.pdf` accepts a private sidecar. It contains a pathway revision digest, a sorted `sources` array of SHA-256 file hashes, and the whitelisted [case fields](../program-review/caseNotes.ts). Use the exact requirement key, transcript campus, code, term and units. Supplemental matches also require the worksheet band label. Reconfirm the inputs when the source set or revision changes. No raw notes, source hashes, signatures or student answers belong in the school catalog. Never commit case files or upload the private preview to the public site.

### Requirements and selection

- A course requirement can accept all, any or work in a defined GE area. Separate listed courses, examples, recommendations and approved alternatives. Never infer equivalence from an exact course number at a different institution. Record term, institution, units, lab, completion timing, recency, grades and evidence in the future student evaluator.
- GPA and exam minimums are conditions. Scoring is separate. Support a points rubric, a pure lottery, ordered hybrid steps and GPA pools without reusing a different pathway's factors. Preserve seat shares, thresholds, draw rules and tie-breaking information only when sourced. The shell presents selection criteria. It never conducts a drawing.
- A scoring factor includes proof, maximum, optional status and a range, single-choice or capped additive calculation. Use unique selected items. Exclude gaps and overlaps without guessing a rounding rule. Display an advisory subtotal only. A point score cannot predict a seat.
- Use labels and conditions from the adapter in the shared page. Reuse the Ingot controls, Loopo table layout, Axon palette and disclosure patterns. Additional schools should supply data adapters and fixtures without duplicating the shell.

### Evidence still needed

The [Generic ADN instructions](https://www.lbcc.edu/pod/adn-application-info) and [portal](https://app.lbcc.edu/Adn/) distinguish unofficial uploads and outside official records. Confirm destination and timing. Check the [worksheet](https://www.lbcc.edu/pod/multicriteria-worksheet) for missing overall GPA bands, science cutoffs and volunteer-hour endpoints. The [bridge](https://www.lbcc.edu/pod/lvn-rn-application-info) needs current dates, recency exceptions and selection boundary clarification. Confirm the closing hour, cost scope, partner rules, exam attempts, filename restrictions and equivalencies before official guidance. Cross-check the [session schedule](https://www.lbcc.edu/pod/mandatory-information-sessions) and [BRN result period](https://www.rn.ca.gov/education/passrates.shtml) each cycle.

### Optional collection tools

A separate, opt-in [Firecrawl](https://docs.firecrawl.dev/features/scrape) comparison can help with JavaScript or [scanned PDFs](https://docs.firecrawl.dev/features/parse). Use a server-only FIRECRAWL_API_KEY and explicitly choose a permitted public document with `python3 program-review/collect.py --firecrawl equivalence`. This paid path is mock-tested and stores a separate artifact. It cannot update the pinned baseline. Never send student records to the collector.

## Public guide

The public page and the offline reviewer share ProgramPage. Only the offline reviewer receives local audit data, examples or private files. The public guide reads the route, asks Convex for the matching published pathway, then loads its pinned catalog. Missing data shows a retry state. No static guide is substituted.

| Table | Purpose |
| --- | --- |
| programGuides | One current planning guide per slug. The public projection includes the college, cohort, typed program entries, evidence, sources, course mappings, guidance, notes, publication time and reference to a catalog version. |
| guideCatalogs | One college per content version. Each C-ID group preserves alternatives, sequence members, titles aligned with each code, dates and review flags. |

The guide lists eight supplemental subjects from the [LBCC worksheet](https://www.lbcc.edu/pod/multicriteria-worksheet). Articulation and Check a course share the guide’s subject descriptions and campus listings. Examples include [introductory nursing at LBCC](https://www.lbcc.edu/pod/adn-application-info) and [AH 60 in the LBCC catalog](https://lbcc-public.courseleaf.com/course-descriptions/ah/ah.pdf). A listing alone cannot establish shared C-ID coverage or automatic credit. Review external course certificates with the program.

The review-only tables remain private. A published planning guide is distinct from a school decision or certification. No browser mutation can publish the guide.

1. Capture and review the sources using the existing offline workflow. Run `npm run lbcc:publish-data` to create the sanitized info and catalog exports. Maintain the reviewed pathway guidance in `program-review/published/guidance.json`. Never include student-specific notes, raw PDFs, contact history or private interviews.
2. Run `node scripts/import-guide.mjs` with matching development-only `CONVEX_DEPLOYMENT` and `CONVEX_DEPLOY_KEY` in the operator environment. The importer stages the shared catalog by content hash. Publication checks completeness, course titles and evidence, then switches the guide in one mutation. Unpublished versions are inaccessible through the public query.
3. Check the development guide, articulation pairs, notes and comparison against synthetic records. For a future production release, deploy the backend and import the approved snapshot before switching the frontend. Existing static clients can continue to run during this step.

Comparison uses the authenticated portal in a separate route. The public Convex queries take no student inputs. The portal loads only its own confirmed reading data, uses the same estimate function as onboarding and can reopen Documents. Missing or unconfirmed files stay in that workflow. A per-session course confirmation changes the planning estimate only.
