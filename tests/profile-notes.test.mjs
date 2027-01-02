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
