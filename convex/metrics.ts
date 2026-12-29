import { ConvexError, v } from "convex/values";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import { canonicalStep, steps } from "./setup.ts";
import { readerEvent, readerRate } from "./schema.ts";
import { readerCode, summarize } from "./metricSummary.ts";

export const record = internalMutation({
  args: { ...readerEvent, studentId: v.optional(v.id("students")) },
  handler: async (ctx, { studentId, ...event }) => {
    const student = studentId && (await ctx.db.get(studentId));
    const user = student?.userId && (await ctx.db.get(student.userId));
    if (studentId && user?.status !== "active") event.student = "";
    await ctx.db.insert("readerUsage", {
      ...event,
      tracked: !!studentId,
      ...(user?.tester ? { tester: true } : {}),
      at: Date.now(),
      historical: false,
    });
  },
});

const sources = [
  ["transcripts", "school"],
  ["teasTranscripts", "teas"],
  ["supplementalDocuments", "supplemental"],
  ["courseSyllabi", "syllabus"],
] as const;

// Recovery and the cursor commit together. Concurrent refreshes or retries
// cannot insert the same page twice. The first live event is written before
// the corresponding file is accepted, including delayed name confirmations.
export const recover = internalMutation({
  args: {},
  handler: async (ctx) => {
    const state = await ctx.db.query("readerImport").unique();
    const source = state?.source ?? 0;
    if (source >= sources.length) return true;
    const before =
      state?.before ??
      (await ctx.db.query("readerUsage").first())?.at ??
      Date.now();
    const [table, process] = sources[source];
    const { page, isDone, continueCursor } = await ctx.db
      .query(table)
      .paginate({
        cursor: state?.cursor ?? null,
        numItems: 100,
        maximumBytesRead: 4_000_000,
      });
    for (const row of page) {
      // Syllabi are saved only after a successful Reducto check. The old
      // syllabus table retained no pages. Never re-open or re-send PDFs.
      const syllabus = "anchor" in row;
      const at = syllabus ? row.uploadedAt : row.file?.uploadedAt;
      if (at == null || at >= before) continue;
      const reading = syllabus ? undefined : row.file?.reading;
      if (!syllabus && reading?.method !== "reducto") continue;
      const pages = reading?.pages;
      const profile = await ctx.db.get(row.studentId);
      const student =
        profile?.userId &&
        (await ctx.db.get(profile.userId))?.status === "active"
          ? await readerCode(row.studentId)
          : "";
      await ctx.db.insert("readerUsage", {
        student,
        process,
        at,
        historical: true,
        ...(pages && Number.isSafeInteger(pages) && pages > 0 ? { pages } : {}),
      });
    }
    const next = {
      before,
      source: source + Number(isDone),
      cursor: isDone ? null : continueCursor,
    };
    if (state) await ctx.db.replace(state._id, next);
    else await ctx.db.insert("readerImport", next);
    return next.source >= sources.length;
  },
});

export const saveRate = internalMutation({
  args: readerRate,
  handler: async (ctx, rate) => {
    if (!Number.isFinite(rate.usd) || rate.usd < 0 || rate.usd > 10000)
      throw new ConvexError("Enter a valid USD rate.");
    const current = await ctx.db.query("readerPricing").unique();
    if (current) await ctx.db.replace(current._id, rate);
    else await ctx.db.insert("readerPricing", rate);
  },
});

function emptyStudents() {
  return {
    total: 0,
    joined: 0,
    completed: 0,
    finished: 0,
    steps: steps.map((step) => ({ step, count: 0 })),
  };
}

// A student's pending reading can be large. Only aggregate counts leave each page.
export const studentPage = internalQuery({
  args: {
    cursor: v.union(v.string(), v.null()),
    since: v.number(),
    asOf: v.number(),
  },
  handler: async (ctx, { cursor, since, asOf }) => {
    const result = emptyStudents();
    const { page, continueCursor, isDone } = await ctx.db
      .query("students")
      .withIndex("by_creation_time", (q) => q.lte("_creationTime", asOf))
      .paginate({ cursor, numItems: 100, maximumBytesRead: 4_000_000 });
    const users = await Promise.all(
      page.map((s) => (s.userId ? ctx.db.get(s.userId) : null)),
    );
    for (const [index, s] of page.entries()) {
      const user = users[index];
      if (user?.role !== "student" || user.status !== "active" || user.tester)
        continue;
      result.total++;
      if (s._creationTime >= since) result.joined++;
      if (s.completedAt != null) {
        result.completed++;
        if (s.completedAt >= since && s.completedAt <= asOf) result.finished++;
      } else {
        result.steps[steps.indexOf(canonicalStep(s.currentStep))].count++;
      }
    }
    return { result, continueCursor, isDone };
  },
});

const maxRuns = 10000;
export const usage = internalQuery({
  args: { since: v.number(), asOf: v.number() },
  handler: async (ctx, { since, asOf }) => {
    const pricing = await ctx.db.query("readerPricing").unique();
    const rate = pricing
      ? { unit: pricing.unit, usd: pricing.usd }
      : { unit: "page" as const, usd: 0.01 };
    const runs = await ctx.db
      .query("readerUsage")
      .withIndex("by_time", (q) => q.gte("at", since).lte("at", asOf))
      .order("desc")
      .take(maxRuns + 1);
    if (runs.length > maxRuns)
      throw new ConvexError("More than 10,000 reads. Choose a shorter period.");
    // Retain actual provider costs, even after a reset or change of designation.
    return {
      ...summarize(
        runs.filter((r) => !r.tester),
        rate,
        !pricing,
      ),
      testing: summarize(
        runs.filter((r) => r.tester),
        rate,
      ).total,
    };
  },
});

type Report = {
  days: number;
  asOf: number;
  students: ReturnType<typeof emptyStudents>;
  usage: ReturnType<typeof summarize> & {
    testing?: ReturnType<typeof summarize>["total"];
  };
};
export const overview = internalAction({
  args: {
    days: v.union(v.literal(0), v.literal(7), v.literal(30), v.literal(90)),
  },
  handler: async (ctx, { days }): Promise<Report> => {
    let complete = false;
    while (!complete)
      complete = await ctx.runMutation(internal.metrics.recover, {});
    const asOf = Date.now(),
      since = days ? asOf - days * 86_400_000 : 0;
    const students = emptyStudents();
    let cursor: string | null = null;
    do {
      const batch: {
        result: typeof students;
        continueCursor: string;
        isDone: boolean;
      } = await ctx.runQuery(internal.metrics.studentPage, {
        cursor,
        since,
        asOf,
      });
      for (const key of ["total", "joined", "completed", "finished"] as const)
        students[key] += batch.result[key];
      students.steps.forEach(
        (item, i) => (item.count += batch.result.steps[i].count),
      );
      cursor = batch.isDone ? null : batch.continueCursor;
    } while (cursor);
    return {
      days,
      asOf,
      students,
      usage: await ctx.runQuery(internal.metrics.usage, { since, asOf }),
    };
  },
});
