import test from "node:test";
import assert from "node:assert/strict";
import { dictionary } from "../program-review/dictionary.mjs";
import schema, { catalogTables } from "../program-review/tables.ts";
import { compareCourse } from "../program-review/comparison.ts";
import { extract } from "../program-review/draft.ts";
import { ofKind } from "../program-review/model.ts";

const science = {
  title: "Anatomy",
  value: {
    kind: "course",
    options: [{ code: "ANATOMY 1", relation: "listed" }],
    grade: "C",
    years: 5,
    lab: "inPerson",
    restrictions: [],
    rule: "all",
    transfer: "College review needed.",
  },
};
const attempt = {
  code: "ANATOMY 1",
  origin: "home",
  grade: "A",
  completed: "2025-05-20",
  inPersonLab: true,
};
const close = "2027-02-12";
test("course planning refuses to guess unresolved, missing or incomplete matches", () => {
  assert.equal(compareCourse(science, attempt, close).state, "Looks aligned");
  assert.equal(compareCourse(science, undefined, close).state, "Missing");
  assert.equal(
    compareCourse({ ...science, issue: "held" }, attempt, close).state,
    "Review",
  );
  assert.equal(compareCourse(science, attempt, undefined).state, "Review");
  for (const changed of [
    { grade: "D" },
    { grade: "P" },
    { inPersonLab: false },
    { inPersonLab: undefined },
    { completed: "2022-02-12" },
    { completed: "2024-02-31" },
    { completed: "2027-02-13" },
    { code: "BIOL 1" },
    { origin: "transfer" },
  ])
    assert.equal(
      compareCourse(science, { ...attempt, ...changed }, close).state,
      "Review",
    );
  for (const rule of [
    { options: [...science.value.options, { code: "ANATOMY 2" }] },
    { restrictions: ["Extra review required."] },
    { options: [{ ...science.value.options[0], minUnits: 5 }] },
  ])
    assert.equal(
      compareCourse(
        { ...science, value: { ...science.value, ...rule } },
        attempt,
        close,
      ).state,
      "Review",
    );
});
test("recommended courses require area evidence, transfer decisions stay with the program", () => {
  const entry = {
    title: "Math",
    value: {
      ...science.value,
      area: "Area 2",
      lab: "none",
      rule: "area",
      options: [{ code: "STAT 1", relation: "recommended" }],
    },
  };
  const stats = { ...attempt, code: "STAT 1" };
  assert.equal(compareCourse(entry, stats, close).state, "Review");
  assert.equal(
    compareCourse(entry, { ...stats, confirmedArea: "Area 2" }, close).state,
    "Looks aligned",
  );
  assert.equal(
    compareCourse(
      entry,
      { ...stats, origin: "transfer", confirmedArea: "Area 2" },
      close,
    ).state,
    "Review",
  );
});
test("the field map documents the live validators, nested fields, relationships, formats and indexes", () => {
  const tables = dictionary();
  assert.deepEqual(
    tables.map((t) => t.name).sort(),
    Object.keys(schema.tables).sort(),
  );
  for (const t of tables) {
    assert.equal(t.local, t.name in catalogTables);
    const table = schema.tables[t.name];
    assert.deepEqual(
      t.rows.filter((r) => !r.name.includes(".")).map((f) => f.name),
      Object.keys(table.validator.json.value),
    );
    assert.deepEqual(
      t.indexes.map((i) => i.columns),
      table.indexes.map((i) => i.fields),
    );
    for (const f of [...t.rows, ...t.variants.flatMap((v) => v.rows)]) {
      assert.ok(f.usage.trim() && f.type.length);
      if (f.target && f.target !== "_storage")
        assert.ok(schema.tables[f.target]);
    }
  }
  const formats = tables.find((t) => t.name === "programEntries").variants;
  assert.equal(formats.length, 9);
  const field = (kind, key) =>
    formats.find((v) => v.kind === kind).rows.find((f) => f.name === key);
  assert.ok(field("factor", "bands[].points"));
  assert.ok(field("course", "options[].relation"));
  assert.ok(field("condition", "applicability").optional);
  assert.ok(
    tables
      .find((t) => t.name === "students")
      .rows.find((f) => f.name === "physical.unit").optional,
  );
});
test("required attendance and conditional records need independently captured evidence", () => {
  const docs = {
    sessions:
      "Attendance is required in order to apply. Valid for 1 calendar year January to December. Information Session Dates",
    portal:
      "Applicants without an Associate Degree. If applicable, attach your Life Science Equivalency Form and proficiency of languages. Unofficial transcripts from all colleges.",
  };
  const baseline = Object.fromEntries(
    Object.keys(docs).map((key) => [
      key,
      { url: "https://college.example/" + key, hash: key },
    ]),
  );
  const inputs = Object.entries(docs).map(([key, text]) => ({
    key,
    text,
    ...baseline[key],
    kind: "html",
    rawHash: key,
    capturedAt: "2026-12-20T02:00:00Z",
  }));
  const read = (list) =>
    ofKind(extract(list, baseline).program.paths[0], "condition");
  const entries = read(inputs);
  const status = (key) =>
    entries.find((e) => e.key === key)?.value.applicability;
  assert.equal(status("attendance"), "required");
  assert.equal(status("files"), "required");
  assert.equal(status("school"), "conditional");
  assert.equal(status("support"), "conditional");
  assert.equal(
    read([{ ...inputs[0], hash: "changed" }, inputs[1]]).some(
      (e) => e.key === "attendance",
    ),
    false,
  );
});
