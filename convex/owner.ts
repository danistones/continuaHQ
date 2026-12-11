import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { recordAudit, requirePermission } from "./lib/access";
import { externalEffectsEnabled } from "./lib/effects";
import { budgetAlert, formatCost, sumKnown } from "./lib/ownerCost";
import { clearOwnerDemo, seedOwnerDemo } from "./lib/ownerSeed";
import type { MutationCtx, QueryCtx } from "./_generated/server";

const denied = v.union(
  v.object({ status: v.literal("unauthenticated") }),
  v.object({ status: v.literal("incomplete") }),
  v.object({ status: v.literal("permission-denied") }),
);

async function requireFounder(ctx: QueryCtx | MutationCtx, permission: "owner.dashboard" | "owner.usage") {
  const check = await requirePermission(ctx, permission);
  if (!check.ok) return check;
  if (check.roleKey !== "founder") {
    return { ok: false as const, reason: "permission-denied" as const };
  }
  return check;
}

function gate(reason: "unauthenticated" | "incomplete" | "permission-denied") {
  if (reason === "unauthenticated") return { status: "unauthenticated" as const };
  if (reason === "incomplete") return { status: "incomplete" as const };
  return { status: "permission-denied" as const };
}

function groupCost<T extends { costStatus: "known" | "pending" | "unknown"; costMicros?: number }>(
  rows: T[],
  key: (row: T) => string,
) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const name = key(row);
    const list = groups.get(name) ?? [];
    list.push(row);
    groups.set(name, list);
  }
  return [...groups.entries()].map(([name, entries]) => {
    const total = sumKnown(entries);
    return {
      name,
      knownMicros: total.knownMicros,
      knownLabel: formatCost("known", total.knownMicros),
      pending: total.pending,
      unknown: total.unknown,
      incomplete: total.incomplete,
      entries: entries.length,
    };
  });
}

export const snapshot = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const access = await requireFounder(ctx, "owner.dashboard");
    if (!access.ok) return gate(access.reason);
    const usage = await requireFounder(ctx, "owner.usage");
    if (!usage.ok) return gate(usage.reason);

    const state = await ctx.db
      .query("ownerState")
      .withIndex("by_key", (q) => q.eq("key", "dashboard"))
      .unique();
    if (!state) return { status: "empty" as const };

    const programs = await ctx.db.query("ownerPrograms").collect();
    const students = await ctx.db.query("ownerStudents").collect();
    const runs = await ctx.db.query("ownerRuns").collect();
    const ledger = await ctx.db.query("ownerLedger").collect();
    const rateCards = await ctx.db.query("ownerRateCards").collect();
    const invoices = await ctx.db.query("ownerInvoices").collect();
    const budgets = await ctx.db.query("ownerBudgets").collect();
    const flags = await ctx.db.query("ownerFlags").collect();
    const health = await ctx.db.query("ownerHealth").collect();
    const switches = await ctx.db.query("ownerSwitches").collect();

    const totals = sumKnown(ledger);
    const december = ledger.filter((row) => row.period === "2026-12");
    const decemberTotal = sumKnown(december);

    return {
      status: "success" as const,
      incompleteCost: totals.incomplete,
      externalEffects: externalEffectsEnabled(),
      resetCount: state.resetCount,
      programs: programs.map((row) => ({
        id: row._id,
        institutionName: row.institutionName,
        institutionSlug: row.institutionSlug,
        programName: row.programName,
        stage: row.stage,
        students: row.students,
      })),
      students: students.map((row) => ({
        id: row._id,
        handle: row.handle,
        institutionSlug: row.institutionSlug,
        programName: row.programName,
        status: row.status,
        runs: row.runs,
        lastActive: row.lastActive,
      })),
      runs: runs.map((row) => ({
        id: row._id,
        runKey: row.runKey,
        agent: row.agent,
        status: row.status,
        latencyMs: row.latencyMs,
        steps: row.steps,
        provider: row.provider,
        model: row.model,
        studentHandle: row.studentHandle ?? null,
        actor: row.actor,
        beneficiary: row.beneficiary ?? null,
        attempt: row.attempt,
        parentRunKey: row.parentRunKey ?? null,
        startedAt: row.startedAt,
        period: row.period,
        failureReason: row.failureReason ?? null,
        sanitized: row.sanitized,
      })),
      ledger: ledger.map((row) => ({
        id: row._id,
        entryKey: row.entryKey,
        runKey: row.runKey,
        studentHandle: row.studentHandle ?? null,
        agent: row.agent,
        provider: row.provider,
        model: row.model,
        units: row.units,
        costStatus: row.costStatus,
        costMicros: row.costMicros ?? null,
        costLabel: formatCost(row.costStatus, row.costMicros),
        allocation: row.allocation,
        attempt: row.attempt,
        period: row.period,
      })),
      costByStudent: groupCost(ledger, (row) => row.studentHandle ?? (row.allocation === "shared" ? "Shared jobs" : "Unallocated")),
      costByAgent: groupCost(ledger, (row) => row.agent),
      costByProvider: groupCost(ledger, (row) => row.provider),
      totals: {
        knownMicros: totals.knownMicros,
        knownLabel: formatCost("known", totals.knownMicros),
        pending: totals.pending,
        unknown: totals.unknown,
        incomplete: totals.incomplete,
      },
      rateCards: rateCards.map((row) => ({
        id: row._id,
        provider: row.provider,
        model: row.model,
        unit: row.unit,
        rateLabel: formatCost("known", row.rateMicros),
        effectiveFrom: row.effectiveFrom,
        status: row.status,
      })),
      invoices: invoices.map((row) => ({
        id: row._id,
        provider: row.provider,
        period: row.period,
        amountStatus: row.amountStatus,
        amountLabel: formatCost(row.amountStatus, row.amountMicros),
        reconciled: row.reconciled,
      })),
      budgets: budgets.map((row) => {
        const scoped = december.filter((entry) =>
          row.scope === "pilot" ? true : entry.studentHandle ? students.find((student) => student.handle === entry.studentHandle)?.institutionSlug === row.scope : false,
        );
        const spent = sumKnown(scoped.length ? scoped : decemberTotal.incomplete ? december : december);
        const used = row.scope === "pilot" ? decemberTotal : sumKnown(scoped);
        return {
          id: row._id,
          scope: row.scope,
          label: row.label,
          limitLabel: formatCost("known", row.limitMicros),
          limitMicros: row.limitMicros,
          knownMicros: used.knownMicros,
          knownLabel: formatCost("known", used.knownMicros),
          pending: used.pending,
          unknown: used.unknown,
          incomplete: used.incomplete,
          alert: budgetAlert(used.knownMicros, row.limitMicros),
          period: row.period,
          spentNote: spent.incomplete ? "incomplete" : "complete",
        };
      }),
      flags: flags.map((row) => ({
        id: row._id,
        key: row.key,
        label: row.label,
        enabled: row.enabled,
        scope: row.scope,
      })),
      health: health.map((row) => ({
        id: row._id,
        name: row.name,
        kind: row.kind,
        status: row.status,
        detail: row.detail,
        latencyMs: row.latencyMs ?? null,
      })),
      switches: switches.map((row) => ({
        id: row._id,
        key: row.key,
        label: row.label,
        engaged: row.engaged,
        provider: row.provider,
      })),
      usage: {
        entries: ledger.length,
        units: ledger.reduce((sum, row) => sum + row.units, 0),
        attempts: ledger.reduce((sum, row) => sum + row.attempt, 0),
        shared: ledger.filter((row) => row.allocation === "shared").length,
      },
    };
  },
});

export const prepare = mutation({
  args: {},
  returns: v.union(denied, v.object({ status: v.literal("ready") }), v.object({ status: v.literal("error"), message: v.string() })),
  handler: async (ctx) => {
    const access = await requireFounder(ctx, "owner.dashboard");
    if (!access.ok) return gate(access.reason);
    if (externalEffectsEnabled()) {
      return { status: "error" as const, message: "Synthetic seeding stays local. External effects must remain off." };
    }
    const state = await ctx.db
      .query("ownerState")
      .withIndex("by_key", (q) => q.eq("key", "dashboard"))
      .unique();
    if (!state) {
      await seedOwnerDemo(ctx, 0);
      await recordAudit(ctx, "owner.seedSynthetic", "dashboard", access.userId);
    }
    return { status: "ready" as const };
  },
});

export const setFlag = mutation({
  args: { key: v.string(), enabled: v.boolean() },
  returns: v.union(denied, v.object({ status: v.literal("ready") }), v.object({ status: v.literal("error"), message: v.string() })),
  handler: async (ctx, args) => {
    const access = await requireFounder(ctx, "owner.dashboard");
    if (!access.ok) return gate(access.reason);
    const flag = await ctx.db
      .query("ownerFlags")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (!flag) return { status: "error" as const, message: "That flag is not in the demo set." };
    await ctx.db.patch("ownerFlags", flag._id, { enabled: args.enabled });
    await recordAudit(ctx, "owner.flag", args.key, access.userId);
    return { status: "ready" as const };
  },
});

export const setSwitch = mutation({
  args: { key: v.string(), engaged: v.boolean() },
  returns: v.union(denied, v.object({ status: v.literal("ready") }), v.object({ status: v.literal("error"), message: v.string() })),
  handler: async (ctx, args) => {
    const access = await requireFounder(ctx, "owner.dashboard");
    if (!access.ok) return gate(access.reason);
    const row = await ctx.db
      .query("ownerSwitches")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();
    if (!row) return { status: "error" as const, message: "That kill switch is not in the demo set." };
    await ctx.db.patch("ownerSwitches", row._id, { engaged: args.engaged });
    await recordAudit(ctx, "owner.killSwitch", args.key, access.userId);
    return { status: "ready" as const };
  },
});

export const retryRun = mutation({
  args: { runKey: v.string() },
  returns: v.union(denied, v.object({ status: v.literal("ready"), runKey: v.string() }), v.object({ status: v.literal("error"), message: v.string() })),
  handler: async (ctx, args) => {
    const access = await requireFounder(ctx, "owner.dashboard");
    if (!access.ok) return gate(access.reason);
    if (externalEffectsEnabled()) {
      return { status: "error" as const, message: "Retries stay local while external effects are off." };
    }
    const switches = await ctx.db.query("ownerSwitches").collect();
    if (switches.some((row) => row.key === "retries" && row.engaged)) {
      return { status: "error" as const, message: "Retries are paused by the kill switch." };
    }
    const run = await ctx.db
      .query("ownerRuns")
      .withIndex("by_run", (q) => q.eq("runKey", args.runKey))
      .unique();
    if (!run || run.status !== "failed") {
      return { status: "error" as const, message: "Only a failed demo run can be retried." };
    }
    const providerSwitch = switches.find((row) => row.provider === run.provider && row.engaged);
    if (providerSwitch) {
      return { status: "error" as const, message: `${run.provider} is paused by a kill switch.` };
    }
    const existing = await ctx.db
      .query("ownerRuns")
      .withIndex("by_run", (q) => q.eq("runKey", `${run.runKey}-R`))
      .unique();
    if (existing) return { status: "ready" as const, runKey: existing.runKey };

    const nextKey = `${run.runKey}-R`;
    await ctx.db.insert("ownerRuns", {
      runKey: nextKey,
      agent: run.agent,
      status: "retrying",
      latencyMs: 0,
      steps: 0,
      provider: run.provider,
      model: run.model,
      studentHandle: run.studentHandle,
      actor: "founder",
      beneficiary: run.beneficiary,
      attempt: run.attempt + 1,
      parentRunKey: run.runKey,
      startedAt: new Date().toISOString(),
      period: run.period,
      sanitized: true,
    });
    await ctx.db.insert("ownerLedger", {
      entryKey: `LED-${nextKey}`,
      runKey: nextKey,
      studentHandle: run.studentHandle,
      agent: run.agent,
      provider: run.provider,
      model: run.model,
      units: 0,
      costStatus: "pending",
      allocation: run.studentHandle ? "student" : "shared",
      attempt: run.attempt + 1,
      period: run.period,
    });
    await recordAudit(ctx, "owner.retry", run.runKey, access.userId);
    return { status: "ready" as const, runKey: nextKey };
  },
});

export const resetDemo = mutation({
  args: { confirmation: v.string() },
  returns: v.union(denied, v.object({ status: v.literal("ready") }), v.object({ status: v.literal("error"), message: v.string() })),
  handler: async (ctx, args) => {
    const access = await requireFounder(ctx, "owner.dashboard");
    if (!access.ok) return gate(access.reason);
    if (args.confirmation !== "RESET DEMO") {
      return { status: "error" as const, message: "Type RESET DEMO to confirm the demo reset." };
    }
    const state = await ctx.db
      .query("ownerState")
      .withIndex("by_key", (q) => q.eq("key", "dashboard"))
      .unique();
    if (state && !state.demoOnly) {
      return { status: "error" as const, message: "Reset is limited to the synthetic demo set." };
    }
    const programs = await ctx.db.query("ownerPrograms").collect();
    if (programs.some((row) => !row.synthetic)) {
      return { status: "error" as const, message: "Reset stopped because a non-demo institution is present." };
    }
    const nextCount = (state?.resetCount ?? 0) + 1;
    await clearOwnerDemo(ctx);
    await seedOwnerDemo(ctx, nextCount);
    await recordAudit(ctx, "owner.resetDemo", "dashboard", access.userId);
    return { status: "ready" as const };
  },
});
