import assert from "node:assert/strict";
import test from "node:test";
import { exampleProfile, exampleSave } from "../src/demo/reviewFixture.ts";
import {
  average,
  selectionEdits,
  includedCourses,
  historyChanges,
  countSummary,
  documentSupport,
  reviewNames,
  submittedRecord,
} from "../convex/reviewModel.ts";
import { filesFor, guide } from "../src/demo/scenario.ts";
import { courseList } from "../src/staff/reviewCourses.ts";
import { zipPacket } from "../src/staff/packet.ts";

test("confirmation pages and history only contain changed attempts within each GPA", () => {
  const data = exampleProfile();
  const previous = data.baseline;
  const selected = { ...previous, science: [...previous.science, 4] };
  const snapshot = (s, revision, version = data.version) => ({
    ...s,
    revision,
    version,
    included: includedCourses(data, s),
    values: ["science", "relevant"].map((k) => average(data, k, s[k]).value),
  });
  const first = snapshot(selected, 1);
  const one = historyChanges(data, first);
  assert.deepEqual(one.added, [first.included[3]]);
  assert.deepEqual(one.removed, []);
  assert.deepEqual(selectionEdits(previous, selected), [
    { scope: "science", index: 4, added: true },
  ]);
  const past = snapshot(selected, 2, "past");
  const change = historyChanges(data, snapshot(previous, 3, "past"), past);
  assert.deepEqual(change.removed, one.added);
  assert.deepEqual(change.added, []);
  assert.deepEqual(historyChanges(data, past), {});
  assert.deepEqual(
    historyChanges(data, snapshot(previous, 4, "past"), past),
    {},
  );
  assert.deepEqual(historyChanges(data, snapshot(previous, 1, "past")), {});
  assert.deepEqual(historyChanges(data, { ...past, ...one }), one);
  const all = data.courses.map((_, i) => i);
  const edits = selectionEdits(
    { science: [], relevant: [] },
    { science: all.slice(0, 3), relevant: all.slice(3) },
  );
  assert.equal(edits.length, 10);
  assert.deepEqual(
    [0, 3, 6, 9].map((i) => edits.slice(i, i + 3).length),
    [3, 3, 3, 1],
  );
  assert.ok(edits.every((e, i) => e.index === i && e.added));
});

test("the profile shows each graded attempt, separate science and suggested GPAs, TEAS and file evidence", () => {
  const d = exampleProfile();
  assert.equal(d.courses.length, 10);
  assert.equal(d.courses.filter((c) => c.status === "In progress").length, 2);
  assert.equal(d.courses.filter((c) => c.links.length).length, 5);
  assert.equal(d.exam.score, 88);
  assert.equal(d.overall, 3.6);
  assert.deepEqual(d.selection.science, [0, 1, 2]);
  assert.deepEqual(d.selection.relevant, [0, 1, 2, 3, 4]);
  assert.equal(d.uncertain, true);
  assert.equal(average(d, "science", d.selection.science).value, 44 / 12);
  assert.equal(average(d, "relevant", d.selection.relevant).value, 3.6);
  assert.equal(
    d.points.rows.find((r) => r.key === "points-science").facts[0].index,
    0,
  );
  assert.equal(
    d.points.rows.find((r) => r.key === "points-teas").facts[0].index,
    1,
  );
  const selected = { science: [0, 1, 2, 4], relevant: [0, 2, 3, 4] };
  const reviewed = exampleProfile(
    false,
    exampleSave(d, selected, "Synthetic test"),
  );
  assert.deepEqual(reviewed.history[0].values, [3.5, 3.75]);
  assert.equal(reviewed.history[0].reviewer, "Maya Chen");
  assert.equal(reviewed.history[0].role, "program_director");
  assert.deepEqual(reviewed.history[0].before, [44 / 12, 3.6]);
  assert.match(reviewed.history[0].added[0], /^Science · /);
  assert.match(reviewed.history[0].removed[0], /^Relevant · /);
  assert.equal(reviewed.history[0].included.length, 8);
  assert.equal(average(d, "science", selected.science).band.points, 20);
  assert.deepEqual(reviewed.points, d.points);
  assert.deepEqual(reviewed.courses, d.courses);
  assert.equal(average(d, "science", []).value, null);
  const pending = average(d, "science", [0, 5]);
  assert.equal(pending.pending, 1);
  assert.equal(pending.counted, 1);
  assert.equal(pending.value, average(d, "science", [0]).value);
  const chosen = { science: [0, 5], relevant: [5] };
  const saved = exampleProfile(
    false,
    exampleSave(d, chosen, "Synthetic selection"),
  );
  assert.deepEqual(saved.selection, chosen);
  assert.deepEqual(saved.history[0].values, [pending.value, null]);
  const supports = documentSupport(d);
  assert.ok(supports[0].includes("Science GPA"));
  assert.ok(supports[0].includes("Course history"));
  assert.ok(supports[1].includes("TEAS score"));
  // The published scoring trace still references this transcript even if
  // staff exclude it from the separately calculated review GPA.
  assert.ok(documentSupport(d, chosen)[0].includes("Relevant coursework GPA"));
  assert.ok(
    !documentSupport({ ...d, points: null }, chosen)[0].includes(
      "Relevant coursework GPA",
    ),
  );
  for (const bad of [[1, 1], [-1], [2.5], [99]])
    assert.throws(() => average(d, "science", bad));
});
test("review applies the configured unit weighting and precision, preserving zeroes", () => {
  const d = structuredClone(exampleProfile());
  d.courses[0].weight = 2;
  d.courses[1].value = 0;
  d.rules.science.precision = "truncate";
  assert.equal(average(d, "science", [0, 1]).value, 1.33);
  d.rules.science.weighting = "equal";
  assert.equal(average(d, "science", [0, 1]).value, 2);
  assert.equal(average(d, "science", [1]).value, 0);
});
test("the download packet uses the current name, strips unsafe characters and handles duplicate and long Unicode names", async () => {
  const target = { kind: "school", school: "University / A" };
  const record = {
    documents: [
      target,
      target,
      { kind: "supplemental", label: "ä".repeat(240) },
      { kind: "supplemental", label: "ä".repeat(240) },
    ].map((target, i) => ({
      target,
      uploadedAt: i + 1,
      items: [],
      readable: true,
    })),
    syllabi: [],
  };
  const { files, archive } = reviewNames(
    { firstName: "Alex", lastName: "Müller" },
    record,
  );
  assert.equal(archive, "Müller, A - Application documents.zip");
  assert.equal(files[1].name, "Müller, A - Transcript - University A (2).pdf");
  assert.equal(new Set(files.map((f) => f.name)).size, 4);
  assert.ok(files.every((f) => Buffer.byteLength(f.name) <= 255));
  const read = async (i) => new TextEncoder().encode("%PDF-" + i).buffer;
  const zip = await zipPacket(files, read);
  const bytes = Buffer.from(await zip.arrayBuffer());
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), 4);
  for (const f of files) assert.ok(bytes.includes(Buffer.from(f.name)));
  await assert.rejects(zipPacket([{ name: "../a.pdf" }], read));
  await assert.rejects(zipPacket([files[0], files[0]], read));
  await assert.rejects(
    zipPacket(files, async (i) => {
      if (i === 1) throw Error("Revoked");
      return read(i);
    }),
    /Revoked/,
  );
});

test("repeated or pending attempts require review and an incomplete transcript is disclosed", () => {
  const reading = structuredClone(filesFor(false)[0].reading);
  const a = reading.record.courses[0];
  delete reading.record.total;
  reading.record.courses.push({ ...a, term: "Fall 2025", grade: "C" });
  reading.record.courses.push({ ...a, code: "CHEM 1", grade: "IP" });
  const data = submittedRecord(
    { firstName: "Alex", lastName: "Example" },
    [
      {
        key: "sample",
        target: { kind: "school", school: "Long Beach City College" },
        reading,
        uploadedAt: 1,
      },
    ],
    { path: guide.program.paths[0], catalog: guide.catalog },
    null,
    [],
    new Date("2026-11-05T12:00:00Z"),
  );
  assert.ok(data.incomplete);
  const repeated = data.courses.flatMap((c, i) =>
    c.code === a.code ? [i] : [],
  );
  assert.equal(repeated.length, 2);
  for (const i of repeated) {
    assert.ok(data.courses[i].attempt);
    assert.ok(!data.baseline.science.includes(i));
    assert.ok(!data.baseline.relevant.includes(i));
  }
  const pending = data.courses.findIndex((c) => c.code === "CHEM 1");
  assert.equal(data.courses[pending].status, "In progress");
  assert.equal(average(data, "science", [pending]).value, null);
  assert.equal(
    average(data, "science", [repeated[0]]).value,
    data.courses[repeated[0]].grade === "A" ? 4 : 2,
  );
});

test("attendance sorting, filters and Continua ID search compose without treating missing dates as recent", async () => {
  const { initial, filterPool } = await import("../src/staff/model.ts");
  const rows = [
    { name: "A", attendedOn: null },
    {
      name: "B",
      attendedOn: "2026-04-01",
      continuaId: "C-DEMO-0000-0000-0002",
    },
    { name: "C", attendedOn: "2026-05-31" },
  ];
  const filter = (patch) =>
    filterPool(rows, { ...initial, ...patch }, "attendedOn", true).map(
      (r) => r.name,
    );
  assert.deepEqual(filter({}), ["C", "B", "A"]);
  assert.deepEqual(
    filter({ attendance: "attended", query: "c demo 0000 0000 0002" }),
    ["B"],
  );
  assert.deepEqual(filter({ attendance: "absent" }), ["A"]);
  assert.deepEqual(filter({ attendance: "absent", query: "B" }), []);
});

test("document filters use rubric sections in order and keep evidence linked by original index", async () => {
  const { documentSections } = await import("../convex/reviewModel.ts");
  const d = exampleProfile(true);
  const all = documentSections(d);
  assert.deepEqual(
    all.map((s) => s.title),
    d.points.rows.map((s) => s.title),
  );
  const files = (key) => [...all.find((s) => s.key === key).files];
  assert.deepEqual(files("points-science"), [0]);
  assert.deepEqual(files("points-overall"), [0]);
  assert.deepEqual(files("points-degree"), []); // Checked without an award.
  assert.deepEqual(files("points-teas"), [1]);
  assert.deepEqual(files("points-hours"), [2]);
  assert.deepEqual(files("points-language"), []);
  assert.ok(
    !all.some((s) => /Human Anatomy|Course history|· Review/.test(s.title)),
  );
  const saved = [{ key: "points-teas", title: "Cohort exam" }];
  const scoped = documentSections({ ...d, sections: saved, points: null });
  assert.deepEqual(scoped, [{ ...saved[0], files: new Set([1]) }]);
});

test("review counts a quarter-system B+ at its program weight and shows excluded selections separately", () => {
  const source = (kind, grade, school) => ({
    target: { kind: "school", school },
    key: school,
    uploadedAt: 1,
    reading: {
      method: "text",
      pages: 1,
      clues: [],
      issuer: school,
      record: {
        kind,
        unitSystem: kind === "ucla" ? "quarter" : "semester",
        courses: [
          {
            campus: school,
            code: kind === "lbcc" ? "ANATOMY 1" : "EXAMPLE 2",
            term: "Fall 2024",
            units: 4,
            page: 1,
            grade,
          },
        ],
      },
    },
  });
  const build = (grade, scale) =>
    submittedRecord(
      { firstName: "Example", lastName: "Applicant" },
      [
        source("lbcc", "A", "Long Beach City College"),
        source("ucla", grade, "Example University"),
      ],
      { path: guide.program.paths[0], catalog: guide.catalog },
      null,
      [],
      new Date("2026-12-27"),
      scale,
    );
  const profile = build("B+");
  const a = profile.courses.findIndex((c) => c.grade === "A");
  for (const scope of ["science", "relevant"]) {
    const before = average(profile, scope, [a]);
    const after = average(profile, scope, [0, 1]);
    assert.equal(before.value, 4);
    assert.equal(countSummary(before), "1 course counted");
    assert.equal(countSummary(after), "2 courses counted");
    assert.equal(after.value.toFixed(2), "3.72");
    assert.equal(after.weight.toFixed(4), "6.6667");
    if (scope === "science") assert.equal(after.band.points, 25);
    const pass = average(build("P"), scope, [0, 1]);
    assert.equal(countSummary(pass), "1 course counted · 1 excluded");
    assert.equal(pass.value, 4);
    assert.equal(average(build("A−"), scope, [0, 1]).value.toFixed(2), "3.88");
    const scale = guide.catalog.guidance.scoring.gradeScale.map((g) =>
      g.grade === "B+" ? { ...g, points: 3 } : g,
    );
    assert.equal(
      average(build("B+", scale), scope, [0, 1]).value.toFixed(2),
      "3.60",
    );
  }
});

test("course status counts span pages, preserve source indices, sort terms and count both attempts", () => {
  const d = exampleProfile();
  const all = d.courses.map((c, i) => ({
    c: { ...c, attempt: i < 2 ? i + 1 : null },
    i,
  }));
  const { rows, statusOptions } = courseList(all, "All statuses", "newest");
  assert.equal(rows.length, 10);
  assert.equal(rows[0].c.term, "Fall 2026");
  assert.equal(rows.at(-1).c.status, "Planned");
  assert.ok(statusOptions.some((o) => o.label === "Self-reported (5)"));
  assert.ok(statusOptions.some((o) => o.label === "Multiple attempts (2)"));
  assert.ok(statusOptions.some((o) => o.label === "All statuses (10)"));
  const repeated = courseList(all, "Multiple attempts", "oldest").rows;
  assert.deepEqual(repeated.map((r) => r.i).sort(), [0, 1]);
  assert.equal(courseList(all, "Self-reported", "newest").rows.length, 5);
  const selected = all.slice(0, 3).map((r, i) => ({
    ...r,
    c: { ...r.c, term: ["Fall 2025", "Unknown", "Spring 2025"][i] },
  }));
  assert.deepEqual(
    courseList(selected, "All statuses", "oldest").rows.map((r) => r.i),
    [2, 0, 1],
  );
  assert.deepEqual(
    courseList(selected, "All statuses", "newest").rows.map((r) => r.i),
    [0, 2, 1],
  );
});
