import releasedCatalog from "../program-review/published/catalog.json" with { type: "json" };
import test from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "../program-review/record.ts";
import { example, transferExample } from "../program-review/exampleRecord.ts";
import { parseLayout } from "../program-review/readRecords.mjs";
import { readCaseNotes, draftEmail } from "../program-review/caseNotes.ts";
import { lbcc, lookup } from "../program-review/transfer.ts";

// The fixture uses a small invented rubric to detect assumptions about totals,
// boundaries and deadlines. Never use uploaded documents as test fixtures.
const entry = (key, kind, v) => ({ key, title: key, value: { kind, ...v } });
const course = (key, code, area) =>
  entry(key, "course", {
    options: [{ code, relation: area ? "example" : "listed" }],
    grade: "C",
    due: "application",
    restrictions: [],
    ...(area
      ? { rule: "area", area, lab: "none" }
      : { rule: "all", lab: "inPerson", years: 5 }),
  });
const factor = (key, max, bands, calculation = "range") =>
  entry("points-" + key, "factor", {
    max,
    bands,
    calculation,
    proof: "Upload proof.",
    ...(key === "overall"
      ? { unit: "GPA", gpaScope: "allCollege" }
      : key === "science"
        ? { unit: "GPA", gpaScope: "lifeScience" }
        : key === "degree"
          ? { awardScope: "healthcare" }
          : {}),
  });
const path = {
  code: "adn",
  digest: "revision-a",
  entries: [
    entry("dates", "window", { closesOn: "2027-02-01" }),
    entry("gpa-cumulative", "condition", {
      gpaScope: "allCollege",
      minimum: 2.5,
    }),
    entry("teas", "condition", { minimum: 62 }),
    entry("select", "selection", { method: "points", maxPoints: 44 }),
    course("science-anatomy", "ANATOMY 1"),
    course("science-physiology", "PHYSIOLOGY 1"),
    course("science-biology", "BIOLOGY 2"),
    course("english", "ENGL C1000", "1A"),
    course("math", "STAT C1000", "2"),
    factor("overall", 7, [
      { low: 3.5, high: 4, points: 7 },
      { low: 3, high: 3.49, points: 3 },
    ]),
    factor("science", 8, [
      { low: 3.5, high: 4, points: 8 },
      { low: 3, high: 3.5, points: 4 },
    ]),
    factor("teas", 20, [
      { low: 62, high: 89, points: 10 },
      { low: 90, high: 100, points: 20 },
    ]),
    factor("degree", 5, [{ label: "Health", points: 5 }], "chooseOne"),
    factor(
      "courses",
      3,
      [
        { label: "READ 84", points: 2 },
        { label: "Medical terminology", points: 2 },
        { label: "Developmental psychology", points: 2 },
      ],
      "add",
    ),
    factor("language", 1, [{ label: "Language", points: 1 }], "chooseOne"),
  ],
};
const check = (record, excluded) => evaluate(path, record, excluded);
const status = (result, key) =>
  result.matches.find((m) => m.row.key === key).status;
const factorFor = (r, name) =>
  r.results.find((x) => x.row.key === "points-" + name);
const copy = () => structuredClone(example);

test("comparison joins evidence, uses GPA units and ignores manual selection answers", () => {
  const r = check(example);
  assert.equal(r.revision, path.digest);
  assert.equal(r.possible, 44);
  assert.equal(r.overall.value, 186 / 52);
  assert.deepEqual(
    r.matches.map((m) => m.status),
    ["met", "planned", "review", "met", "missing"],
  );
  assert.equal(r.graded, 2);
  assert.equal(r.scienceGPA.value, 32 / 9);
  assert.equal(r.scienceReady, false);
  assert.equal(factorFor(r, "science").points, 8);
  assert.equal(factorFor(r, "science").provisional, true);
  assert.equal(factorFor(r, "language").points, null);
  assert.equal(r.subtotal, 27);
  assert.equal(r.scored, 4);
  assert.equal(factorFor(r, "overall").references.length, 2);
  assert.equal(r.docs, undefined);
  assert.deepEqual(
    check({ ...example, answers: { overall: "0", teas: "99" } }),
    r,
  );
});

test("missing documents remove contributions without manufacturing failures or zeroes", () => {
  const r = check(example, ["district", "schedule"]);
  assert.deepEqual(r.absent, ["district", "schedule"]);
  assert.equal(r.overall, null);
  assert.equal(r.subtotal, 18);
  assert.equal(status(r, "science-biology"), "missing");
  assert.equal(status(r, "science-physiology"), "missing");
  assert.equal(check(example, ["teas"]).subtotal, 17);
  assert.equal(check(example, example.expected).subtotal, null);
  const partial = copy();
  delete partial.docs[0].total;
  assert.equal(check(partial).incomplete, true);
  assert.equal(check(partial).overall, null);
  assert.throws(
    () => check({ ...example, docs: [...example.docs, example.docs[0]] }),
    /Duplicate/,
  );
});

test("completed credit, transfer candidates and below-grade attempts stay distinct", () => {
  const record = copy();
  const english = record.docs[0].courses[1];
  for (const [patch, result] of [
    [{ code: "ENGL C1000" }, "met"],
    [{ campus: "Other" }, "review"],
    [{ campus: "LBCC", grade: "D" }, "unmet"],
    [{ grade: "W" }, "review"],
    [{ grade: "A", term: "Fall 2028" }, "review"],
    [{ grade: undefined }, "planned"],
  ]) {
    Object.assign(english, patch);
    assert.equal(status(check(record), "english"), result);
  }
  const science = record.docs[0].courses[0];
  science.inPersonLab = false;
  assert.equal(status(check(record), "science-anatomy"), "unmet");
  science.inPersonLab = true;
  record.docs[0].courses.push({ ...science, term: "Fall 2025" });
  assert.equal(status(check(record), "science-anatomy"), "review");
});

test("partial estimates stay distinct from final science GPA and ambiguous bands are held", () => {
  const record = copy();
  const home = record.docs[0].courses;
  record.docs[1].courses.shift();
  record.docs[2].courses = [];
  home.push(
    { ...home[0], code: "PHYSIOLOGY 1", grade: "B", units: 3 },
    { ...home[0], code: "BIOLOGY 2", grade: "B", units: 2 },
  );
  const r = check(record);
  assert.equal(r.scienceGPA.value, 3.5);
  assert.equal(factorFor(r, "science").points, null);
  assert.match(factorFor(r, "science").why, /Overlapping/);
  home[2].grade = "A";
  assert.equal(factorFor(check(record), "science").points, 8);
  delete home[3].inPersonLab;
  assert.equal(check(record).scienceReady, false);
  assert.equal(check(record).graded, 2);
});

test("the first passing valid TEAS result counts, practice and future entries do not", () => {
  const doc = parseLayout(
    "ATI TEAS Version 7 3/1/2025 93%\nATI TEAS Version 7 2/28/2025 72.4%\nATI TEAS Version 7 02/8/2025 61%\nATI TEAS Version 7 2/30/2024 95%\nATI TEAS Version 7 3/1/2030 99%\nPractice Assessment\nATI TEAS Version 7 4/1/2024 98%\fATI TEAS Version 7 2/11/2025 99%",
  );
  const record = copy();
  record.docs[3] = doc;
  const r = check(record);
  assert.equal(r.exam.score, 72.4);
  assert.equal(r.exams.length, 3);
  assert.equal(factorFor(r, "teas").points, 10);
  doc.exams = doc.exams.filter((e) => e.score < 62);
  assert.equal(check(record).exam, undefined);
  assert.equal(factorFor(check(record), "teas").points, null);
});

test("district totals stop at the end of credit, duplicate enrollment is reconciled once", () => {
  const transcript = parseLayout(
    "Beginning of Credit Record\nCourse College Title\n2025 Summer\nPSYCH 041 ELAC Life Span 3.00 0.00 0.00\nCredit Career Totals\nCum GPA: 3.25 Cum Totals 7.00 4.00 4.00 13.00\nBeginning of Non Credit Record\f2025 Fall\nBIOLOGY 033 LAHC Medical Terminology 3.00 3.00 A 12.00",
    [],
    releasedCatalog,
  );
  assert.equal(transcript.courses.length, 1);
  assert.equal(transcript.total.units, 4);
  const schedule = parseLayout(
    "Class Description Term Units Status\nPSYCH Life Span 2025 3.00\n041 Summer In Prog",
  );
  assert.equal(schedule.courses.length, 1);
  const r = evaluate(
    path,
    {
      docs: [schedule, transcript],
      expected: ["schedule", "district"],
    },
    [],
    [],
    releasedCatalog,
  );
  const f = factorFor(r, "courses");
  assert.equal(f.points, null);
  assert.equal(f.references.length, 1);
  assert.match(f.why, /posted grade/);
});

test("supplemental courses are campus-specific and capped, a math award does not confer points", () => {
  const record = copy();
  const c = record.docs[1].courses[1];
  c.campus = "Other";
  assert.equal(factorFor(check(record), "courses").points, null);
  c.campus = "LAHC";
  record.docs[1].courses.push({ ...c });
  record.docs[0].awards = [
    { title: "Math", level: "AS", field: "other", date: "2023-01-01", page: 2 },
  ];
  assert.equal(factorFor(check(record), "degree").points, null);
  assert.equal(factorFor(check(record), "courses").points, 2);
  record.docs[0].courses.push({ ...c, campus: "LBCC", code: "READ 84" });
  assert.equal(factorFor(check(record), "courses").points, 3);
});

test("two-column transcript terms are independent and totals must reconcile", () => {
  const row = (a, b) => a.padEnd(104) + b;
  const text = [
    "Long Beach City College Unofficial Transcript",
    row("2023 Spring", "2024 Winter"),
    row("Course Title", "Course Title"),
    row(
      "ENGL 1 Composition 4.00 4.00 B 12.00",
      "STAT 1 Statistics 4.00 4.00 A 16.00",
    ),
    "Undergraduate Career Totals Cum GPA: 3.50 Cum Totals: 8.00 8.00 28.00",
  ].join("\n");
  const doc = parseLayout(text);
  assert.deepEqual(
    doc.courses.map((c) => c.term),
    ["Spring 2023", "Winter 2024"],
  );
  assert.equal(doc.total.points, 28);
  assert.throws(() => parseLayout(text.replace("28.00", "32.00")), /reconcile/);
  assert.throws(() => parseLayout("Unrecognized college scan"), /human/);
});

test("partial or lottery policies cannot yield a points estimate", () => {
  const changed = structuredClone(path);
  changed.entries.find((e) => e.value.kind === "selection").value.method =
    "lottery";
  assert.equal(evaluate(changed, example).subtotal, null);
  assert.equal(
    evaluate({ ...path, entries: path.entries.slice(0, -1) }, example).subtotal,
    null,
  );
});

test("one district record covers many campuses, but an unrepresented college blocks the overall GPA", () => {
  const record = copy();
  record.docs[1].campuses = ["LACC", "LAHC", "ELAC"];
  record.attended = ["LBCC", "LACC", "LAHC", "ELAC"];
  assert.equal(check(record).subtotal, 27);
  record.attended.push("Another college");
  const r = check(record);
  assert.deepEqual(r.absent, []);
  assert.deepEqual(r.uncovered, ["Another college"]);
  assert.equal(r.overall, null);
  assert.equal(r.subtotal, 20);
  assert.equal(factorFor(r, "overall").points, null);
  assert.equal(status(r, "english"), "met");
  record.attended = ["LACCD"];
  assert.deepEqual(
    check(record, ["district"]).uncovered,
    ["LACCD"],
    "an enrollment schedule does not establish transcript coverage",
  );
});

test("ranking scopes never borrow the eligibility GPA and explicit scopes use requirement keys", () => {
  const draft = structuredClone(path);
  const f = draft.entries.find((e) => e.key === "points-overall").value;
  for (const scope of ["programRelevant", "explicit", undefined]) {
    f.gpaScope = scope;
    const r = evaluate(draft, example);
    assert.equal(r.overall.value, 186 / 52);
    assert.equal(factorFor(r, "overall").points, null);
  }
  f.gpaScope = "explicit";
  f.gpaCourseKeys = ["english"];
  assert.equal(factorFor(evaluate(draft, example), "overall").points, 3);
  f.gpaCourseKeys.push("math");
  assert.equal(factorFor(evaluate(draft, example), "overall").points, null);
});

test("a quarter system transcript identifies missing colleges and does not duplicate transfers", () => {
  const text =
    "University of California, Los Angeles\nDegrees | Certificates Awarded\nNone Awarded\nTransfer Credit\nInstitution Psd\nLONG BEACH CITY COLLEGE 1 Term to 09/2024 34.0\nNORTH EXAMPLE COL 1 Term to 09/2024 10.0\n\nFall Quarter 2024\nRepeated: Excluded from GPA\fUNDERGRADUATE Totals\nGraded Total 12.0 12.0 N/a N/a\nCumulative Total 12.0 12.0 36.0 3.000";
  const q = parseLayout(text);
  const r = copy();
  r.docs.push(q);
  r.expected.push("ucla");
  const result = check(r);
  assert.equal(result.overall, null);
  assert.equal(result.knownOverall.value, 210 / 60);
  assert.deepEqual(result.uncovered, ["North Example College"]);
  assert.equal(result.transferGaps[0].ref, "UCLA transcript · p. 1");
  assert.equal(result.hasRepeat, true);
  assert.equal(q.noAwardPage, 1);
  q.transfers.pop();
  assert.equal(check(r).overall.value, 210 / 60);
  assert.equal(check(r, ["ucla"]).overall, null);
});

test("posted awards are distinct from majors and a program may restrict or allow any field", () => {
  const draft = structuredClone(path);
  const f = draft.entries.find((e) => e.key === "points-degree").value;
  f.bands = [
    { label: "Health-related AS", points: 5 },
    { label: "Healthcare certification", points: 5 },
  ];
  const text =
    "Long Beach City College Unofficial Transcript\nMajor: Nursing\nDegrees Awarded\nDegree: Associate in Science\nConfer Date: 04/15/2024\nPlan: Associate in Science, Accounting\nCertificates Awarded\nCertificate: Certificate of Achievement - IGETC\nDate: 04/2024\nBeginning of Undergraduate Record";
  const d = parseLayout(text);
  assert.equal(d.awards.length, 2);
  const points = () =>
    factorFor(evaluate(draft, { docs: [d], expected: ["lbcc"] }), "degree")
      .points;
  assert.equal(points(), null);
  f.awardScope = "anyField";
  assert.equal(points(), 5);
  f.awardScope = "healthcare";
  d.awards = parseLayout(
    text.replace("Accounting", "Nursing").replace("IGETC", "Dental Hygiene"),
  ).awards;
  assert.equal(points(), 5);
  d.awards.forEach((a) => (a.date = "2030-01-01"));
  assert.equal(points(), null);
  assert.equal(
    parseLayout(text.replace("Confer Date", "Expected Date")).awards.length,
    1,
  );
});
test("a supported transfer decision is scoped and still requires lab, grade, date and valid evidence", () => {
  const { record, rules } = transferExample(path.digest);
  const rule = rules[0],
    c = record.docs[1].courses[0];
  const checkMatch = (input = rules) =>
    evaluate(path, record, [], input).matches.find(
      (m) => m.row.key === "science-biology",
    );
  assert.equal(checkMatch().status, "met");
  assert.equal(
    checkMatch([{ ...rule, decision: "notEquivalent" }]).status,
    "unmet",
  );
  for (const patch of [
    { evidence: [] },
    { fromCodes: ["BIOS 208", "BIOS 209"] },
    { catalogYear: "2030-2031" },
    { validThrough: "2024-08-01" },
    { revision: "other" },
    { institution: "elsewhere" },
    { requirement: "math" },
  ]) {
    assert.notEqual(checkMatch([{ ...rule, ...patch }]).status, "met");
  }
  assert.equal(
    checkMatch([...rules, { ...rule, decision: "notEquivalent" }]).status,
    "review",
  );
  delete c.inPersonLab;
  assert.equal(checkMatch().status, "review");
  assert.match(checkMatch().question, /lab/);
  c.inPersonLab = false;
  assert.equal(checkMatch().status, "unmet");
  c.inPersonLab = true;
  c.grade = "D";
  assert.equal(checkMatch().status, "unmet");
  c.grade = "B";
  c.completed = "2018-04-01";
  assert.equal(checkMatch().status, "review");
  c.code = "BIOLOGY 2";
  assert.equal(checkMatch([]).status, "review");
  assert.doesNotMatch(checkMatch([]).question, /grade|GPA|transcript/i);
});
test("a repeated or rejected science cannot inflate provisional points", () => {
  const record = copy();
  const micro = record.docs[1].courses[0];
  record.docs[1].courses.push({ ...micro, term: "Spring 2025" });
  const r = check(record);
  assert.equal(r.graded, 1);
  assert.equal(r.scienceGPA.value, 4);
  record.docs[1].courses.pop();
  micro.inPersonLab = false;
  assert.equal(check(record).graded, 1);
  record.docs[0].courses.shift();
  assert.equal(check(record).scienceGPA, null);
});

test("a district course with a different code is picked up by a pinned rule without editing the parser", () => {
  const transcript =
    "Beginning of Credit Record\nCourse College Title\n2025 Spring\nLIFE 099 ELAC Organisms 4.00 4.00 B 12.00";
  const rule = {
    revision: path.digest,
    institution: "ELAC",
    fromCodes: ["LIFE 099"],
    catalogYear: "2024-2025",
    requirement: "science-biology",
    decision: "equivalent",
    evidence: ["Agreement · page 2"],
  };
  assert.equal(parseLayout(transcript).courses.length, 0);
  assert.equal(
    parseLayout(transcript, [{ ...rule, institution: "LACC" }]).courses.length,
    0,
  );
  const doc = parseLayout(transcript, [rule]);
  const result = () =>
    evaluate(path, { docs: [doc], expected: ["district"] }, [], [rule]);
  assert.equal(result().matches[2].reason, "Lab evidence");
  doc.courses[0].inPersonLab = true;
  assert.equal(status(result(), "science-biology"), "met");
});

test("personal answers narrow the email without bypassing lab, grade or institution decisions", () => {
  const draft = structuredClone(path);
  draft.cohort = "Spring 2027";
  const factor = draft.entries.find((e) => e.key === "points-overall").value;
  factor.gpaScope = "programRelevant";
  const record = copy();
  const district = record.docs[1];
  record.docs[0].courses.shift();
  const first = {
    campus: "Other",
    code: "LIFE 010",
    units: 4,
    term: "Spring 2025",
    page: 1,
    grade: "A",
  };
  district.courses.push(first);
  const answers = {
    revision: path.digest,
    matches: [
      { ...first, requirement: "science-anatomy" },
      { ...district.courses[0], requirement: "science-biology" },
    ],
    rankingExclusions: [
      "language",
      "literature",
      "accounting",
      "advancedStatistics",
    ],
  };
  record.notes = readCaseNotes(answers, draft, record.docs);
  assert.equal(record.notes.matches[0].grade, undefined);
  const assess = (rules = []) => evaluate(draft, record, [], rules);
  const r = assess();
  assert.equal(r.overall.value, 186 / 52);
  assert.equal(r.graded, 2);
  assert.match(factorFor(r, "overall").why, /advanced statistics/);
  assert.equal(status(r, "science-anatomy"), "review");
  const mail = draftEmail(r, "Alex   Student");
  assert.equal(mail.count, 2);
  assert.match(mail.text, /^Subject: Spring 2027 Generic ADN/);
  assert.match(mail.text, /Dear LBCC Nursing Admissions Team,/);
  assert.match(mail.text, /1\. .*LIFE 010.*MICRO 020/);
  assert.match(mail.text, /2\. .*repeated courses/);
  assert.match(mail.text, /Best regards,\nAlex Student$/);
  assert.doesNotMatch(
    mail.text,
    /Does (LIFE|MICRO)|language|grade|transcript|TEAS|[0-9]{5}/i,
  );
  assert.equal(draftEmail(evaluate(draft, record, ["district"])).count, 1);
  const deny = {
    revision: draft.digest,
    requirement: "science-anatomy",
    institution: "Other",
    catalogYear: "2024-2025",
    fromCodes: ["LIFE 010"],
    decision: "notEquivalent",
    evidence: ["Synthetic rejection"],
  };
  assert.equal(status(assess([deny]), "science-anatomy"), "unmet");
  first.inPersonLab = false;
  assert.equal(status(assess(), "science-anatomy"), "unmet");
  first.inPersonLab = true;
  district.courses[0].inPersonLab = true;
  assert.equal(draftEmail(assess()).count, 1);
  assert.equal(status(assess(), "science-anatomy"), "review");
  factor.gpaScope = "allCollege";
  assert.equal(draftEmail(assess()).text, "");
  for (const changes of [
    { revision: "other" },
    { matches: [...answers.matches, answers.matches[0]] },
    { rankingExclusions: ["unknown"] },
  ]) {
    assert.throws(() =>
      readCaseNotes({ ...answers, ...changes }, draft, record.docs),
    );
  }
  first.term = "Spring 2024";
  assert.throws(() => readCaseNotes(answers, draft, record.docs));
  assert.equal(status(assess(), "science-anatomy"), "missing");
});

test("a confirmed supplemental match waits for a passing transcript and counts only once", () => {
  const draft = structuredClone(path);
  const f = draft.entries.find((e) => e.key === "points-courses").value;
  f.bands.push({ label: "Developmental psychology", points: 2 });
  const c = {
    code: "PSYCH 041",
    term: "Spring 2024",
    campus: "Example",
    units: 3,
    page: 1,
  };
  const docs = [
    { kind: "district", courses: [c] },
    { kind: "schedule", courses: [{ ...c, campus: "LACCD" }] },
  ];
  const notes = readCaseNotes(
    {
      revision: draft.digest,
      matches: [
        {
          ...c,
          requirement: "points-courses",
          supplement: "Developmental psychology",
        },
      ],
      rankingExclusions: [],
    },
    draft,
    docs,
  );
  const score = (answers = notes) =>
    factorFor(
      evaluate(draft, {
        docs,
        expected: ["district", "schedule"],
        notes: answers,
      }),
      "courses",
    );
  assert.match(score().summary, /2 pts pending grade/);
  assert.equal(score().question, undefined);
  assert.equal(score().points, null);
  c.grade = "D";
  assert.equal(score().points, null);
  c.grade = "B";
  assert.equal(score().points, 2);
  assert.equal(score({ ...notes, revision: "older" }).points, null);
  assert.equal(score({ ...notes, revision: "older" }).question, undefined); // A code from an unrelated college carries no mapped subject.
  c.campus = "Different";
  assert.equal(score().points, null);
});

test("award blocks require an explicit, valid confer date and distinguish an anticipated degree", () => {
  for (const header of [
    "University of California, Los Angeles\nFall Quarter 2026\nDegrees | Certificates Awarded",
    "Beginning of Credit Record\nCourse College Title\nDegrees Awarded",
  ]) {
    const parse = (date) =>
      parseLayout(header + "\nDegree: Bachelor of Science, Nursing\n" + date);
    assert.equal(parse("Date Conferred: 05/18/2025").awards[0].level, "BS");
    assert.equal(
      parse("Date Conferred: 05/18/2025").awards[0].date,
      "2025-05-18",
    );
    for (const date of [
      "Expected Date: 05/18/2025",
      "Confer Date: 02/31/2025",
      "",
    ]) {
      assert.equal(parse(date).awards, undefined);
      assert.equal(parse(date).checkAwardPage, 1);
    }
  }
});

const approval = (code, overrides = {}) => ({
  codes: [code],
  date: "2020-05-01",
  term: "Fall 2020",
  sequence: false,
  hold: false,
  ...overrides,
});
const catalog = {
  index: {
    [lbcc]: {
      "BIOL 110 B": [approval("ANAT 1")],
      "BIOL 120 B": [approval("PHYSI 1")],
      "MATH 110": [approval("STAT C1000")],
      "ENGL 100": [approval("ENGL C1000")],
    },
    "Example College": {
      "BIOL 110 B": [approval("SCI 007")],
      "BIOL 115 S": [approval("SCI 100")],
      "MATH 110": [
        approval("MATH 002", {
          codes: ["MATH 002", "MATH 003"],
          sequence: true,
        }),
      ],
      "ENGL 100": [approval("WRIT 101", { hold: true })],
    },
    "Other College": {
      "BIOL 110 B": [approval("BIO 2")],
      "BIOL 115 S": [approval("COMBO 1")],
    },
  },
};
test("C-ID matches both colleges only with the correct term, descriptor and full source approval", () => {
  const lookupA = (
    code,
    term = "Fall 2026",
    req = "science-anatomy",
    to = lbcc,
  ) => lookup(catalog, "Example College", to, code, term, req);
  assert.equal(lookupA("sci007").kind, "shared");
  assert.equal(lookupA("SCI 7").kind, "unknown");
  assert.equal(lookupA("SCI 007", "Spring 2019").kind, "term");
  assert.equal(
    lookupA("SCI 007", "Spring 2026", "science-physiology").kind,
    "different",
  );
  assert.equal(lookupA("WRIT 101", "Fall 2026", "english").kind, "term");
  assert.equal(lookupA("MATH 002", "Fall 2026", "math").kind, "sequence");
  assert.equal(lookupA("SCI 100").kind, "excluded");
  assert.equal(
    lookupA("SCI 100", "Fall 2026", "science-physiology").kind,
    "excluded",
  );
  assert.deepEqual(
    lookupA("SCI 100", "Fall 2026", "science-anatomy", "Other College").targets,
    ["COMBO 1"],
  );
  assert.deepEqual(
    lookupA("SCI 007", "Fall 2026", "science-anatomy", "Other College").targets,
    ["BIO 2"],
  );
});
test("a direct program note does not become a district-wide equivalency", () => {
  for (const [campus, state] of [
    ["ELAC", "note"],
    ["LACC", "unknown"],
    ["LACCD", "unknown"],
  ]) {
    assert.equal(
      lookup(catalog, campus, lbcc, "micro 020", "Fall 2026", "science-biology")
        .kind,
      state,
    );
  }
  assert.equal(
    lookup(catalog, "ELAC", lbcc, "MICRO 020", "Fall 2026").kind,
    "unknown",
  );
  assert.equal(
    lookup(
      catalog,
      "ELAC",
      "Other College",
      "MICRO 020",
      "Fall 2026",
      "science-biology",
    ).kind,
    "unknown",
  );
});
const external = (code, patch = {}) => ({
  code,
  campus: "Example College",
  page: 1,
  grade: "A",
  term: "Spring 2025",
  units: 4,
  ...patch,
});
const courseOnly = (courses) => ({
  docs: [
    { kind: "district", courses, total: { points: 45, units: 16, page: 1 } },
  ],
  expected: ["district"],
});
function rankingPath() {
  const d = structuredClone(path);
  d.entries.find((e) => e.key === "points-overall").value.gpaScope =
    "programRelevant";
  return d;
}
test("shared courses retain independent lab checks and documented denials prevail", () => {
  const c = external("SCI 007");
  const r = () => evaluate(path, courseOnly([c]), [], [], catalog);
  assert.equal(status(r(), "science-anatomy"), "review");
  assert.equal(r().graded, 1);
  assert.doesNotMatch(draftEmail(r()).text, /Does SCI/);
  c.inPersonLab = false;
  assert.equal(r().graded, 0);
  c.inPersonLab = true;
  assert.equal(status(r(), "science-anatomy"), "met");
  const rules = [
    {
      revision: path.digest,
      requirement: "science-anatomy",
      institution: c.campus,
      fromCodes: [c.code],
      catalogYear: "2024-2025",
      decision: "notEquivalent",
      evidence: ["Test decision"],
    },
  ];
  const denied = evaluate(path, courseOnly([c]), [], rules, catalog);
  assert.equal(status(denied, "science-anatomy"), "unmet");
  assert.equal(denied.graded, 0);
  c.term = "Spring 2020";
  assert.equal(r().graded, 0);
});
test("combined A&P cannot satisfy two sciences or displace a separate course", () => {
  const c = external("SCI 100");
  const r = evaluate(path, courseOnly([c]), [], [], catalog);
  assert.equal(r.graded, 0);
  assert.equal(status(r, "science-anatomy"), "unmet");
  assert.equal(status(r, "science-physiology"), "unmet");
  const single = evaluate(
    path,
    courseOnly([c, external("SCI 007", { inPersonLab: true })]),
    [],
    [],
    catalog,
  );
  assert.equal(status(single, "science-anatomy"), "met");
  assert.equal(single.graded, 1);
});
test("provisional ranking uses graded, unit-weighted coursework independently of cumulative GPA and repeated credit", () => {
  const c = external("SCI 007");
  const supplemental = external("BIOLOGY 033", {
    campus: "LAHC",
    units: 2,
    grade: "B",
  });
  const elective = external("LIT 100", {
    grade: "D",
    rankingCategory: "literature",
  });
  const record = courseOnly([c, supplemental, elective]);
  const d = rankingPath();
  const assess = () => evaluate(d, record, [], [], catalog);
  const rank = () => factorFor(assess(), "overall");
  assert.equal(assess().overall.value, 45 / 16);
  assert.ok(rank().provisional);
  assert.equal(rank().points, 7);
  assert.equal(rank().references.length, 2);
  assert.match(rank().summary, /3.6667/);
  c.grade = "D";
  assert.equal(rank().points, null);
  assert.match(rank().summary, /1.6667/);
  c.grade = "A";
  delete supplemental.grade;
  assert.match(rank().summary, /4.00 GPA/);
  record.docs[0].courses.push(external("SCI 007", { term: "Spring 2024" }));
  assert.equal(rank().points, null);
});
test("non-health awards score zero only in the pilot, no evidence stays pending and qualifying awards are capped", () => {
  const d = rankingPath(),
    f = d.entries.find((e) => e.key === "points-degree").value;
  f.bands = [
    { label: "Health-related AS", points: 5 },
    { label: "Healthcare certification", points: 5 },
  ];
  const r = courseOnly([]);
  const score = () =>
    factorFor(evaluate(d, r, [], [], catalog), "degree").points;
  assert.equal(score(), null);
  const award = {
    level: "AS",
    title: "Example",
    date: "2023-09-01",
    field: "other",
    page: 1,
  };
  r.docs[0].awards = [award];
  assert.equal(score(), 0);
  award.field = "healthcare";
  r.docs[0].awards.push({ ...award, level: "certificate" });
  assert.equal(score(), 5);
});

test("academic matches and evidence checks are independent, and blocked attempts stay blocked", () => {
  const c = external("SCI 007");
  const academic = () =>
    evaluate(path, courseOnly([c]), [], [], catalog).matches.find(
      (m) => m.row.key === "science-anatomy",
    );
  assert.equal(academic().courseStatus, "met");
  assert.equal(academic().status, "review");
  assert.equal(academic().labOnly, true);
  c.inPersonLab = false;
  assert.equal(academic().courseStatus, "unmet");
  delete c.inPersonLab;
  c.grade = "D";
  assert.equal(academic().courseStatus, "unmet");
  c.grade = "A";
  c.term = "Fall 2018";
  assert.notEqual(academic().courseStatus, "met");
  c.term = "Spring 2025";
  delete c.grade;
  assert.equal(academic().courseStatus, "planned");
});

test("a transcript can report a health degree and a separate certification, scored once", () => {
  const header =
    "Beginning of Credit Record\nCourse College Title\nDegrees Awarded\n";
  const doc = parseLayout(
    header +
      "Degree: B.S.\nMajor: Nursing\nDate Conferred: 5/9/2025\nCertificates Awarded\nCertification: EMT\nDate Issued: 06/11/2025",
  );
  assert.deepEqual(
    doc.awards.map((a) => [a.level, a.field, a.date, a.page]),
    [
      ["BS", "healthcare", "2025-05-09", 1],
      ["certificate", "healthcare", "2025-06-11", 1],
    ],
  );
  const d = structuredClone(path);
  const f = d.entries.find((e) => e.key === "points-degree").value;
  f.awardScope = "healthcare";
  f.bands = [
    { label: "Health-related BS", points: 5 },
    { label: "Healthcare certification", points: 5 },
  ];
  const points = () =>
    factorFor(
      evaluate(d, { docs: [doc], expected: ["district"] }, [], [], catalog),
      "degree",
    ).points;
  assert.equal(points(), 5);
  doc.awards.shift();
  assert.equal(points(), 5);
  for (const entry of [
    "Degree: AS, Pre-Nursing",
    "Certificate: Nursing Assistant Preparation",
    "Degree: Bachelor of Science in Nursing (expected)",
    "Major: Nursing",
  ]) {
    assert.equal(
      parseLayout(header + entry + "\nAwarded: 01/01/2025").awards,
      undefined,
    );
  }
  const dated = parseLayout(
    "Long Beach City College Unofficial Transcript\nDegrees Awarded\nDegree: Associate in Science\nConfer Date: 03/10/2025\nPlan: Nursing\nCertificates Awarded\nCertification: CNA\nDate Issued: 03/09/2025\nBeginning of Undergraduate Record",
  );
  assert.deepEqual(
    dated.awards.map((x) => x.level),
    ["AS", "certificate"],
  );
});

test("record labels use pathway rules for planned, graded and supplemental attempts without assigning points", async () => {
  const { recordLinks } = await import("../program-review/record.ts");
  const rules = { index: {}, school: lbcc };
  const c = {
    campus: "LBCC",
    term: "Spring 2026",
    units: 4,
    page: 1,
    code: "ANATOMY1",
  };
  assert.equal(recordLinks(path, rules, c)[0].kind, "Prerequisite");
  assert.equal(
    recordLinks(path, rules, { ...c, grade: "F" })[0].caution,
    "Grade below C",
  );
  assert.equal(
    recordLinks(path, rules, {
      ...c,
      code: "PSY 40",
      title: "Developmental Psychology",
    })[0].kind,
    "Supplemental",
  );
  assert.deepEqual(
    recordLinks(path, rules, { ...c, code: "ART 101", title: "Drawing" }),
    [],
  );
});
