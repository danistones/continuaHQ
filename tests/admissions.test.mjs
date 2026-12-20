import test from "node:test";
import assert from "node:assert/strict";
import {
  mutate,
  seed,
  ready,
  required,
  countFiles,
} from "../src/data/model.ts";
const pass = { type: "grade", index: 3, grade: "B" },
  attach = { type: "attach", index: 1 },
  submit = { type: "submit", confirmed: true },
  id = "ADN-1042",
  start = { type: "start", id },
  approve = { type: "review", id, index: 0, approve: true, reason: "" },
  decision = { type: "decision", id, status: "Admitted" };
const run = (src, ...commands) => commands.reduce(mutate, src);
const prepared = () => run(seed(), pass, attach);
test("the draft blocks missing courses, missing files, a D and absent confirmation", () => {
  const db = seed();
  assert.equal(ready(db.records[0], db.program), false);
  for (const commands of [
    [submit],
    [pass, submit],
    [attach, submit],
    [{ ...pass, grade: "D" }, attach, submit],
    [pass, attach, { ...submit, confirmed: false }],
  ])
    assert.throws(() => run(db, ...commands));
  assert.equal(db.records[0].grades[3], "");
  assert.equal(countFiles(db.records[0]), 1);
});
test("valid draft submits, locks edits, and cannot be reviewed before starting", () => {
  const submitted = mutate(prepared(), submit);
  assert.equal(submitted.records[0].status, "Submitted");
  for (const c of [pass, submit, attach, approve, decision])
    assert.throws(() => mutate(submitted, c));
  assert.throws(() => run(submitted, start, approve, decision));
});
test("staff request, student correction, resubmission, review and decision", () => {
  const rejection = {
    ...approve,
    index: 1,
    approve: false,
    reason: "Missing page",
  };
  const returned = run(prepared(), submit, start, approve, rejection);
  assert.equal(returned.records[0].status, "Changes requested");
  assert.throws(() => mutate(returned, submit));
  assert.throws(() => mutate(returned, { ...attach, index: 0 }));
  const fixed = run(returned, attach, submit);
  assert.deepEqual(
    fixed.records[0].docs.map((d) => d.status),
    ["Approved", "Pending review"],
  );
  assert.equal(fixed.records[0].docs[1].version, 2);
  const final = run(fixed, start, { ...approve, index: 1 }, decision);
  assert.equal(final.records[0].status, "Admitted");
  assert.equal(final.records[0].history[0].title, "Decision released");
  assert.throws(() => mutate(final, decision));
  assert.equal(
    mutate(final, { type: "read" }).records[0].read,
    final.records[0].history[0].at,
  );
});
test("school changes apply to drafts and preserve the submitted policy", () => {
  const draft = prepared(),
    settings = {
      type: "program",
      config: { ...draft.program, psychology: true },
    };
  const db = mutate(draft, settings);
  assert.equal(required(db.records[0], db.program), 5);
  assert.throws(() => mutate(db, submit));
  assert.equal(run(db, { ...pass, index: 4 }, submit).records[0].required, 5);
  const submitted = run(draft, submit, settings);
  assert.equal(required(submitted.records[0], submitted.program), 4);
  assert.throws(() =>
    run(
      draft,
      { type: "program", config: { ...draft.program, open: false } },
      submit,
    ),
  );
});
test("capacity, dates, and decisions are guarded", () => {
  const db = prepared();
  assert.throws(() =>
    mutate(db, {
      type: "program",
      config: { ...db.program, review: db.program.decision },
    }),
  );
  const cap = run(
    db,
    { type: "program", config: { ...db.program, seats: 1 } },
    submit,
    start,
    approve,
    { ...approve, index: 1 },
  );
  assert.throws(() => mutate(cap, decision));
  for (const status of ["Waitlisted", "Not admitted"])
    assert.equal(
      mutate(cap, { ...decision, status }).records[0].status,
      status,
    );
});
test("independent tasks and reset leave no changes to other applicants", () => {
  const db = seed();
  const t = mutate(db, {
    type: "task",
    title: "Review rubric",
    due: "2027-01-13",
  });
  const id = t.tasks[0].id;
  assert.equal(mutate(t, { type: "toggleTask", id }).tasks[0].done, true);
  assert.deepEqual(mutate(t, { type: "deleteTask", id }), db);
  assert.equal(mutate(t, { type: "reset" }).tasks.length, 3);
  assert.deepEqual(t.records, db.records);
});
test("invalid academic edits do not enter the applicant record", () => {
  const db = seed();
  assert.throws(() =>
    mutate(db, {
      type: "academic",
      college: db.records[0].college,
      gpa: "6.0",
    }),
  );
  assert.throws(() => mutate(db, { type: "grade", grade: "Z", index: 1 }));
  const fixed = mutate(db, {
    type: "academic",
    college: db.records[0].college,
    gpa: "3.8",
  });
  assert.equal(fixed.records[0].gpa, "3.80");
});
