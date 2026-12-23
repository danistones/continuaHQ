import test from "node:test";
import assert from "node:assert/strict";
import { checkIssuer, documentName } from "../convex/documentIdentity.ts";
import { supplementalMatch } from "../program-review/transfer.ts";
import { fields, compare, reductoPages } from "../scripts/check-records.mjs";
import { interpret } from "../src/onboarding/interpret.ts";
import { proofStatus } from "../convex/evidence.ts";
import { offerings, lbccId, generic } from "../convex/intake.ts";

test("issuer comparison uses the heading, not transfer entries or a partial name", () => {
  const pages = [
    "East Example College\nUnofficial Transcript\nTransfer Credit\nLong Beach City College",
  ];
  const read = { method: "text", pages: 1, clues: [] };
  assert.throws(() => checkIssuer("Long Beach City College", pages, read));
  assert.throws(() => checkIssuer("Example College", pages, read));
  assert.equal(
    checkIssuer("East Example College", pages, read).issuer,
    "East Example College",
  );
  const name = documentName(
    { firstName: "Éva", lastName: "O’Neil" },
    { kind: "supplemental", label: "/Visa\\proof :" + "文".repeat(150) },
  );
  assert.match(name, /^O’Neil, É - Visa proof .*\.pdf$/);
  assert.ok(Buffer.byteLength(name) <= 255);
});
test("matches by the selected colleges and term even when both titles and codes differ", () => {
  const guidance = {
    subjects: [
      {
        supplemental: true,
        descriptor: "X 101",
        requirement: "bonus",
        title: "Example",
      },
    ],
    notes: [],
  };
  const group = {
    codes: ["ABC 9"],
    hold: false,
    sequence: false,
    term: "Fall 2023",
  };
  const catalog = {
    school: "Destination",
    guidance,
    index: {
      Origin: { "X 101": [group] },
      Destination: { "X 101": [{ ...group, codes: ["XYZ 8"] }] },
    },
  };
  const input = {
    campus: "Origin",
    code: "ABC 9",
    term: "Spring 2024",
    title: "Short name",
  };
  const match = (opts) =>
    supplementalMatch({ ...input, ...opts }, guidance, catalog);
  assert.equal(match().title, "Example");
  assert.equal(match({ campus: "Elsewhere" }), undefined);
  assert.equal(match({ term: "Spring 2020" }), undefined);
  group.hold = true;
  assert.equal(match(), undefined);
  group.hold = false;
  group.sequence = true;
  assert.equal(match(), undefined);
});
test("Reducto timed exams and local dates agree without using practice scores", () => {
  const pages = reductoPages([
    {
      blocks: [
        {
          type: "Table",
          bbox: { page: 1 },
          content:
            "| <b>ATI TEAS Version 7</b> | 11/01/2025<br />10:02:04 AM | 80.3% |\nPractice Assessment\nATI TEAS Version 7 12/02/2025 99.2%",
        },
      ],
    },
  ]);
  const remote = fields(pages);
  assert.equal(remote.rows.length, 1);
  const same = compare(fields(["ATI TEAS Version 7 11/01/2025 80.3%"]), remote);
  assert.equal(same.rows[0][3], true);
  assert.equal(
    compare(fields(["ATI TEAS Version 7 11/01/2025 81.3%"]), remote).rows[0][3],
    false,
  );
  assert.equal(
    compare(fields(["ATI TEAS Version 7 12/01/2025 80.3%"]), remote).rows
      .length,
    2,
  );
});
test("quarter grades exclude drops and aligned LBCC continuation lines extend a title", () => {
  const u = interpret(
    [
      "University of California, Los Angeles\nFall Quarter 2024\nART HISTORY HIST 110 4.0 12.0 B\nSCIENCE CHEM 15 4.0 0.0\nClass Dropped - Week 1",
    ],
    "school",
    false,
  );
  assert.equal(u.record.courses.length, 1);
  assert.equal(u.record.courses[0].code, "HIST 110");
  const l = interpret(
    [
      "Long Beach City College\nUnofficial Transcript\n2026 Fall\nECON  21    Principles of 3.00 3.00 A 12.00\n\n            Economics",
    ],
    "school",
    false,
  );
  assert.equal(l.record.courses[0].title, "Principles of Economics");
});
test("differentiate unrelated, linked and unverifiable evidence", () => {
  const plans = offerings([lbccId]);
  const state = (key, text) =>
    proofStatus(plans, {
      requirement: { program: generic, key },
      target: { kind: "supplemental", label: "Extra" },
      file: { reading: interpret([text], "supplemental", false) },
    });
  assert.equal(state("income", "Foster youth verification by court"), "review");
  assert.equal(state("income", "FAFSA Submission Summary"), "matched");
  assert.equal(state("income", "Personal letter"), "review");
  assert.equal(state("science-anatomy", "Course equivalency"), "review");
});

import { evidenceChecks } from "../convex/evidence.ts";
import { classify } from "../convex/classify.ts";
const unfamiliar = (school, award, extra = "") => {
  const pages = [
    school +
      "\nOfficial Academic Transcript\nAutumn studies\nSpring 2024\nSubject & No. Course Title Grade Credits\nHIST 45 Social History B 3.50\nECON 210 Economics A 3.00\n" +
      (award
        ? "Degrees Awarded\n" + award + "\nConferred: June 15, 2024\n"
        : "") +
      extra,
  ];
  return checkIssuer(
    school,
    pages,
    classify(pages, interpret(pages, "school", false), "school"),
  );
};
test("an unfamiliar issuer with reversed grade and credit columns retains attempts, without guessing an award from program history", () => {
  const r = unfamiliar(
    "Bayview University",
    null,
    "Academic Program History\nAssociate of Science in Nursing\nAwarded: June 15, 2024",
  );
  assert.equal(r.issuer, "Bayview University");
  assert.equal(r.record.kind, "college");
  assert.equal(r.record.awards, undefined);
  assert.deepEqual(
    r.record.courses.map((c) => [c.term, c.code, c.units, c.grade]),
    [
      ["Spring 2024", "HIST 45", 3.5, "B"],
      ["Spring 2024", "ECON 210", 3, "A"],
    ],
  );
});
test("reported awards, program-specific scope and evidence matches are distinct across colleges", () => {
  const school = "Inland College",
    other = "Shore University";
  const rows = [
    unfamiliar(
      school,
      "Bachelor of Science in Economics",
      "Academic Program History\nBachelor of Science in Nursing",
    ),
    unfamiliar(other, "Associate of Science in Respiratory Care"),
  ].map((reading, i) => ({
    target: { kind: "school", school: reading.issuer },
    file: { reading, name: "record-" + i + ".pdf", uploadedAt: i + 1 },
  }));
  const read = (docs, scope) =>
    evidenceChecks(
      {
        schools: [lbccId],
        pathways: [generic],
        responses: [{ program: generic, choices: ["degree"] }],
      },
      docs,
      undefined,
      undefined,
      scope,
    )[0];
  const first = read(rows.slice(0, 1), "healthcare");
  assert.equal(first.status, "award_other");
  assert.match(first.detail, /Economics/);
  assert.equal(first.page, 1);
  assert.equal(read(rows.slice(0, 1), "anyField").status, "found");
  assert.equal(read(rows, "healthcare").document, "record-1.pdf");
  rows[0].file.reading.record.awards[0].field = "unknown";
  assert.equal(read(rows.slice(0, 1), "healthcare").status, "award_review");
});

test("invalid dates and program history following an award block do not establish a credential", () => {
  const r = unfamiliar(
    "Portland Example College",
    null,
    "Degrees Awarded\nBachelor of Science in Nursing\nAwarded: February 30, 2025\nAcademic Program History\nAssociate of Science in Nursing\nAwarded: June 15, 2025",
  );
  assert.equal(r.record.awards, undefined);
  assert.equal(r.record.checkAwardPage, 1);
});

test("names read in multiple formats and every program on a transcript stay separate from posted awards", async () => {
  const { nameMatches } = await import("../convex/documentIdentity.ts");
  const { documentHolder } = await import("../src/onboarding/documentFacts.ts");
  const legal = { firstName: "Zoë", lastName: "O’Neil" };
  for (const line of [
    "Name: O'Neil,Zoe M",
    "Student Name: Zoe O’Neil   Student ID: 345",
    "Transcript for Zoe O'Neil",
    "This certifies that Zoe O’Neil has completed the course",
  ]) {
    const holder = documentHolder([line]);
    assert.ok(holder);
    assert.ok(nameMatches(legal, holder));
  }
  assert.ok(!nameMatches(legal, "Zoe Other"));
  assert.equal(
    documentHolder(["Instructor name: Instructor Person"]),
    undefined,
  );
  const pages = [
    "Long Beach City College\nUnofficial Transcript\nAcademic Program History\n01/12/2021: Associate in Science-Nursing Program\nConcentration\n04/15/2023: Bachelor of Business Administration\nDegrees Awarded\nDegree: Associate in Science\nConfer Date: 05/12/2024\nPlan: Accounting\nDegree: Bachelor of Science\nConfer Date: 06/23/2025\nPlan: Health Sciences\nCertificates Awarded\nCertificate: Certificate of Achievement - IGETC\nDate: 05/12/2024",
  ];
  const r = interpret(pages, "school", false);
  assert.equal(r.history.length, 2);
  assert.match(r.history[0].title, /Nursing Program Concentration/);
  assert.deepEqual(
    r.record.awards.map((a) => a.field),
    ["other", "healthcare", "other"],
  );
  const { degreeShown, evidenceChecks } = await import("../convex/evidence.ts");
  const docs = [
    {
      collegeId: "123456",
      target: { kind: "school", school: "Long Beach City College" },
      file: {
        name: "test.pdf",
        uploadedAt: 10,
        checkedKind: "school",
        reading: r,
      },
    },
  ];
  assert.equal(degreeShown(docs), true);
  const draft = {
    schools: [lbccId],
    pathways: [generic],
    responses: [{ program: generic, choices: ["degree", "certificate"] }],
  };
  const results = evidenceChecks(draft, docs);
  assert.equal(results[0].status, "found");
  assert.match(results[0].detail, /Health Sciences/);
  assert.equal(results[1].status, "award_other");
  r.record.awards = [];
  assert.equal(degreeShown(docs), false);
  assert.notEqual(evidenceChecks(draft, docs)[0].status, "found");
});
test("immediate local checks use the same transcript and provider rules as the server", async () => {
  const { evidenceChecks, confirmedProviders } =
    await import("../convex/evidence.ts");
  const draft = {
    schools: [lbccId],
    pathways: [generic],
    responses: [
      {
        program: generic,
        choices: ["course-0", "course-3", "degree"],
        sources: [
          { choice: "course-0", via: "external" },
          { choice: "course-3", via: "college", collegeId: "123456" },
        ],
      },
    ],
  };
  const first = unfamiliar(
    "Example University",
    "Degree: Bachelor of Science in Nursing",
  );
  const provider = "Example Extension";
  const reading = interpret(
    [
      "Certificate of Completion\nProvider: Example Extension\nCourse: Foundations of Care",
    ],
    "supplemental",
    false,
  );
  const docs = [
    {
      collegeId: "123456",
      target: { kind: "school", school: "Example University" },
      file: {
        name: "example.pdf",
        uploadedAt: 10,
        checkedKind: "school",
        reading: first,
      },
    },
    {
      target: { kind: "supplemental", label: "My training" },
      requirement: { program: generic, key: "course-0" },
      file: {
        name: "extra.pdf",
        uploadedAt: 11,
        checkedKind: "supplemental",
        reading,
      },
    },
  ];
  const match = [
    { collegeId: "123456", index: 0, title: "Developmental psychology" },
  ];
  const statuses = (status, issuer = provider) =>
    evidenceChecks(
      draft,
      docs,
      undefined,
      undefined,
      "healthcare",
      match,
      confirmedProviders({
        notes: [
          {
            status,
            completion: {
              provider: issuer,
              course: "Introduction to nursing",
              aliases: ["Foundations of Care"],
            },
          },
        ],
      }),
    ).map((r) => r.status);
  assert.deepEqual(statuses("pending"), ["review", "found", "found"]);
  assert.deepEqual(statuses("confirmed", "Elsewhere"), [
    "review",
    "found",
    "found",
  ]);
  assert.deepEqual(statuses("confirmed"), ["found", "found", "found"]);
  draft.responses[0].sources[1].collegeId = "123457";
  assert.equal(statuses("confirmed")[1], "missing");
});
test("conferral sections with single-digit dates and degree subtitles keep a healthcare award", () => {
  const r = interpret(
    [
      "Long Beach City College\nUnofficial Transcript\nDegrees Conferred\nDegree: Associate in Science-Nursing: Associate Degree (RN)\nDate Conferred: 5/4/2023\nCertificates Awarded\nCertificate: Medical Assisting\nDate Issued: 9/5/2023",
    ],
    "school",
    false,
  );
  assert.deepEqual(
    r.record.awards.map((a) => [a.level, a.field, a.date]),
    [
      ["AS", "healthcare", "2023-05-04"],
      ["certificate", "healthcare", "2023-09-05"],
    ],
  );
});

test("document names use complete declared pairs and distinguish unreadable holders", async () => {
  const { matchHolder } = await import("../convex/names.ts");
  const profile = {
    firstName: "Zoë",
    lastName: "Example",
    preferredFirstName: "Zee",
    otherNames: [
      { firstName: "Jordan", lastName: "O’Neil" },
      { firstName: "Lee", lastName: "De-Soto" },
    ],
  };
  for (const [name, result] of [
    ["Example, Zoe A.", "legal"],
    ["Zee Example", "preferred"],
    ["O'Neil, Jordan", "other"],
    ["LEE DeSoto", "other"],
    ["Jordan Example", "different"],
    ["Zee O'Neil", "different"],
    ["Z. Example", "different"],
    ["O'Neil, Lee", "different"],
    ["Long Example, Zoe", "different"],
    [undefined, "unknown"],
  ])
    assert.equal(matchHolder(profile, name), result, name);
});
