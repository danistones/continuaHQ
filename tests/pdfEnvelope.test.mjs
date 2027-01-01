import assert from "node:assert/strict";
import test from "node:test";
import { PDFDocument, PDFName, PDFNumber } from "pdf-lib";
import { checkPdfReader, pageCount } from "../convex/pdfEnvelope.ts";

async function sample(count, useObjectStreams = true) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < count; i++) doc.addPage();
  return (await doc.save({ useObjectStreams })).buffer;
}

const workerFailure = async () => {
  throw new Error("Cannot load the server's PDF worker");
};

test("the deployed reader probe accepts up to 40 pages and rejects invalid input", async () => {
  assert.deepEqual(await checkPdfReader(), {
    pdfJs: true,
    onePage: true,
    atLimit: true,
    overLimit: true,
    invalid: true,
    fallback: true,
  });
});

test("a worker failure still checks plain and compressed PDFs without detaching the original", async () => {
  for (const count of [1, 40, 41]) {
    const bytes = await sample(count, count !== 1);
    const original = bytes.slice(0);
    const expected =
      count > 40
        ? "This PDF has 41 pages. Upload a PDF with up to 40 pages."
        : count;
    assert.equal(await pageCount(bytes, workerFailure), expected);
    assert.equal(await pageCount(bytes), expected);
    assert.deepEqual(bytes, original);
  }
});

test("do not turn password or malformed PDF rejections into successful uploads", async () => {
  const bytes = await sample(1);
  for (const name of [
    "PasswordException",
    "InvalidPDFException",
    "FormatError",
  ]) {
    const result = await pageCount(bytes, async () => {
      throw Object.assign(new Error("private details"), { name });
    });
    assert.match(
      result,
      name === "PasswordException" ? /password/ : /fresh copy/,
    );
    assert.doesNotMatch(result, /private details/);
  }
});

test("incomplete or inconsistent files cannot pass during a reader outage", async () => {
  const bytes = await sample(1);
  assert.match(
    await pageCount(bytes.slice(0, -10), workerFailure),
    /fresh copy/,
  );
  const pdf = await PDFDocument.load(bytes);
  pdf.catalog.Pages().set(PDFName.of("Count"), PDFNumber.of(9));
  assert.match(
    await pageCount((await pdf.save()).buffer, workerFailure),
    /fresh copy/,
  );
  const fake = new TextEncoder().encode("%PDF-1.5\n%%EOF");
  assert.match(await pageCount(fake.buffer, workerFailure), /couldn’t check/);
});
