import { getDocument, GlobalWorkerOptions, VerbosityLevel } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { assemble } from "./textLayout.mjs";
import { parseLayout } from "./transcript.mjs";
import { catalog } from "./catalogData";
import type { SourceDoc } from "./record";

GlobalWorkerOptions.workerSrc = worker;
export async function readPDF(
  file: File,
  signal: AbortSignal,
): Promise<SourceDoc> {
  if (!file.size || file.size > 5 * 1024 * 1024 || !/\.pdf$/i.test(file.name))
    throw Error();
  const data = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  // Text extraction only. Do not render or execute document content.
  const task = getDocument({
    data,
    useWorkerFetch: false,
    disableFontFace: true,
    useWasm: false,
    verbosity: VerbosityLevel.ERRORS,
  });
  const cancel = () => void task.destroy();
  signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 15000);
  try {
    const doc = await task.promise;
    if (doc.numPages > 12) throw Error();
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      text += assemble(content.items, page.view[2]) + "\f";
      if (text.length > 1024 * 1024) throw Error();
    }
    const parsed = parseLayout(text, [], catalog);
    if (
      !parsed.courses.length &&
      !parsed.exams?.length &&
      !parsed.awards?.length &&
      !parsed.total
    )
      throw Error();
    return parsed;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    await task.destroy();
  }
}
