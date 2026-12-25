"use node";

import "reductoai/shims/web";
import Reducto, { toFile } from "reductoai";
import { v, ConvexError } from "convex/values";
import { internalAction } from "./_generated/server.js";
import { evidenceRegions } from "../program-review/evidenceRegions.ts";
import { reductoPages } from "../program-review/reducto.mjs";
import { interpret } from "../src/onboarding/interpret.ts";
import { reading } from "./readings.ts";
import { classify } from "./classify.ts";
import { checkIssuer } from "./documentIdentity.ts";
import { maxBytes } from "./setup.ts";

// Only inspect the PDF envelope locally. Do not extract text or fall back to
// a second reader. Keep the original buffer intact for the vendor and storage.
async function pageCount(bytes: ArrayBuffer) {
  const { getDocument, VerbosityLevel } =
    await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: new Uint8Array(bytes.slice(0)),
    useWorkerFetch: false,
    disableFontFace: true,
    useWasm: false,
    verbosity: VerbosityLevel.ERRORS,
    stopAtErrors: true,
  });
  try {
    const { numPages } = await task.promise;
    if (!numPages || numPages > 40) throw Error();
    return numPages;
  } finally {
    await task.destroy();
  }
}

async function read(bytes: ArrayBuffer, count: number) {
  const apiKey = process.env.REDUCTO_API_KEY;
  if (!apiKey) throw Error();
  const client = new Reducto({
    apiKey,
    baseURL: "https://platform.reducto.ai",
    maxRetries: 0,
    timeout: 85000,
  });
  // Send only the PDF. Never forward the original filename, student ID or answers.
  const upload = await client.upload({
    file: await toFile(new Uint8Array(bytes), "record.pdf", {
      type: "application/pdf",
    }),
  });
  try {
    const job = await client.parse.run({
      input: upload.file_id,
      settings: { model: "r-1", persist_results: false },
      formatting: { table_output_format: "md" },
    });
    if (!("result" in job) || job.usage.num_pages !== count) throw Error();
    let result = job.result;
    if (result.type === "url") {
      if (!result.url.startsWith("https://")) throw Error();
      const response = await fetch(result.url, {
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error();
      result = await response.json();
    }
    const chunks = Array.isArray(result)
      ? result
      : "chunks" in result
        ? result.chunks
        : [];
    const pages: string[] = reductoPages(chunks);
    if (pages.length > count || pages.join("").length > 1024 * 1024)
      throw Error();
    while (pages.length < count) pages.push("");
    return { pages, chunks };
  } finally {
    // Deletion depends on the vendor plan. Disclose possible retention before consent.
    await client
      .deleteUpload(upload.file_id, { timeout: 5000 })
      .catch(() => {});
  }
}

export const inspect = internalAction({
  args: {
    bytes: v.bytes(),
    consent: v.object({ version: v.literal("account-v2"), at: v.number() }),
    school: v.optional(v.string()),
    campusName: v.optional(v.string()),
    syllabus: v.optional(v.boolean()),
    slot: v.union(
      v.literal("school"),
      v.literal("teas"),
      v.literal("supplemental"),
    ),
  },
  returns: reading,
  handler: async (
    _ctx,
    { bytes, slot, school, campusName, consent, syllabus },
  ) => {
    if (bytes.byteLength > maxBytes)
      throw new ConvexError("Choose a PDF up to 5 MB.");
    const count = await pageCount(bytes).catch(() => {
      throw new ConvexError(
        "Couldn’t open this PDF. Use an unlocked PDF with up to 40 pages.",
      );
    });
    const { pages, chunks } = await read(bytes, count).catch(() => {
      throw new ConvexError(
        "Reducto couldn’t process this PDF. Nothing was saved in Continua. Try again later.",
      );
    });
    const result = classify(pages, interpret(pages, slot, false), slot);
    if (syllabus) {
      const text = pages.join(" ").replace(/\s+/g, " ");
      if (
        slot !== "supplemental" ||
        result.record ||
        !(
          /\b(?:syllab(?:us|i)|course outline|course guide)\b/i.test(text) ||
          (/\b(?:course description|learning (?:objectives|outcomes))\b/i.test(
            text,
          ) &&
            /\b(?:grading|assignments|instructor|office hours)\b/i.test(text))
        )
      )
        throw new ConvexError(
          "Choose a course syllabus or course outline PDF.",
        );
    }
    result.method = "reducto";
    result.consent = consent;
    const regions = evidenceRegions(result, chunks);
    if (regions.length && JSON.stringify({ ...result, regions }).length < 59000)
      result.regions = regions;
    if (slot !== "school") return result;
    if (!school) throw new ConvexError("Select an issuing college.");
    return checkIssuer(school, pages, result, campusName);
  },
});
