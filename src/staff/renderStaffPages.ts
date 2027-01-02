import { PDFDocument } from "pdf-lib";

// For PDFs the reader can display but the editor can't safely rewrite.
// Work from the authorized original, independently of scroll position, zoom,
// virtualized pages and any unsaved marks in the reader.
export async function renderStaffPages(
  source: ArrayBuffer,
  reader: Pick<
    typeof import("pdfjs-dist"),
    "getDocument" | "PermissionFlag" | "VerbosityLevel"
  >,
  makeCanvas: () => HTMLCanvasElement = () => document.createElement("canvas"),
) {
  const task = reader.getDocument({
    data: new Uint8Array(source.slice(0)),
    useWorkerFetch: false,
    useWasm: false,
    disableFontFace: true,
    verbosity: reader.VerbosityLevel.ERRORS,
  });
  try {
    const original = await task.promise;
    if (!original.numPages || original.numPages > 40)
      throw Error("Invalid page count");
    const permissions = await original.getPermissions();
    if (
      permissions &&
      !permissions.has(reader.PermissionFlag.PRINT) &&
      !permissions.has(reader.PermissionFlag.COPY)
    )
      throw Error("Restricted staff copy");
    const pdf = await PDFDocument.create();
    // One bounded canvas at a time, including on mobile.
    for (let i = 1; i <= original.numPages; i++) {
      const page = await original.getPage(i);
      const canvas = makeCanvas();
      try {
        const { width, height } = page.getViewport({ scale: 1 });
        if (!Number.isFinite(width + height) || width <= 0 || height <= 0)
          throw Error("Invalid page size");
        const scale = Math.min(
          permissions &&
            !permissions.has(reader.PermissionFlag.PRINT_HIGH_QUALITY)
            ? 2
            : 2.5,
          4096 / Math.max(width, height),
          Math.sqrt(3_500_000 / (width * height)),
        );
        const viewport = page.getViewport({ scale });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport, background: "#fff" }).promise;
        const image = await pdf.embedJpg(canvas.toDataURL("image/jpeg", 0.95));
        // The viewer already applied rotation and the visible crop.
        pdf
          .addPage([width, height])
          .drawImage(image, { x: 0, y: 0, width, height });
      } finally {
        canvas.width = canvas.height = 0;
        page.cleanup();
      }
    }
    return pdf;
  } finally {
    await task.destroy();
  }
}
