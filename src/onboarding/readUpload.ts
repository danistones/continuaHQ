import { getDocument, GlobalWorkerOptions, VerbosityLevel } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { assemble } from "../../program-review/textLayout.mjs";
import { interpret, unreadable } from "./interpret";
GlobalWorkerOptions.workerSrc = worker;

export async function readUpload(
  file: File,
  slot: string,
  progress: (s: string) => void,
) {
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    useWorkerFetch: false,
    disableFontFace: true,
    useWasm: false,
    verbosity: VerbosityLevel.ERRORS,
    maxImageSize: 16_000_000,
  });
  let ocr: Awaited<ReturnType<typeof import("./scan").scanner>> | undefined;
  let stopped = false;
  let timer: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      stopped = true;
      reject(Error());
    }, 90000);
  });
  async function read() {
    const doc = await task.promise;
    if (doc.numPages > 40) return unreadable;
    const pages: string[] = [];
    let chars = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      if (stopped) throw Error();
      progress("Reading page " + n + " of " + doc.numPages + "…");
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      let text = assemble(content.items, page.view[2]);
      if (text.replace(/\s/g, "").length < 24) {
        progress("Scanning page " + n + " of " + doc.numPages + "…");
        const view = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: Math.min(3, 2200 / Math.max(view.width, view.height)),
        });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        ocr ??= await (await import("./scan")).scanner();
        if (stopped) {
          await ocr.terminate();
          throw Error();
        }
        const scan = (await ocr.recognize(canvas)).data;
        if (scan.confidence >= 80) text = scan.text;
        canvas.width = 0;
      }
      page.cleanup();
      chars += text.length;
      if (chars > 1024 * 1024) throw Error();
      pages.push(text);
    }
    return interpret(pages, slot, !!ocr);
  }
  try {
    return await Promise.race([read(), timeout]);
  } catch {
    return unreadable;
  } finally {
    window.clearTimeout(timer);
    await ocr?.terminate();
    await task.destroy();
  }
}
