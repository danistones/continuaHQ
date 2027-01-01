import { v } from "convex/values";
import { internal } from "./_generated/api.js";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server.js";
import { assertPdfHealth, failedChecks, type checks } from "./pdfHealth.ts";
import { failure, type PdfSnapshot } from "./pdfStatus.ts";

// A singleton holds only the latest result and most recent incident. The
// transaction serializes overlapping cron and deployment checks.
export const record = internalMutation({
  args: { startedAt: v.number(), failed: v.array(failure) },
  handler: async (ctx, { startedAt, failed }) => {
    const previous = await ctx.db.query("pdfUploadStatus").unique();
    if (previous && previous.startedAt >= startedAt) return;
    const checkedAt = Date.now();
    const last = previous?.incident;
    const active = last && last.recoveredAt === undefined ? last : undefined;
    const incident = failed.length
      ? {
          since: active?.since ?? checkedAt,
          lastFailedAt: checkedAt,
          count: (active?.count ?? 0) + 1,
          failed,
        }
      : active
        ? { ...active, recoveredAt: checkedAt }
        : last;
    const row = {
      startedAt,
      checkedAt,
      incident,
      lastPassedAt: failed.length ? previous?.lastPassedAt : checkedAt,
    };
    if (previous) await ctx.db.replace(previous._id, row);
    else await ctx.db.insert("pdfUploadStatus", row);
  },
});

export const status = internalQuery({
  args: {},
  handler: async (ctx): Promise<PdfSnapshot> => {
    const row = await ctx.db.query("pdfUploadStatus").unique();
    return {
      asOf: Date.now(),
      checkedAt: row?.checkedAt,
      lastPassedAt: row?.lastPassedAt,
      incident: row?.incident,
    };
  },
});

// The monitor runs outside Node so even a failure to load the reader is
// recorded. Never pass through raw exceptions from the runtime.
export const run = internalAction({
  args: {},
  handler: async (ctx): Promise<Record<(typeof checks)[number], boolean>> => {
    const startedAt = Date.now();
    const result = await ctx
      .runAction(internal.documentReader.pdfHealth, {})
      .catch(() => null);
    await ctx.runMutation(internal.pdfMonitor.record, {
      startedAt,
      failed: result ? failedChecks(result) : ["probe"],
    });
    if (!result) throw new Error("The PDF upload probe could not run.");
    assertPdfHealth(result);
    return result;
  },
});
