# LBCC Generic ADN scoring settings

Reviewed December 25, 2026 · Planning rubric · 100 points across 11 criteria

The [LBCC multi-criteria worksheet](https://lbcc.edu/pod/multicriteria-worksheet) defines the point bands. [TEAS information](https://lbcc.edu/pod/teas-information) explains exam age and retakes. Check the [application instructions](https://www.lbcc.edu/pod/adn-application-info) for cycle dates and eligibility. A score estimate never establishes admission eligibility.

## Which points can a file support?

| Criterion | Maximum | Published rule | What Continua checks and what remains open |
| --- | ---: | --- | --- |
| Relevant coursework GPA | 15 | 4.00 earns 15, 3.50–3.99 earns 10, 3.00–3.49 earns 7, 2.75–2.99 earns 5 | The planning estimate uses graded prerequisites and matched supplemental subjects, weighted by units. Confirm the exact course list, eligible electives, repeats, grade scale and rounding. This is separate from cumulative admission GPA. |
| Science GPA | 25 | Anatomy, physiology and microbiology. 3.60–4.00 earns 25, 3.30–3.59 earns 20, 3.00 earns 15, 2.75–2.99 earns 10, 2.50–2.75 earns 5 | The estimate can include a partial set of qualifying grades. A missing or unresolved science remains visible. Ask LBCC about 2.75, the gap above 3.00 and below 3.30, precision between bands and the eligibility wording. Never resolve a gap or overlap by picking the higher band. |
| Previous degree or certification | 5 | One qualifying health credential, including AS, BS, MS or certification | Check posted award, field, level, date and matching certification evidence. Major history alone is insufficient. Verify U.S. regional accreditation and certificate eligibility. |
| Supplemental courses | 10 | Two per distinct qualifying subject, up to five subjects | Count introduction to nursing, READ 84, pharmacology, developmental psychology, medical math, pathophysiology, medical terminology and medical Spanish. Require a qualifying grade or accepted external completion. Repeated evidence for one subject counts once. |
| ATI TEAS 7 | 30 | 90–100 earns 30, 80–89 earns 25, 70–79 earns 20, 62–69 earns 15 | Examine dated attempts across reports. Use the earliest passing attempt within 12 calendar months of the deadline. Exclude practice scores, expired results and higher scores on later attempts. An earlier failure puts a passing retake on hold for the program to verify approved remediation. Link supporting evidence under TEAS remediation approval. Confirm complete attempt history. |
| Volunteer hours | 5 | 50–100 earns 1, 100–200 earns 2, 200–400 earns 3, 400–500 earns 4, above 500 earns 5 | Require site letterhead, documented hours and underserved service. Community service is excluded. Check the site, dates and letterhead manually. Hold 100, 200 and 400 hours for clarification and multiple totals for overlap review. |
| Life experiences | 2 | One per eligible experience, up to two | Review low income, first-generation status, foster care and disability separately. Foster verification may support a provisional point. One FAFSA can be linked twice without proving both claims. |
| Veteran or eligible dependent | 2 | One qualifying service, dependent or Cal Vet status | An honorable discharge match can support an estimate. Review relationship and benefit eligibility on other forms. |
| Additional language | 1 | Qualifying healthcare fluency | Review accepted language, clinical use, teacher or employer letterhead and contact details. A fluency phrase alone stays pending. |
| Previous application | 2 | Application within two years | Review receipt date, identity and program. An application form alone cannot establish prior submission. |
| Underserved residence | 3 | Eligible current Los Angeles or Long Beach area | Confirm current residential ZIP against an approved list and effective date. No inferred eligibility from city name or an arbitrary PDF. |

## Changing a program

Each guide is scoped to a college and pathway. Confirm its cohort and application window before making a change. The current student integration uses the LBCC Generic ADN guide. Other programs need their own reviewed rules, choices and guide mapping.

| Control in the stored guide | Effect |
| --- | --- |
| `pathway.entries[].value.gpaScope` | Select `allCollege` for transcript totals, `lifeScience` for science keys, `programRelevant` for the provisional matched set or `explicit` for an approved list. Set `gpaCourseKeys` to requirement IDs for explicit inclusion. |
| `guidance.ranking` | Describe the provisional basis and exclude confirmed categories. The pilot excludes language, literature, accounting and advanced statistics. These are planning assumptions. |
| `guidance.scoring.scienceKeys`, `partialScience` | Set required science IDs and decide whether provisional points may appear before all are completed. |
| `guidance.scoring.gradeScale`, `quarterRatio` | Set grade weights and the multiplier for quarter units and points. Program rules carry 13 configurable letter-grade weights. Quarter units use a two-thirds conversion. Unmapped grade symbols need review. |
| `pathway.entries[].value.awardScope`, `bands`, `calculation`, `max` | Set eligible fields, level bands, one-of versus additive rules and caps. Keep all factor maxima aligned with the program total. |
| TEAS condition minimum and `guidance.scoring.teasMonths`, `teasAttempt`, `remediationReview` | Configure the cutoff, age, attempt selection and review after a failed attempt. Available attempt policies are `first`, `firstPassing` and `highest`. |
| `guidance.scoring.volunteerAggregate` | Use `review` to flag multiple totals. A program explicitly accepting only the largest total may use `largest`. Automatic summation requires verified non-overlapping periods. |
| `guidance.calculation.groups` | Link stable answer IDs to rubric factors, optional bands, evidence types, provisional credit and projected credit. Numeric hours always require evidence. |
| `guidance.calculation.awards` | Match posted award levels to explicit rubric bands. |
| `pathway.entries[].value.precision`, `weighting` | Apply full, rounded or truncated GPA at the band boundary and select equal course weights or semester units. Overall posted transcript totals require unit weights. |

Owners and authorized program directors can publish supported rubric and eligibility changes through the program editor. For a reviewed reference change, update the release inputs including `calculation.json`, bump `guidance.scoring.revision` and run the guide and scoring tests. The LBCC release lives in `program-review/published`. Publish through the internal guide mutation with the matching catalog. Use `node scripts/import-guide.mjs` only for the intended configured development environment. A change to a live reference advances the published program version and keeps the previous guide and catalog reference available to its cohorts. Resolve pending drafts first. The public browser reads the active Convex guide. It cannot publish. Existing deployed guides need a coordinated backend and data release to enable these settings.

## Evidence and future staff review

The Files column uses checked readings. Projected adds eligible selections within category limits. The estimate is calculated on demand. A zero is a scored result. A dash means the evidence or rule is still insufficient. A correction, an uploaded approval letter or an alternate name never records a staff decision.

For each GPA, sum the grade points from eligible courses and divide by their semester-equivalent units. For example, four A units and four B units contribute 28 grade points across eight units, giving 3.50. That yields 10 relevant-coursework points or 20 science points under this worksheet. The program decides which courses qualify for each calculation.

The preview checks owner, document version, file type, size and stored SHA-256. These checks establish consistency with the upload. Authenticity remains unverified until a trusted issuer, a validated digital signature or authorized staff confirms origin. A later staff workflow should record verifier, program, policy revision, evidence version, date and decision reason. Preserve the original file and score inputs at formal submission. The tracker itself does not grant staff access or create an application snapshot.

### Grade conversion for transfer coursework

[LBCC grading symbols](https://www.lbcc.edu/post/grading-symbols-options) assign whole-letter values. The [ADN selection worksheet](https://lbcc.edu/pod/multicriteria-worksheet) specifies the GPA bands without a separate transfer conversion table. Continua uses the [UCLA grade-point scale](https://catalog.registrar.ucla.edu/Policies-and-Regulations/Academic-Policies/Grades?siteYear=2024) as its starting convention. A+ and A both use 4.0. Other signed grades adjust the base by 0.3 and F counts as zero. Confirm the conversion with LBCC before using estimates for admissions decisions.

The owner or program director can change the scale under Program rules → Grading scale. Save the draft and publish it for that program. Each new cohort keeps its published scale. The one-time LBCC upgrade adds the scale to current rules and Fall 2027 while retaining previous versions, other cohort settings and signed submissions. Transcript-reported overall GPA still uses the institution’s totals.
