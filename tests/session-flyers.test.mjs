import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { drawFlyer, paper, flyerPdf } from "../src/sessions/flyers.ts";
import { defaults, readable } from "../src/sessions/brand.ts";
import { qrMatrix } from "../src/sessions/qr.ts";

test("A4 handouts preserve the exact QR modules and print only the requested halves", async () => {
  const href = "https://continua.sh/check-in#" + "a".repeat(32);
  const sample = {
    school: "Long Beach City College",
    schoolCode: "long-beach-city-college",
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
  const mark = await loadImage(
    readFileSync(
      new URL(
        "../public/college-marks/long-beach-city-college.png",
        import.meta.url,
      ),
    ),
  );
  drawFlyer(c, sample, mark);
  assert.deepEqual([...c.getImageData(110, 74, 1, 1).data], [218, 41, 28, 255]);
  assert.ok(c.getImageData(106, 123, 1, 1).data[0] < 128);
  const plain = canvas.toBuffer("image/jpeg", 98);
  const photo = createCanvas(360, 120);
  const image = photo.getContext("2d");
  image.fillStyle = "#ff0000";
  image.fillRect(0, 0, 180, 120);
  image.fillStyle = "#0000ff";
  image.fillRect(180, 0, 180, 120);
  for (const focusX of [0, 100]) {
    const brand = {
      ...defaults(sample.schoolCode),
      color: "#0a5270",
      focusX,
      headline: "Nursing at LBCC",
    };
    drawFlyer(c, { ...sample, brand }, mark, photo);
    assert.deepEqual(
      [...c.getImageData(110, 74, 1, 1).data],
      [10, 82, 112, 255],
    );
    const [red, , blue] = c.getImageData(500, 285, 1, 1).data;
    assert.ok(focusX ? blue > 220 && red < 20 : red > 220 && blue < 20);
    assert.deepEqual(
      [...c.getImageData(1005, 285, 1, 1).data],
      [255, 255, 255, 255],
    );
  }
  const branded = canvas.toBuffer("image/jpeg", 98);
  for (const count of [0, -1, 2.25, 1001, NaN])
    assert.throws(() => flyerPdf(plain, count));
  for (const [count, jpeg] of [
    [1, plain],
    [2, branded],
    [3, plain],
    [3, branded],
    [10, branded],
  ]) {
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

test("college defaults and button contrast work with custom colors", () => {
  assert.equal(defaults("long-beach-city-college").color, "#da291c");
  assert.equal(defaults("other").photo, null);
  assert.equal(readable("#002244"), "#002244");
  for (const color of ["#ffffff", "#ffff00", "#00ff00", "#da291c"]) {
    const channels = readable(color)
      .slice(1)
      .match(/../g)
      .map((c) => parseInt(c, 16) / 255);
    const luminance = channels.reduce(
      (sum, n, i) =>
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (n < 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4),
      0,
    );
    assert.ok(1.05 / (luminance + 0.05) >= 4.5);
  }
});
