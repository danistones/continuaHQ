/// <reference path="./readerTypes.d.ts" />
"use node";

import { v, ConvexError } from "convex/values";
import { internalAction } from "./_generated/server.js";
import { createCanvas } from "@napi-rs/canvas";
import { createWorker, OEM } from "tesseract.js";
import model from "@tesseract.js-data/eng";
import { join } from "node:path";
import { assemble } from "../program-review/textLayout.mjs";
import { interpret } from "../src/onboarding/interpret.ts";
import { reading } from "./readings.ts";
import { classify } from "./classify.ts";
import { checkIssuer } from "./documentIdentity.ts";
import { maxBytes } from "./setup.ts";

// Inspect the exact bytes that will be stored. Student-provided extractions,
// file extensions and PDF metadata cannot classify an upload.
async function read(bytes: ArrayBuffer) {
  const { getDocument, VerbosityLevel } =
    await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: new Uint8Array(bytes),
    useWorkerFetch: false,
    disableFontFace: true,
    useWasm: false,
    verbosity: VerbosityLevel.ERRORS,
    maxImageSize: 16_000_000,
    stopAtErrors: true,
  });
  let worker: Awaited<ReturnType<typeof createWorker>> | undefined;
  const pages: string[] = [];
  const start = Date.now();
  let chars = 0;
  try {
    const doc = await task.promise;
    if (!doc.numPages || doc.numPages > 40) throw Error();
    for (let n = 1; n <= doc.numPages; n++) {
      if (Date.now() - start > 90000) throw Error();
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let text = assemble(content.items, page.view[2]);
      if (text.replace(/\s/g, "").length < 24) {
        const view = page.getViewport({ scale: 1 });
        const vp = page.getViewport({
          scale: Math.min(3, 2200 / Math.max(view.width, view.height)),
        });
        const canvas = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
        await page.render({
          canvas: canvas as unknown as HTMLCanvasElement,
          viewport: vp,
        }).promise;
        worker ??= await createWorker("eng", OEM.LSTM_ONLY, {
          langPath: join(model.langPath, "..", "4.0.0_best_int"),
          cacheMethod: "none",
          errorHandler: () => {},
        });
        const scan = (await worker.recognize(canvas.toBuffer("image/png")))
          .data;
        if (scan.confidence >= 80) text = scan.text;
      }
      chars += text.length;
      if (chars > 1024 * 1024) throw Error();
      pages.push(text);
      page.cleanup();
    }
    return { pages, ocr: !!worker };
  } finally {
    await worker?.terminate();
    await task.destroy();
  }
}
export const inspect = internalAction({
  args: {
    bytes: v.bytes(),
    school: v.optional(v.string()),
    slot: v.union(
      v.literal("school"),
      v.literal("teas"),
      v.literal("supplemental"),
    ),
  },
  returns: reading,
  handler: async (_ctx, { bytes, slot, school }) => {
    if (bytes.byteLength > maxBytes)
      throw new ConvexError("Choose a PDF up to 5 MB.");
    const { pages, ocr } = await read(bytes).catch(() => {
      throw new ConvexError(
        "Couldn’t read this PDF. Use an unlocked PDF with up to 40 pages.",
      );
    });
    const result = classify(pages, interpret(pages, slot, ocr), slot);
    if (slot !== "school") return result;
    if (!school) throw new ConvexError("Select an issuing college.");
    return checkIssuer(school, pages, result);
  },
});
