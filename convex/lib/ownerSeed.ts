import type { MutationCtx } from "../_generated/server";

const PROGRAMS = [
  {
    institutionSlug: "harbor-college",
    institutionName: "Harbor College",
    programName: "ADN pilot",
    stage: "live" as const,
    students: 4,
    synthetic: true,
  },
  {
    institutionSlug: "cedar-ridge",
    institutionName: "Cedar Ridge College",
    programName: "ADN onboarding",
    stage: "onboarding" as const,
    students: 1,
    synthetic: true,
  },
  {
    institutionSlug: "lumen-bay",
    institutionName: "Lumen Bay College",
    programName: "ADN prospect",
    stage: "prospect" as const,
    students: 0,
    synthetic: true,
  },
];

const STUDENTS = [
  { handle: "STU-1042", institutionSlug: "harbor-college", programName: "ADN pilot", status: "active" as const, runs: 6, lastActive: "2026-12-09" },
  { handle: "STU-1048", institutionSlug: "harbor-college", programName: "ADN pilot", status: "active" as const, runs: 3, lastActive: "2026-12-08" },
  { handle: "STU-1101", institutionSlug: "harbor-college", programName: "ADN pilot", status: "invited" as const, runs: 0, lastActive: "—" },
  { handle: "STU-1114", institutionSlug: "harbor-college", programName: "ADN pilot", status: "paused" as const, runs: 2, lastActive: "2026-11-30" },
  { handle: "STU-2204", institutionSlug: "cedar-ridge", programName: "ADN onboarding", status: "active" as const, runs: 1, lastActive: "2026-12-07" },
];

const RUNS = [
  { runKey: "RUN-3101", agent: "program-guide", status: "completed" as const, latencyMs: 840, steps: 4, provider: "atlas", model: "atlas-small", studentHandle: "STU-1042", actor: "student", beneficiary: "STU-1042", attempt: 1, startedAt: "2026-12-09T16:02:00Z", period: "2026-12", sanitized: true },
  { runKey: "RUN-3102", agent: "plan-review", status: "completed" as const, latencyMs: 1260, steps: 6, provider: "atlas", model: "atlas-small", studentHandle: "STU-1042", actor: "student", beneficiary: "STU-1042", attempt: 1, startedAt: "2026-12-09T16:10:00Z", period: "2026-12", sanitized: true },
  { runKey: "RUN-3103", agent: "transcript-intake", status: "failed" as const, latencyMs: 2100, steps: 3, provider: "northstar", model: "northstar-mini", studentHandle: "STU-1048", actor: "staff", beneficiary: "STU-1048", attempt: 1, startedAt: "2026-12-08T18:22:00Z", period: "2026-12", failureReason: "Provider timed out", sanitized: true },
  { runKey: "RUN-3104", agent: "transcript-intake", status: "completed" as const, latencyMs: 1740, steps: 5, provider: "northstar", model: "northstar-mini", studentHandle: "STU-1048", actor: "staff", beneficiary: "STU-1048", attempt: 2, parentRunKey: "RUN-3103", startedAt: "2026-12-08T18:24:00Z", period: "2026-12", sanitized: true },
  { runKey: "RUN-3105", agent: "session-brief", status: "running" as const, latencyMs: 420, steps: 2, provider: "atlas", model: "atlas-small", actor: "system", attempt: 1, startedAt: "2026-12-10T01:00:00Z", period: "2026-12", sanitized: true },
  { runKey: "RUN-3106", agent: "program-guide", status: "completed" as const, latencyMs: 910, steps: 4, provider: "lumen", model: "lumen-chat", studentHandle: "STU-2204", actor: "student", beneficiary: "STU-2204", attempt: 1, startedAt: "2026-12-07T15:40:00Z", period: "2026-12", sanitized: true },
  { runKey: "RUN-3090", agent: "plan-review", status: "completed" as const, latencyMs: 1320, steps: 5, provider: "atlas", model: "atlas-small", studentHandle: "STU-1114", actor: "student", beneficiary: "STU-1114", attempt: 1, startedAt: "2026-11-30T17:05:00Z", period: "2026-11", sanitized: true },
  { runKey: "RUN-3107", agent: "eval-harness", status: "failed" as const, latencyMs: 640, steps: 2, provider: "lumen", model: "lumen-chat", actor: "system", attempt: 1, startedAt: "2026-12-09T22:11:00Z", period: "2026-12", failureReason: "Eval case mismatched", sanitized: true },
];

const LEDGER = [
  { entryKey: "LED-1", runKey: "RUN-3101", studentHandle: "STU-1042", agent: "program-guide", provider: "atlas", model: "atlas-small", units: 1200, costStatus: "known" as const, costMicros: 18000, allocation: "student" as const, attempt: 1, period: "2026-12" },
  { entryKey: "LED-2", runKey: "RUN-3102", studentHandle: "STU-1042", agent: "plan-review", provider: "atlas", model: "atlas-small", units: 2400, costStatus: "known" as const, costMicros: 36000, allocation: "student" as const, attempt: 1, period: "2026-12" },
  { entryKey: "LED-3", runKey: "RUN-3103", studentHandle: "STU-1048", agent: "transcript-intake", provider: "northstar", model: "northstar-mini", units: 800, costStatus: "unknown" as const, allocation: "student" as const, attempt: 1, period: "2026-12" },
  { entryKey: "LED-4", runKey: "RUN-3104", studentHandle: "STU-1048", agent: "transcript-intake", provider: "northstar", model: "northstar-mini", units: 1600, costStatus: "known" as const, costMicros: 42000, allocation: "student" as const, attempt: 2, period: "2026-12" },
  { entryKey: "LED-5", runKey: "RUN-3105", agent: "session-brief", provider: "atlas", model: "atlas-small", units: 400, costStatus: "pending" as const, allocation: "shared" as const, attempt: 1, period: "2026-12" },
  { entryKey: "LED-6", runKey: "RUN-3106", studentHandle: "STU-2204", agent: "program-guide", provider: "lumen", model: "lumen-chat", units: 900, costStatus: "known" as const, costMicros: 0, allocation: "student" as const, attempt: 1, period: "2026-12" },
  { entryKey: "LED-7", runKey: "RUN-3090", studentHandle: "STU-1114", agent: "plan-review", provider: "atlas", model: "atlas-small", units: 1500, costStatus: "known" as const, costMicros: 22500, allocation: "student" as const, attempt: 1, period: "2026-11" },
  { entryKey: "LED-8", runKey: "RUN-3107", agent: "eval-harness", provider: "lumen", model: "lumen-chat", units: 300, costStatus: "unknown" as const, allocation: "unallocated" as const, attempt: 1, period: "2026-12" },
];

export async function clearOwnerDemo(ctx: MutationCtx): Promise<void> {
  const tables = [
    "ownerPrograms",
    "ownerStudents",
    "ownerRuns",
    "ownerLedger",
    "ownerRateCards",
    "ownerInvoices",
    "ownerBudgets",
    "ownerFlags",
    "ownerHealth",
    "ownerSwitches",
    "ownerState",
  ] as const;
  for (const table of tables) {
    const rows = await ctx.db.query(table).collect();
    for (const row of rows) await ctx.db.delete(table, row._id);
  }
}

export async function seedOwnerDemo(ctx: MutationCtx, resetCount = 0): Promise<void> {
  for (const row of PROGRAMS) await ctx.db.insert("ownerPrograms", row);
  for (const row of STUDENTS) await ctx.db.insert("ownerStudents", row);
  for (const row of RUNS) await ctx.db.insert("ownerRuns", row);
  for (const row of LEDGER) await ctx.db.insert("ownerLedger", row);

  await ctx.db.insert("ownerRateCards", { provider: "atlas", model: "atlas-small", unit: "1k tokens", rateMicros: 15000, effectiveFrom: "2026-11-01", status: "current" });
  await ctx.db.insert("ownerRateCards", { provider: "northstar", model: "northstar-mini", unit: "1k tokens", rateMicros: 26000, effectiveFrom: "2026-10-15", status: "current" });
  await ctx.db.insert("ownerRateCards", { provider: "lumen", model: "lumen-chat", unit: "1k tokens", rateMicros: 12000, effectiveFrom: "2026-09-01", status: "current" });

  await ctx.db.insert("ownerInvoices", { provider: "atlas", period: "2026-11", amountStatus: "known", amountMicros: 22500, reconciled: true });
  await ctx.db.insert("ownerInvoices", { provider: "northstar", period: "2026-12", amountStatus: "pending", reconciled: false });
  await ctx.db.insert("ownerInvoices", { provider: "lumen", period: "2026-12", amountStatus: "unknown", reconciled: false });

  await ctx.db.insert("ownerBudgets", { scope: "pilot", label: "Synthetic pilot", limitMicros: 50_000_000, period: "2026-12" });
  await ctx.db.insert("ownerBudgets", { scope: "harbor-college", label: "Harbor College", limitMicros: 20_000_000, period: "2026-12" });

  await ctx.db.insert("ownerFlags", { key: "demo-directory", label: "Pseudonymous student directory", enabled: true, scope: "owner" });
  await ctx.db.insert("ownerFlags", { key: "cost-alerts", label: "Budget alerts", enabled: true, scope: "owner" });
  await ctx.db.insert("ownerFlags", { key: "run-retry", label: "Bounded run retries", enabled: true, scope: "operations" });

  await ctx.db.insert("ownerHealth", { name: "Atlas", kind: "provider", status: "healthy", detail: "Synthetic provider checks passed.", latencyMs: 180 });
  await ctx.db.insert("ownerHealth", { name: "Northstar", kind: "provider", status: "degraded", detail: "Timeouts on transcript intake.", latencyMs: 2100 });
  await ctx.db.insert("ownerHealth", { name: "Lumen", kind: "provider", status: "healthy", detail: "No live calls. Fixture latency only.", latencyMs: 240 });
  await ctx.db.insert("ownerHealth", { name: "Release 2026.12", kind: "release", status: "healthy", detail: "Demo release is current." });
  await ctx.db.insert("ownerHealth", { name: "Guide eval", kind: "eval", status: "healthy", detail: "12 of 12 synthetic cases passed." });
  await ctx.db.insert("ownerHealth", { name: "Intake eval", kind: "eval", status: "degraded", detail: "1 synthetic case failed." });

  await ctx.db.insert("ownerSwitches", { key: "northstar", label: "Pause Northstar calls", engaged: false, provider: "northstar" });
  await ctx.db.insert("ownerSwitches", { key: "retries", label: "Pause automatic retries", engaged: false, provider: "all" });

  await ctx.db.insert("ownerState", { key: "dashboard", seededAt: Date.now(), resetCount, demoOnly: true });
}
