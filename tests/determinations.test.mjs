import test from "node:test";
import assert from "node:assert/strict";
import { evidenceFixture } from "./evidenceFixture.mjs";
import { api } from "../convex/_generated/api.js";
import { identity } from "../convex/courseDeterminations.ts";
import {
  saveCheckIn,
  readCheckIn,
  clearCheckIn,
  checkInKey,
} from "../src/sessions/checkInDraft.ts";
test("QR draft follows one sign-in, event and student revision through reload and clears safely", async (t) => {
  const cache = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (k) => cache.get(k),
      removeItem: (k) => cache.delete(k),
      setItem: (k, v) => cache.set(k, v),
    },
  });
  t.after(() => delete globalThis.sessionStorage);
  const key = await checkInKey("login-one", "event-one");
  const draft = {
    firstName: "Sam",
    lastName: "Example",
    phone: "5551234567",
    cohort: "first",
    programId: "one",
    expires: Date.now() + 60000,
    revision: 2,
  };
  saveCheckIn(key, draft);
  assert.deepEqual(
    readCheckIn(await checkInKey("login-one", "event-one"), 2),
    draft,
  );
  assert.equal(
    readCheckIn(await checkInKey("login-two", "event-one"), 2),
    undefined,
  );
  assert.equal(
    readCheckIn(await checkInKey("login-one", "event-two"), 2),
    undefined,
  );
  assert.equal(readCheckIn(key, 3), undefined);
  saveCheckIn(key, draft);
  clearCheckIn(key);
  assert.equal(cache.size, 0);
  saveCheckIn(key, { ...draft, expires: Date.now() - 1 });
  assert.equal(cache.size, 0);
  cache.set(key, "broken");
  assert.equal(readCheckIn(key, 2), undefined);
  delete globalThis.sessionStorage;
  saveCheckIn(key, draft);
  assert.equal(readCheckIn(key, 2), undefined);
});
test("resolve and reopen link to an exact highlighted region across uploads without affecting file decisions or points", async (t) => {
  const f = await evidenceFixture(t);
  let d = await f.review();
  const [file, other] = d.files.filter((x) => x.available);
  const { key } = file;
  await f.event(d, {
    key,
    action: "comment",
    message: "Internal only",
    area: { page: 1, top: 0.2, left: 0.3, width: 0.4, height: 0.05 },
  });
  d = await f.review();
  const noteRevision = d.revision;
  const outstanding = async (client) =>
    (await f.pool(client)).find((r) => r.id === f.target.row)?.outstandingNotes;
  assert.equal(await outstanding(f.staff), 1);
  assert(!(await outstanding(f.clients[0])));
  const event = { key, noteRevision, action: "resolve" };
  await assert.rejects(f.event(d, { ...event, key: other.key }));
  await assert.rejects(f.event(d, event, f.clients[0]));
  await assert.rejects(f.event(d, { ...event, message: "invalid" }));
  await f.event(d, event);
  const after = await f.review();
  assert.equal(await outstanding(f.staff), 0);
  assert.equal(
    after.files.find((x) => x.key === key).notes[0].resolved.by,
    "Maya Chen",
  );
  assert.equal(after.history[0].document.noteRevision, noteRevision);
  assert.equal((await f.student())[0].reviewedAt, undefined);
  await assert.rejects(f.event(after, event));
  await f.event(after, { key, action: "approve" });
  const latest = await f.review();
  await f.event(latest, { ...event, action: "reopenNote" });
  const final = await f.review();
  const result = final.files.find((x) => x.key === key);
  assert.equal(result.notes[0].resolved, undefined);
  assert.equal(result.decision.action, "approve");
  assert.equal(final.history.length, 4);
  const feedback = await f.student();
  assert.equal(feedback[0].documents[0].decision, "approve");
  assert.equal(feedback[0].points.documented, d.points.documented);
  assert(!JSON.stringify(feedback).includes("Internal only"));
});
test("a specific science determination recalculates staff, student and pool, withdraw restores, private rationale stays private", async (t) => {
  const f = await evidenceFixture(t),
    d = await f.review();
  const index = d.selection.science[0];
  const input = {
    action: "deny",
    index,
    target: "science-anatomy",
    basis: "Staff rationale",
    publish: false,
  };
  await assert.rejects(f.determine(d, { ...input, publish: true }));
  await assert.rejects(f.determine(d, { ...input, target: "english" }));
  await assert.rejects(f.determine(d, input, f.clients[0]));
  await assert.rejects(f.determine(d, input, f.first));
  await f.determine(d, input);
  const next = await f.review();
  const [student] = await f.student();
  assert(next.points.documented < d.points.documented);
  assert.equal(student.points.documented, next.points.documented);
  assert.equal(student.courseDecisions[0].confirmed, false);
  assert(!JSON.stringify(student).includes(input.basis));
  assert.equal(
    (await f.pool(f.staff)).find((r) => r.id === f.target.row).score.documented,
    next.points.documented,
  );
  await assert.rejects(f.determine(d, input));
  await f.determine(next, { ...input, action: "withdraw" });
  assert.equal((await f.review()).points.documented, d.points.documented);
  assert.deepEqual((await f.student())[0].courseDecisions, []);
});
test("only a verified exact precedent can be reused on another profile. Retirement preserves past decisions", async (t) => {
  const f = await evidenceFixture(t),
    d = await f.review();
  const index = d.selection.science[0],
    c = d.courses[index];
  const input = {
    action: "confirm",
    index,
    target: "science-anatomy",
    publish: true,
    basis: "Catalog review",
  };
  await assert.rejects(f.determine(d, input, f.clients[2]));
  await f.determine(d, input);
  const current = await f.review();
  const saved = current.matching.rows.find((r) => r.index === index).saved;
  const rules = await f.db.run((ctx) =>
    ctx.db.query("courseEquivalencies").collect(),
  );
  assert.equal(rules.length, 1);
  assert(!JSON.stringify(rules).includes("Catalog review"));
  assert(!JSON.stringify(rules).includes(f.id));
  for (const delta of [
    { units: 2 },
    { code: "ANATOMY 1X" },
    { title: "other" },
    { school: "Other campus" },
    { quarter: true },
  ])
    assert.notEqual(
      identity(c, "123456"),
      identity({ ...c, ...delta }, "123456"),
    );
  assert.notEqual(identity(c, "123456"), identity(c, "999999"));
  assert.equal(identity({ ...c, manual: true }, "123456"), "");
  await f.db.run(async (ctx) => {
    const other = (await ctx.db.query("students").collect()).find(
      (s) => s._id !== f.id,
    );
    await ctx.db.patch(other._id, {
      lastName: "Second",
      sciencePicks: f.picks,
      contactConsentAt: 1,
    });
    const { _id, _creationTime, ...copy } = await ctx.db.get(f.fileId);
    copy.file.reading.holder = "Second, Alex";
    await ctx.db.insert("transcripts", { ...copy, studentId: other._id });
  });
  await f.backfill();
  await f.second.mutation(api.records.setShared, {
    programId: f.programId,
    enabled: true,
  });
  await f.second.mutation(api.records.acknowledgeAccess, {
    programId: f.programId,
    recordNotice: 2,
  });
  const second = (await f.pool(f.staff)).find((r) => r.name === "Alex Second");
  const args = { programId: f.programId, row: second.id };
  const read = () => f.staff.query(api.applicantReview.profile, args);
  const candidate = await read();
  const row = candidate.matching.rows.find((r) => r.saved);
  assert.equal(row.saved.reference, saved.reference);
  assert.equal(row.current, undefined);
  const reuse = {
    ...args,
    revision: candidate.revision,
    version: candidate.version,
    input: {
      action: "reuse",
      index: row.index,
      target: input.target,
      publish: false,
      expected: saved.reference,
    },
  };
  await f.clients[2].mutation(api.applicantReview.determineCourse, reuse);
  assert.equal((await read()).history[0].determination.action, "reuse");
  await f.determine(current, {
    ...input,
    action: "retire",
    publish: false,
    expected: saved.reference,
  });
  const later = await read();
  assert.equal(
    later.matching.rows.find((r) => r.index === row.index).saved,
    undefined,
  );
  assert.equal(
    later.matching.rows.find((r) => r.index === row.index).current.action,
    "reuse",
  );
  await assert.rejects(
    f.staff.mutation(api.applicantReview.determineCourse, {
      ...reuse,
      revision: later.revision,
    }),
  );
});
test("release audit compares current picks with exact transcript rows and explicit award sources", async (t) => {
  const { internal } = await import("../convex/_generated/api.js");
  const f = await evidenceFixture(t);
  const audit = () =>
    f.db.query(internal.applicantReview.selectionAudit, { cursor: null });
  const { stats } = await audit();
  assert.deepEqual(
    [stats.picks, stats.verified, stats.mismatches, stats.degreeFiles],
    [2, 2, 0, 1],
  );
  const [one, two] = f.picks;
  await f.db.run((ctx) =>
    ctx.db.patch(f.id, { sciencePicks: [{ ...one, release: "expired" }, two] }),
  );
  assert.equal((await audit()).stats.stale, 1);
});
test("starting a draft keeps both named-cohort picks, evidence and scores across the profile, pool and student record", async (t) => {
  const { internal } = await import("../convex/_generated/api.js");
  const f = await evidenceFixture(t);
  const program = f.picks[0].program;
  const cohort = "Intake A";
  await f.db.run((ctx) =>
    ctx.db.patch(f.id, { cohorts: [{ program, name: cohort }] }),
  );
  const rule = (await f.profile()).programRules.find((p) => p.id === program);
  assert.equal(rule.cohort, cohort);
  const release = JSON.stringify([cohort, rule.revision, rule.digest]);
  await f.db.run((ctx) =>
    ctx.db.patch(f.id, {
      sciencePicks: f.picks.map((p) => ({ ...p, release })),
    }),
  );
  const read = async () => {
    const item = (await f.pool(f.staff)).find((r) => r.name === "Alex Example");
    const d = await f.staff.query(api.applicantReview.profile, {
      programId: f.programId,
      row: item.id,
    });
    const [student] = await f.student();
    const { stats } = await f.db.query(
      internal.applicantReview.selectionAudit,
      { cursor: null },
    );
    assert.deepEqual(
      [stats.verified, stats.stale, stats.mismatches],
      [2, 0, 0],
    );
    assert.equal(d.selection.science.length, 2);
    assert.equal(
      student.gpas.find((g) => g.scope === "science").courses.length,
      2,
    );
    assert.equal(student.points.documented, d.points.documented);
    assert.equal(item.score.documented, d.points.documented);
    return [
      d.version,
      d.selection.science,
      d.scienceSources,
      d.points.documented,
    ];
  };
  const before = await read();
  await f.saveDraft(0, 1);
  assert.deepEqual(await read(), before);
  // An unrelated cohort still cannot reuse these selections.
  const wrong = JSON.stringify(["Intake B", rule.revision, rule.digest]);
  await f.db.run((ctx) =>
    ctx.db.patch(f.id, {
      sciencePicks: f.picks.map((p) => ({ ...p, release: wrong })),
    }),
  );
  const { stats } = await f.db.query(internal.applicantReview.selectionAudit, {
    cursor: null,
  });
  assert.deepEqual(
    [stats.verified, stats.stale, stats.changedRelease],
    [0, 2, 2],
  );
});
test("practice suggestions remain separate from live, sibling programs and revised cohorts", async (t) => {
  const { latestMatch } = await import("../convex/courseDeterminations.ts");
  const f = await evidenceFixture(t);
  const {
    workspaces: [scope],
  } = await f.staff.query(api.portals.session, {});
  await f.db.run(async (ctx) => {
    const member = await ctx.db.get(scope.membershipId);
    await ctx.db.patch(member.userId, { tester: true });
    await ctx.db.patch((await ctx.db.get(f.id)).userId, { tester: true });
  });
  const d = await f.review();
  assert.equal(d.matching.practice, true);
  const index = d.selection.science[0];
  await f.determine(d, {
    index,
    action: "confirm",
    publish: true,
    target: "science-anatomy",
    basis: "Synthetic catalog check",
  });
  const { release, rows } = d.matching;
  const code = rows.find((r) => r.index === index).identity;
  const rowsFor = (program, practice, key) =>
    f.db.run((ctx) => latestMatch(ctx, program, practice, key, code));
  assert.equal((await rowsFor(f.programId, true, release)).active, true);
  assert.equal(await rowsFor(f.programId, false, release), null);
  assert.equal(await rowsFor(f.programId, true, release + "-new"), null);
  assert.equal(await rowsFor(f.sibling, true, release), null);
});
test("historical note counts do not affect profile visibility or searches", async () => {
  const { filterPool, initial } = await import("../src/staff/model.ts");
  const rows = [
    { name: "One", outstandingNotes: 1 },
    { name: "Two", outstandingNotes: 0 },
    { name: "Three", outstandingNotes: 2 },
    { name: "Four" },
  ];
  const filter = (q) =>
    filterPool(
      rows,
      { ...initial, corrections: "open", query: q },
      null,
      false,
    );
  assert.equal("corrections" in initial, false);
  assert.deepEqual(filter(""), rows);
  assert.deepEqual(filter("th"), [rows[2]]);
  rows[2].outstandingNotes = 0;
  assert.deepEqual(filter("th"), [rows[2]]);
});
