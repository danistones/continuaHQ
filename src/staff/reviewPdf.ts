import {
  PDFDocument,
  StandardFonts,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  concatTransformationMatrix,
  type PDFPage,
} from "pdf-lib";
import type { ReviewFile } from "../../convex/reviewModel.ts";

type Rect = { x: number; y: number; width: number; height: number };
// PDF.js displays the intersection of the crop and media boxes after /Rotate.
// Translate that displayed coordinate space back to the PDF's bottom-left origin.
export function pageSpace(media: Rect, crop: Rect, angle: number) {
  let x = Math.max(crop.x, media.x),
    y = Math.max(crop.y, media.y);
  let w = Math.min(crop.x + crop.width, media.x + media.width) - x;
  let h = Math.min(crop.y + crop.height, media.y + media.height) - y;
  if (w <= 0 || h <= 0) ({ x, y, width: w, height: h } = media);
  const rotation = ((angle % 360) + 360) % 360;
  const transforms: Record<
    number,
    [number, number, number, number, number, number]
  > = {
    0: [1, 0, 0, 1, x, y],
    90: [0, 1, -1, 0, x + w, y],
    180: [-1, 0, 0, -1, x + w, y + h],
    270: [0, -1, 1, 0, x, y + h],
  };
  const matrix = transforms[rotation];
  if (!matrix || w <= 0 || h <= 0) throw Error("Invalid PDF page");
  return {
    width: rotation % 180 ? h : w,
    height: rotation % 180 ? w : h,
    matrix,
  };
}

type ReviewSource = Pick<ReviewFile, "label" | "notes" | "pages">;
async function renderCopy(source: ArrayBuffer) {
  const [reader, { default: worker }, { renderStaffPages }] = await Promise.all(
    [
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      import("./renderStaffPages.ts"),
    ],
  );
  reader.GlobalWorkerOptions.workerSrc = worker;
  return renderStaffPages(source, reader);
}

// Preserve searchable source text where possible. If an existing file structure
// can't be edited, rebuild visible pages before applying the same annotations.
export async function reviewPdf(
  source: ArrayBuffer,
  file: ReviewSource,
  render: (source: ArrayBuffer) => Promise<PDFDocument> = renderCopy,
) {
  if (!file.notes?.length) throw Error("No saved annotations");
  try {
    const pdf = await PDFDocument.load(source.slice(0), {
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
    return await annotate(pdf, file);
  } catch {
    const pdf = await render(source);
    return annotate(pdf, file);
  }
}
async function annotate(pdf: PDFDocument, file: ReviewSource) {
  const notes = [...(file.notes ?? [])].reverse();
  if (!pdf.getPageCount() || (file.pages && file.pages !== pdf.getPageCount()))
    throw Error("Incomplete source pages");
  const regular = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pages = pdf.getPages();
  const blue = rgb(0.05, 0.32, 0.72),
    ink = rgb(0.1, 0.15, 0.22),
    muted = rgb(0.29, 0.34, 0.42);
  const width = 528;
  let appendix: PDFPage,
    top = 0;
  function newPage() {
    appendix = pdf.addPage([612, 792]);
    appendix.drawText("Continua    /    Staff annotations", {
      font: bold,
      size: 17,
      color: ink,
      x: 42,
      y: 740,
    });
    appendix.drawText("STAFF ONLY", {
      font: bold,
      size: 10,
      color: blue,
      x: 503,
      y: 743,
    });
    appendix.drawLine({
      start: { x: 42, y: 721 },
      end: { x: 570, y: 721 },
      thickness: 0.7,
      color: muted,
    });
    top = 695;
  }
  // Preserve international names and comments outside the PDF standard font's encoding.
  async function line(text: string, heading = false) {
    const font = heading ? bold : regular;
    const size = heading ? 10 : 11;
    const color = heading ? blue : ink;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      font.encodeText(text);
    } catch {
      const canvas = document.createElement("canvas");
      canvas.width = width * 3;
      canvas.height = 54;
      ctx = canvas.getContext("2d");
      if (!ctx) throw Error("Text rendering unavailable");
      ctx.font = (heading ? "600 " : "") + size * 3 + "px sans-serif";
      ctx.fillStyle = heading ? "#0d52b8" : "#192638";
    }
    const measure = (s: string) =>
      ctx ? ctx.measureText(s).width / 3 : font.widthOfTextAtSize(s, size);
    async function flush(value: string) {
      if (top < 52) newPage();
      if (ctx) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.fillText(value, 0, 38);
        const png = await pdf.embedPng(ctx.canvas.toDataURL());
        appendix.drawImage(png, { x: 42, y: top - 5, width, height: 18 });
      } else appendix.drawText(value, { font, size, color, x: 42, y: top });
      top -= 17;
    }
    let chunk = "";
    for (const word of text.split(/(\s+)/u)) {
      if (measure(chunk + word) > width && chunk) {
        await flush(chunk.trimEnd());
        chunk = "";
      }
      if (measure(word) > width) {
        for (const ch of word) {
          if (measure(chunk + ch) > width) {
            await flush(chunk);
            chunk = "";
          }
          chunk += ch;
        }
      } else if (chunk || word.trim()) chunk += word;
    }
    await flush(chunk);
  }
  newPage();
  await line(file.label);
  top -= 12;
  for (const [i, note] of notes.entries()) {
    const a = note.area;
    const id = String(i + 1);
    if (a) {
      const p = pages[a.page - 1];
      if (!p) throw Error("Missing highlight page");
      const {
        width: w,
        height: h,
        matrix,
      } = pageSpace(p.getMediaBox(), p.getCropBox(), p.getRotation().angle);
      const x = a.left * w,
        y = (1 - a.top - a.height) * h;
      p.pushOperators(
        pushGraphicsState(),
        concatTransformationMatrix(...matrix),
      );
      p.drawRectangle({
        x,
        y,
        width: a.width * w,
        height: a.height * h,
        color: rgb(1, 0.82, 0.13),
        opacity: 0.24,
        borderColor: blue,
        borderWidth: 1,
      });
      const side = bold.widthOfTextAtSize(id, 9) + 8;
      const left = Math.max(
          0,
          Math.min(w - side, x + Math.round(a.width * w) - side),
        ),
        bottom = Math.min(h - 14, y + a.height * h);
      p.drawRectangle({
        x: left,
        y: bottom,
        width: side,
        height: 14,
        color: blue,
      });
      p.drawText(id, {
        x: left + 4,
        y: bottom + 4,
        font: bold,
        size: 9,
        color: rgb(1, 1, 1),
      });
      p.pushOperators(popGraphicsState());
    }
    if (top < 100) newPage();
    await line(
      [
        id,
        a ? "Page " + a.page : "Document",
        note.reviewer,
        new Date(note.at).toISOString().slice(0, 16).replace("T", " ") + " UTC",
      ].join("   /   "),
      true,
    );
    if (note.highlightRemoved) await line("Highlight removed");
    else if (note.area)
      await line(
        note.resolved
          ? "Resolved by " +
              note.resolved.by +
              " / " +
              new Date(note.resolved.at).toISOString()
          : "Open highlight",
      );
    if (note.message)
      for (const part of note.message.split(/\r?\n/)) await line(part);
    top -= 14;
  }
  return pdf.save({ updateFieldAppearances: false });
}
