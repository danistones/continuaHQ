import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, degrees } from "pdf-lib";
import { evidenceFixture } from "./evidenceFixture.mjs";
import { pageSpace, reviewPdf } from "../src/staff/reviewPdf.ts";
import { api } from "../convex/_generated/api.js";

test("staff copies mark the rendered crop for each rotation, include notes and never change original bytes", async () => {
  const pdf = await PDFDocument.create();
  const media = { x: 0, y: 0, width: 600, height: 800 },
    crop = { x: 40, y: 80, width: 470, height: 670 };
  const areas = [];
  for (const [i, angle] of [0, 90, 180, 270].entries()) {
    const page = pdf.addPage([600, 800]);
    page.setCropBox(40, 80, 470, 670);
    page.setRotation(degrees(angle));
    const {
      width,
      height,
      matrix: [a, b, c, d, x, y],
    } = pageSpace(media, crop, angle);
    const toPdf = (u, v) => [a * u + c * v + x, b * u + d * v + y];
    assert.deepEqual(
      toPdf(0, height),
      [
        [40, 750],
        [40, 80],
        [510, 80],
        [510, 750],
      ][i],
    );
    assert.deepEqual(
      toPdf(width, 0),
      [
        [510, 80],
        [510, 750],
        [40, 750],
        [40, 80],
      ][i],
    );
    areas.push({
      revision: i + 1,
      at: 0,
      reviewer: "Coordinator",
      message: "Term and grade verified.",
      area: { page: i + 1, top: 0.36, left: 0.14, width: 0.31, height: 0.09 },
    });
  }
  const source = (await pdf.save()).buffer;
  const copy = source.slice();
  const staff = await reviewPdf(source, {
    label: "Synthetic upload",
    notes: [
      {
        revision: 5,
        reviewer: "Staff",
        at: 0,
        message: "See notes.\n" + "a".repeat(1000),
      },
      ...areas,
    ],
  });
  assert.deepEqual(source, copy);
  const out = await PDFDocument.load(staff);
  assert.equal(out.getPageCount(), 5);
  assert.ok(out.getPages().every((p) => p.node.Contents()));
  await assert.rejects(reviewPdf(source, { label: "Missing note", notes: [] }));
  await assert.rejects(
    reviewPdf(source, {
      label: "Stale upload",
      notes: [{ ...areas[0], area: { ...areas[0].area, page: 5 } }],
    }),
  );
});
test("comments, original and staff copy requests, status changes and reversals use the exact shared file", async (t) => {
  const f = await evidenceFixture(t);
  const file = (d) => d.files.find((v) => v.label === "Harbor College");
  const d = await f.review(),
    key = file(d).key;
  const event = {
    key,
    action: "comment",
    message: "Award line",
    area: { page: 1, left: 0.1, top: 0.38, width: 0.7, height: 0.04 },
  };
  await f.event(d, event);
  const after = await f.review();
  const bytes = await f.pdf(key, "original");
  const copy = await reviewPdf(await f.pdf(key, "annotated"), file(after));
  assert.equal((await PDFDocument.load(copy)).getPageCount(), 2);
  assert.deepEqual(await f.pdf(key), bytes);
  const logs = await f.db.run((ctx) =>
    ctx.db.query("applicantDownloads").collect(),
  );
  assert.deepEqual(
    logs.filter((r) => r.key === key).map((r) => r.purpose),
    ["original", "annotated", "preview"],
  );
  assert.equal(after.history[0].revision, file(after).notes[0].revision);
  assert.equal(after.history[0].document.key, key);
  await f.event(after, { key, action: "approve" });
  const approved = await f.review();
  assert.equal(file(approved).decision.action, "approve");
  await assert.rejects(f.event(after, { key, action: "clear" }));
  await f.event(approved, { key, action: "clear" });
  const undone = await f.review();
  assert.equal(file(undone).decision, undefined);
  assert.equal(file(undone).notes.length, 1);
  assert.deepEqual(
    undone.history.map((h) => h.document.action),
    ["clear", "approve", "comment"],
  );
  assert.deepEqual((await f.student())[0].documents, []);
  for (const purpose of ["original", "annotated"]) {
    await assert.rejects(
      f.clients[0].action(api.applicantReview.preview, {
        ...f.target,
        key,
        purpose,
      }),
    );
  }
  await f.db.run(async (ctx) => {
    const share = await ctx.db.query("recordShares").first();
    await ctx.db.patch(share._id, { recordNotice: undefined });
  });
  await assert.rejects(f.pdf(key, "annotated"));
});
test("activity keeps exact changed course positions across a later comment", async (t) => {
  const f = await evidenceFixture(t),
    d = await f.review();
  const drop = d.selection.relevant[0],
    add = d.courses.findIndex((c) => c.code === "HIST 4");
  await f.select(d, {
    ...d.selection,
    relevant: [...d.selection.relevant.slice(1), add],
  });
  const updated = await f.review();
  assert.deepEqual(updated.history[0].courseTargets, [add, drop]);
  await f.event(updated, {
    key: d.files[0].key,
    action: "comment",
    message: "Reviewed.",
  });
  assert.deepEqual((await f.review()).history[1].courseTargets, [add, drop]);
});

test("staff can remove and restore a specific highlight without changing private notes, decisions or scores", async (t) => {
  const f = await evidenceFixture(t);
  const initial = await f.review();
  const [file, other] = initial.files.filter((x) => x.available);
  const key = file.key;
  const read = (d) => d.files.find((x) => x.key === key);
  const area = { page: 1, left: 0.1, top: 0.36, width: 0.55, height: 0.03 };
  await f.event(initial, { key, action: "approve" });
  const before = await f.student();
  const approved = await f.review();
  await f.event(approved, {
    key,
    action: "comment",
    area,
    message: "Read the original course title.",
  });
  const first = await f.review();
  const remove = {
    key,
    action: "removeHighlight",
    noteRevision: first.revision,
  };
  const restore = { ...remove, action: "restoreHighlight" };
  const secondArea = { ...area, top: 0.75 };
  await f.event(first, {
    key,
    action: "comment",
    area: secondArea,
    message: "College name",
  });
  const second = await f.review();
  await f.event(second, { key, action: "comment", message: "File note" });
  const all = await f.review();
  await assert.rejects(f.event(first, remove));
  await assert.rejects(f.event(all, remove, f.clients[0]));
  for (const invalid of [
    restore,
    { ...remove, key: other.key },
    { ...remove, noteRevision: all.revision },
    { ...remove, area },
    { ...remove, message: "rewrite" },
    { ...remove, noteRevision: 0 },
    { key, action: "removeHighlight" },
  ]) {
    await assert.rejects(f.event(all, invalid));
  }
  await f.event(all, remove);
  const removed = await f.review();
  assert.equal(read(removed).notes.length, 3);
  assert.equal(read(removed).notes[2].message, read(first).notes[0].message);
  assert.equal(read(removed).notes[2].area, undefined);
  assert.equal(read(removed).notes[2].highlightRemoved, true);
  assert.deepEqual(read(removed).notes[1].area, secondArea);
  assert.deepEqual(read(removed).decision, read(approved).decision);
  assert.deepEqual(removed.points, approved.points);
  assert.deepEqual(await f.student(), before);
  assert.equal(removed.history[0].document.noteRevision, first.revision);
  await assert.rejects(f.event(removed, remove));
  await assert.rejects(f.event(removed, restore, f.clients[0]));
  await f.event(removed, restore);
  const restored = await f.review();
  assert.deepEqual(read(restored).notes, read(all).notes);
  assert.deepEqual(await f.student(), before);
  assert.deepEqual(
    restored.history.slice(0, 2).map((h) => h.document.action),
    ["restoreHighlight", "removeHighlight"],
  );
  assert(
    !JSON.stringify(await f.review(f.clients[0])).includes("removeHighlight"),
  );
  await f.event(restored, remove);
  assert.equal(read(await f.review()).notes[2].area, undefined);
});

test("only highlights resolve, resize retains the correct file history, timestamps and privacy", async (t) => {
  const f = await evidenceFixture(t),
    start = await f.review();
  const [source, other] = start.files.filter((x) => x.available);
  const key = source.key;
  const read = (d) => d.files.find((x) => x.key === key);
  const tally = async () =>
    (await f.pool(f.staff)).find((r) => r.id === f.target.row).outstandingNotes;
  const before = await f.student();
  const rect = { page: 1, left: 0.18, top: 0.3, width: 0.45, height: 0.04 };
  await f.event(start, { action: "comment", key, message: "Internal only" });
  const plain = await f.review();
  assert.equal(await tally(), 0);
  for (const action of ["resolve", "reopenNote", "resizeHighlight"]) {
    await assert.rejects(
      f.event(plain, {
        key,
        action,
        noteRevision: plain.revision,
        ...(action === "resizeHighlight" ? { area: rect } : {}),
      }),
    );
  }
  await f.event(plain, {
    action: "comment",
    key,
    message: "Review this row",
    area: rect,
  });
  const marked = await f.review(),
    noteRevision = marked.revision;
  const area = { ...rect, width: 0.61, height: 0.05 };
  const resize = { key, action: "resizeHighlight", area, noteRevision };
  const resolve = { key, action: "resolve", noteRevision };
  const reopen = { key, action: "reopenNote", noteRevision };
  for (const invalid of [
    { ...resize, key: other.key },
    { ...resize, area: rect },
    { ...resize, message: "change" },
    { ...resize, area: { ...area, width: 1.1 } },
    { ...resize, area: { ...area, left: -0.1 } },
    { ...resize, area: { ...area, page: 2 } },
    { ...resize, area: undefined },
  ]) {
    await assert.rejects(f.event(marked, invalid));
  }
  await assert.rejects(f.event(marked, resize, f.clients[0]));
  await f.event(marked, resize);
  await assert.rejects(f.event(marked, resolve));
  const changed = await f.review();
  assert.equal(await tally(), 1);
  assert.deepEqual(read(changed).notes[0].area, area);
  assert.deepEqual(read(changed).activity[0].area, area);
  assert.deepEqual(read(changed).activity[1].area, rect);
  await f.event(changed, resolve);
  const fixed = await f.review();
  assert.equal(await tally(), 0);
  const status = read(fixed).notes[0].resolved;
  assert.equal(status.by, "Maya Chen");
  assert.equal(status.at, read(fixed).activity[0].at);
  assert.equal(read(fixed).notes[1].resolved, undefined);
  await assert.rejects(f.event(fixed, { ...resize, area: rect }));
  await f.event(fixed, reopen);
  const open = await f.review();
  assert.equal(await tally(), 1);
  assert(!read(open).notes[0].resolved);
  await f.event(open, { key, noteRevision, action: "removeHighlight" });
  const removed = await f.review();
  await assert.rejects(f.event(removed, resolve));
  await assert.rejects(f.event(removed, { ...resize, area: rect }));
  await f.event(removed, { key, noteRevision, action: "restoreHighlight" });
  const restored = await f.review();
  assert.deepEqual(read(restored).notes[0].area, area);
  assert.deepEqual(await f.student(), before);
  assert.deepEqual(restored.points, start.points);
  await f.event(restored, {
    key,
    action: "decline",
    message: "Replace the file",
  });
  await f.event(await f.review(), { key, action: "approve" });
  for (let i = 0; i < 13; i++)
    await f.event(await f.review(), {
      key,
      action: "comment",
      message: "Example " + i,
    });
  const final = await f.review(),
    log = read(final).activity;
  assert.equal(log.length, 22);
  assert.equal(log.at(-1).action, "comment");
  assert.equal(log[13].action, "approve");
  assert.equal(log[14].reason, "Replace the file");
  assert(log.every((r) => r.at > 0 && r.reviewer === "Maya Chen"));
  assert.deepEqual(final.files.find((x) => x.key === other.key).activity, []);
  assert(!(await f.review(f.clients[0])).files.some((f) => f.activity));
  assert(!JSON.stringify(await f.student()).includes("Internal only"));
});
