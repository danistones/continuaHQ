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
  assert.equal(state("income", "Foster youth verification by court"), "wrong");
  assert.equal(state("income", "FAFSA Submission Summary"), "matched");
  assert.equal(state("income", "Personal letter"), "review");
  assert.equal(state("science-anatomy", "Course equivalency"), "review");
});
