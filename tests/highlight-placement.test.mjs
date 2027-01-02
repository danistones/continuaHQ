import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, PDFName, rgb, degrees } from "pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import * as reader from "pdfjs-dist/legacy/build/pdf.mjs";
import { adjust, changed } from "../src/staff/placement.ts";
import { renderStaffPages } from "../src/staff/renderStaffPages.ts";
import { reviewPdf } from "../src/staff/reviewPdf.ts";
import { validEvent } from "../convex/profileEvent.ts";
import { evidenceFixture } from "./evidenceFixture.mjs";

const area = { page: 1, left: 0.2, top: 0.25, width: 0.5, height: 0.12 };
test("a whole highlight moves without resizing and grips stay valid at all four page edges", () => {
  assert.deepEqual(adjust(area, "move", 1, -1), { ...area, left: 0.5, top: 0 });
  assert.deepEqual(adjust(area, "move", -1, 1), {
    ...area,
    left: 0,
    top: 0.88,
  });
  for (const grip of ["move", "n", "ne", "e", "se", "s", "sw", "w", "nw"]) {
    for (const dx of [-1, -0.1, 0, 0.1, 1])
      for (const dy of [-1, -0.2, 0, 0.2, 1]) {
        const result = adjust(area, grip, dx, dy);
        assert(
          validEvent(
            {
              action: "resizeHighlight",
              noteRevision: 4,
              key: "demo",
              area: result,
            },
            1,
          ),
          grip,
        );
        assert.equal(result.page, area.page);
        if (grip === "move")
          assert.deepEqual(
            [result.width, result.height],
            [area.width, area.height],
          );
      }
    assert(!changed(adjust(area, grip, 0, 0), area));
  }
});
test("staging a move and resize only updates Convex on explicit save and rejects stale placement", async (t) => {
  const f = await evidenceFixture(t);
  const d = await f.review();
  const { key } = d.files.find((x) => x.available);
  const annotation = (d) => d.files.find((x) => x.key === key).notes[0];
  await f.event(d, { key, action: "highlight", area });
  const original = await f.review();
  const staged = adjust(
    adjust(annotation(original).area, "se", 0.06, 0.09),
    "move",
    0.08,
    0.15,
  );
  assert.deepEqual(annotation(await f.review()).area, area);
  const edit = {
    key,
    action: "resizeHighlight",
    noteRevision: original.revision,
    area: staged,
  };
  await f.event(original, edit);
  const latest = await f.review();
  assert.deepEqual(annotation(latest).area, staged);
  assert.equal(annotation(latest).message, "");
  assert.equal(latest.revision, original.revision + 1);
  await assert.rejects(f.event(original, { ...edit, area }));
  assert.deepEqual(annotation(await f.review()).area, staged);
  assert.deepEqual(latest.points, d.points);
});
test("reader fallback exports a viewable transcript with a missing media box, preserves visible crop and comments", async () => {
  const pdf = await PDFDocument.create();
  const first = pdf.addPage([612, 792]);
  first.drawRectangle({
    x: 40,
    y: 370,
    width: 50,
    height: 60,
    color: rgb(0.88, 0.08, 0.1),
  });
  // The browser supplies the standard page size when this optional viewer repair is needed.
  first.node.delete(PDFName.of("MediaBox"));
  const second = pdf.addPage([600, 800]);
  second.setCropBox(20, 40, 470, 680);
  second.setRotation(degrees(90));
  second.drawRectangle({
    x: 33,
    y: 75,
    width: 50,
    height: 98,
    color: rgb(0.2, 0.7, 0.12),
  });
  const data = (await pdf.save()).buffer;
  const original = data.slice(0);
  let runs = 0;
  const fallback = (source) => {
    runs++;
    return renderStaffPages(source, reader, () => createCanvas(1, 1));
  };
  const entry = { at: 1700000000000, reviewer: "Test staff", message: "" };
  const annotated = await reviewPdf(
    data,
    {
      label: "Example transcript",
      pages: 2,
      notes: [
        { ...entry, message: "Check units" },
        { ...entry, area: { ...area, page: 2 } },
        { ...entry, area },
      ],
    },
    fallback,
  );
  assert.equal(runs, 1);
  assert.deepEqual(data, original);
  const task = reader.getDocument({
    data: annotated,
    disableFontFace: true,
    verbosity: reader.VerbosityLevel.ERRORS,
  });
  try {
    const result = await task.promise;
    assert.equal(result.numPages, 3);
    const page = await result.getPage(1);
    const canvas = createCanvas(612, 792);
    await page.render({ canvas, viewport: page.getViewport({ scale: 1 }) })
      .promise;
    const pixel = (x, y) =>
      canvas.getContext("2d").getImageData(x, y, 1, 1).data;
    const red = pixel(50, 400);
    assert(
      red[0] > 175 && red[1] < 65,
      "Transcript content must remain visible",
    );
    const mark = pixel(220, 230);
    assert(mark[0] > mark[2] + 20, "Highlight must land at the saved location");
    const rotated = (await result.getPage(2)).getViewport({ scale: 1 });
    assert.deepEqual([rotated.width, rotated.height], [680, 470]);
    const appendix = await (await result.getPage(3)).getTextContent();
    assert(appendix.items.some((i) => i.str?.includes("Check units")));
  } finally {
    await task.destroy();
  }
});
test("rendered exports stop for disallowed or incomplete files and release the PDF reader", async () => {
  for (const example of [
    { numPages: 41 },
    { numPages: 0 },
    { numPages: 1, getPermissions: async () => new Set() },
  ]) {
    let stopped = false;
    const fake = {
      ...reader,
      getDocument: () => ({
        promise: Promise.resolve(example),
        destroy: async () => {
          stopped = true;
        },
      }),
    };
    await assert.rejects(
      renderStaffPages(new ArrayBuffer(0), fake),
      /Invalid page count|Restricted staff copy/,
    );
    assert(stopped);
  }
});

test("staff PDF exports use only the chosen file's saved Convex annotations and leave the source intact", async (t) => {
  const f = await evidenceFixture(t);
  const [transcript, other] = (await f.review()).files.filter(
    (x) => x.available && x.canDownload && x.type === "Transcript",
  );
  assert(transcript && other);
  const key = transcript.key;
  const original = await f.pdf(key, "original");
  const save = async (event) => f.event(await f.review(), event);
  await save({
    key: other.key,
    action: "comment",
    message: "Second transcript only",
  });
  await save({ key, action: "comment", message: "Verified final units" });
  const latest = async () =>
    (await f.review()).files.find((x) => x.key === key);
  const notesInCopy = async () => {
    const data = await latest();
    const bytes = await reviewPdf(await f.pdf(key, "annotated"), data);
    const task = reader.getDocument({
      data: bytes,
      verbosity: reader.VerbosityLevel.ERRORS,
    });
    try {
      const pdf = await task.promise;
      assert.equal(pdf.numPages, 2);
      const appendix = await (await pdf.getPage(2)).getTextContent();
      const text = appendix.items.map((i) => i.str).join(" ");
      assert.doesNotMatch(text, /Second transcript only/);
      return text;
    } finally {
      await task.destroy();
    }
  };
  assert.match(await notesInCopy(), /Verified final units/);
  await save({ key, action: "highlight", area });
  const both = await notesInCopy();
  assert.match(both, /Verified final units/);
  assert.match(both, /Open highlight/);
  assert.deepEqual(await f.pdf(key, "original"), original);
  const requests = await f.db.run((ctx) =>
    ctx.db.query("applicantDownloads").collect(),
  );
  assert.deepEqual(
    requests.map((r) => [r.key, r.purpose]),
    ["original", "annotated", "annotated", "original"].map((p) => [key, p]),
  );
  const feedback = await f.student();
  assert.doesNotMatch(
    JSON.stringify(feedback),
    /Verified final units|Second transcript only/,
  );
});
