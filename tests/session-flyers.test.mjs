import test from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { drawFlyer, paper, flyerPdf } from "../src/sessions/flyers.ts";
import { qrMatrix } from "../src/sessions/qr.ts";

test("A4 handouts preserve the exact QR modules and print only the requested halves", async () => {
  const href = "https://continua.sh/check-in#" + "a".repeat(32);
  const sample = {
    school: "Sample College",
    program: "Associate’s of Nursing",
    details: {
      mode: "Online",
      place: "Video conference",
      date: "2027-01-27",
      start: "18:00",
      end: "20:00",
      link: "https://private.example.test/meeting",
    },
    href,
  };
  const canvas = createCanvas(paper.width, paper.height);
  const c = canvas.getContext("2d");
  drawFlyer(c, sample);
  const jpeg = canvas.toBuffer("image/jpeg", 98);
  for (const count of [0, -1, 2.25, 1001, NaN])
    assert.throws(() => flyerPdf(jpeg, count));
  for (const count of [1, 2, 3, 10]) {
    const data = flyerPdf(jpeg, count);
    assert.equal(
      Buffer.from(data).includes(Buffer.from(sample.details.link)),
      false,
    );
    const task = getDocument({ data });
    try {
      const pdf = await task.promise;
      assert.equal(pdf.numPages, Math.ceil(count / 2));
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n),
          ops = await page.getOperatorList();
        assert.deepEqual(page.view, [0, 0, 595.276, 841.89]);
        assert.equal(
          ops.fnArray.filter((x) => x === OPS.paintImageXObject).length,
          n * 2 > count ? 1 : 2,
        );
        if (count !== 3) continue;
        const viewport = page.getViewport({ scale: paper.width / 595.276 });
        const sheet = createCanvas(paper.width, Math.ceil(viewport.height)),
          ctx = sheet.getContext("2d");
        await page.render({ canvas: sheet, canvasContext: ctx, viewport })
          .promise;
        const grid = qrMatrix(href),
          scale = Math.floor(462 / (grid.length + 8));
        const bitmap = ctx.getImageData(0, 0, sheet.width, sheet.height).data;
        for (const half of [0, 1])
          for (let y = -4; y < grid.length + 4; y++)
            for (let x = -4; x < grid.length + 4; x++) {
              const left = Math.round(
                1295 + (x + 0.5 - grid.length / 2) * scale,
              );
              const top = Math.round(
                560 +
                  (y + 0.5 - grid.length / 2) * scale +
                  (half * viewport.height) / 2,
              );
              const dark = bitmap[(top * sheet.width + left) * 4] < 128;
              assert.equal(dark, (n === 1 || half === 0) && !!grid[y]?.[x]);
            }
      }
    } finally {
      await task.destroy();
    }
  }
});
