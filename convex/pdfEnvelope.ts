"use node";

import { PDFDocument } from "pdf-lib";
import { assertPdfHealth } from "./pdfHealth.ts";

const limit = 40;
const invalid =
  "We couldn’t read this PDF. Download a fresh copy and try again.";
const unavailable =
  "We couldn’t check this PDF right now. Please try again in a few minutes.";
const password =
  "This PDF asks for a password. Upload a copy that opens without one.";

async function pdfJsCount(bytes: ArrayBuffer) {
  const { getDocument, VerbosityLevel } =
    await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    // PDF.js can transfer its buffer to a worker. Keep the upload intact.
    data: new Uint8Array(bytes.slice(0)),
    useWorkerFetch: false,
    disableFontFace: true,
    useWasm: false,
    verbosity: VerbosityLevel.ERRORS,
    stopAtErrors: true,
  });
  try {
    return (await task.promise).numPages;
  } finally {
    // A worker teardown failure must not replace the actual result or error.
    await task.destroy().catch(() => {});
  }
}

async function bundledCount(bytes: ArrayBuffer) {
  // Independent of the server's external packages and native canvas bindings.
  // Never ignore encryption, extract text, or re-save the student's document.
  const pdf = await PDFDocument.load(bytes, {
    updateMetadata: false,
    throwOnInvalidObject: true,
  });
  const pages = pdf.getPageCount();
  return pages === pdf.catalog.Pages().Count().asNumber() ? pages : 0;
}

function validate(count: number) {
  if (!Number.isSafeInteger(count) || count < 1) return invalid;
  if (count > limit)
    return `This PDF has ${count} pages. Upload a PDF with up to ${limit} pages.`;
  return count;
}

// Only these controlled messages may reach the client. Keep explicit PDF.js
// rejections final. An unavailable worker is not evidence of a locked file.
export async function pageCount(bytes: ArrayBuffer, read = pdfJsCount) {
  const header = new TextDecoder().decode(bytes.slice(0, 1024));
  if (!header.includes("%PDF-")) return invalid;
  try {
    return validate(await read(bytes));
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === "PasswordException") return password;
      if (error.name === "InvalidPDFException" || error.name === "FormatError")
        return invalid;
    }
    if (!new TextDecoder().decode(bytes.slice(-1024)).includes("%%EOF"))
      return invalid;
    try {
      return validate(await bundledCount(bytes));
    } catch {
      return unavailable;
    }
  }
}

// Internal deployment probe. No student ID, storage access or provider call.
export async function checkPdfReader() {
  const doc = await PDFDocument.create();
  async function sample(n: number) {
    while (doc.getPageCount() < n) doc.addPage();
    const data = await doc.save();
    return new Uint8Array(data).buffer;
  }
  const one = await sample(1);
  const forty = await sample(40);
  const over = await sample(41);
  const tooLong = "This PDF has 41 pages. Upload a PDF with up to 40 pages.";
  const unavailableWorker = async (): Promise<number> => {
    throw new Error("Simulated worker outage");
  };
  const results = {
    pdfJs: await pdfJsCount(one).then(
      (n) => n === 1,
      () => false,
    ),
    onePage: (await pageCount(one)) === 1,
    atLimit: (await pageCount(forty)) === 40,
    overLimit: (await pageCount(over)) === tooLong,
    invalid: (await pageCount(new ArrayBuffer(0))) === invalid,
    fallback:
      (await pageCount(one, unavailableWorker)) === 1 &&
      (await pageCount(over, unavailableWorker)) === tooLong,
  };
  // Scheduled actions must fail visibly in Convex, even when a fallback
  // masked a PDF.js outage during the ordinary page-count checks.
  assertPdfHealth(results);
  return results;
}
