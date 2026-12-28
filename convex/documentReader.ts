"use node";

import "reductoai/shims/web";
import Reducto, { toFile } from "reductoai";
import { v, ConvexError } from "convex/values";
import { internal } from "./_generated/api.js";
import { readerCode } from "./metricSummary.ts";
import { clean, remember } from "./providerCleanup.ts";
import type { Id } from "./_generated/dataModel";
import { internalAction, type ActionCtx } from "./_generated/server.js";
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

type Meter = {
  pages?: number;
  credits?: number;
  cleanupFailed: boolean;
  failed: boolean;
  attempted?: boolean;
};
async function read(
  ctx: ActionCtx,
  studentId: Id<"students">,
  consentAt: number,
  bytes: ArrayBuffer,
  count: number,
  meter: Meter,
) {
  const apiKey = process.env.REDUCTO_API_KEY;
  if (!apiKey) throw Error();
  const client = new Reducto({
    apiKey,
    baseURL: "https://platform.reducto.ai",
    maxRetries: 0,
    timeout: 85000,
  });
  // Send only the PDF. Never forward the original filename, student ID or answers.
  const reserve = (kind: "upload" | "job") =>
    ctx.runMutation(internal.providerTasks.reserve, {
      studentId,
      consentAt,
      kind,
    });
  const source = await reserve("upload");
  let parse: Id<"deletionTasks"> | undefined;
  meter.attempted = true;
  meter.cleanupFailed = true;
  const upload = await client.upload({
    file: await toFile(new Uint8Array(bytes), "record.pdf", {
      type: "application/pdf",
    }),
  });
  try {
    await remember(ctx, source, "upload", upload.file_id);
    parse = await reserve("job");
    const job = await client.parse.run({
      input: upload.file_id,
      settings: { model: "r-1", persist_results: false },
      formatting: { table_output_format: "md" },
    });
    if ("job_id" in job && job.job_id)
      await remember(ctx, parse, "job", job.job_id);
    if (!("result" in job)) throw Error();
    const { num_pages, credits } = job.usage;
    if (Number.isSafeInteger(num_pages) && num_pages >= 0)
      meter.pages = num_pages;
    if (credits != null && Number.isFinite(credits) && credits >= 0)
      meter.credits = credits;
    if (num_pages !== count) throw Error();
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
    meter.failed = false;
    return { pages, chunks };
  } finally {
    // Deletion depends on the vendor plan. Disclose possible retention before consent.
    const results = await Promise.all(
      [source, parse].map((id) =>
        id ? clean(ctx, id, 0).catch(() => false) : true,
      ),
    );
    meter.cleanupFailed = results.includes(false);
  }
}

export const inspect = internalAction({
  args: {
    studentId: v.id("students"),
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
    ctx,
    { studentId, bytes, slot, school, campusName, consent, syllabus },
  ) => {
    if (bytes.byteLength > maxBytes)
      throw new ConvexError("Choose a PDF up to 5 MB.");
    const count = await pageCount(bytes).catch(() => {
      throw new ConvexError(
        "Couldn’t open this PDF. Use an unlocked PDF with up to 40 pages.",
      );
    });
    const started = Date.now();
    const meter: Meter = { failed: true, cleanupFailed: false };
    const { pages, chunks } = await read(
      ctx,
      studentId,
      consent.at,
      bytes,
      count,
      meter,
    )
      .finally(async () => {
        // Meter the provider attempt even when a later issuer or name check fails.
        // A pending name confirmation reuses this read. Never send IDs to Reducto.
        const { attempted, ...counts } = meter;
        if (!attempted) return;
        await readerCode(studentId)
          .then((student) =>
            ctx.runMutation(internal.metrics.record, {
              student,
              studentId,
              process: syllabus ? "syllabus" : slot,
              duration: Date.now() - started,
              ...counts,
            }),
          )
          .catch(() => {
            console.warn("Could not record reader usage.");
          });
      })
      .catch(() => {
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
