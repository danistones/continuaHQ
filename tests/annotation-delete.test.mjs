import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { reviewPdf } from "../src/staff/reviewPdf.ts";
import { evidenceFixture } from "./evidenceFixture.mjs";
test("standalone highlights and comments support timed deletion, undo and durable redaction", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1800000000000 });
  const f = await evidenceFixture(t);
  const one = await f.review();
  const [doc, other] = one.files.filter((x) => x.available);
  const key = doc.key;
  const file = (d) => d.files.find((x) => x.key === key);
  const tick = async (ms) => {
    t.mock.timers.tick(ms);
    await f.db.finishInProgressScheduledFunctions();
  };
  const student = await f.student();
  const area = { left: 0.2, top: 0.1, width: 0.5, height: 0.05, page: 1 };
  const event = async (action, args = {}) =>
    f.event(await f.review(), { key, action, ...args });
  for (const action of ["highlight", "redacted", "deleted", "comment"])
    await assert.rejects(event(action));
  await event("highlight", { area });
  const saved = await f.review(),
    h = saved.revision;
  assert.deepEqual(file(saved).notes[0].area, area);
  assert.equal(file(saved).notes[0].message, "");
  assert.equal(file(saved).decision, undefined);
  const original = await f.pdf(key, "original");
  const annotated = await reviewPdf(await f.pdf(key, "annotated"), file(saved));
  assert.equal((await PDFDocument.load(annotated)).getPageCount(), 2);
  assert.equal((await PDFDocument.load(original)).getPageCount(), 1);
  assert.deepEqual(await f.pdf(key, "original"), original);
  await event("resizeHighlight", {
    area: { ...area, width: 0.67 },
    noteRevision: h,
  });
  await event("comment", { message: "Draft comment to erase" });
  const active = await f.review(),
    c = active.revision;
  const remove = { key, action: "deleteAnnotation", noteRevision: h };
  await assert.rejects(f.event(active, remove, f.clients[0]));
  await assert.rejects(f.event(active, { ...remove, key: other.key }));
  await assert.rejects(f.event(active, { ...remove, action: "cancelDelete" }));
  await f.event(active, remove);
  const hidden = await f.review();
  assert.equal(file(hidden).notes.length, 1);
  assert.equal(file(hidden).pendingDeletes[0].revision, h);
  assert(
    Math.abs(file(hidden).pendingDeletes[0].expiresAt - Date.now() - 90000) <
      30,
  );
  assert(!file(hidden).activity.some((a) => a.noteRevision === h));
  assert(!hidden.history.some((r) => r.revision === h));
  await assert.rejects(event("resolve", { noteRevision: h }));
  await tick(44000);
  await event("cancelDelete", { noteRevision: h });
  const restored = await f.review();
  assert.equal(file(restored).notes[1].area.width, 0.67);
  await event("deleteAnnotation", { noteRevision: h });
  await event("deleteAnnotation", { noteRevision: c });
  assert(!JSON.stringify(await f.review()).includes("Draft comment to erase"));
  await tick(46000);
  const pending = await f.review();
  assert.equal(file(pending).pendingDeletes.length, 2);
  await tick(44100);
  const end = await f.review();
  assert.deepEqual(file(end).pendingDeletes, []);
  assert.deepEqual(file(end).notes, []);
  assert.equal(
    file(end).activity.filter((a) => a.action === "deleted").length,
    2,
  );
  await assert.rejects(event("cancelDelete", { noteRevision: c }));
  const raw = await f.db.run((ctx) =>
    ctx.db.query("applicantReviews").collect(),
  );
  assert(raw.every((r) => !r.document?.area && !r.document?.message));
  assert.deepEqual(await f.student(), student);
  assert.deepEqual(end.points, one.points);
  await event("approve");
  assert.equal(file(await f.review()).decision.action, "approve");
});
