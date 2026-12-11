import type { OwnerSnapshot } from "../apps/web/components/owner/types";

/** Synthetic owner dashboard fixture for Storybook. Not imported by production screens. */
export const OWNER_FIXTURE: OwnerSnapshot = {
  status: "success",
  incompleteCost: true,
  externalEffects: false,
  resetCount: 0,
  programs: [
    { id: "p1", institutionName: "Harbor College", institutionSlug: "harbor-college", programName: "ADN pilot", stage: "live", students: 4 },
    { id: "p2", institutionName: "Cedar Ridge College", institutionSlug: "cedar-ridge", programName: "ADN onboarding", stage: "onboarding", students: 1 },
    { id: "p3", institutionName: "Lumen Bay College", institutionSlug: "lumen-bay", programName: "ADN prospect", stage: "prospect", students: 0 },
  ],
  students: [
    { id: "s1", handle: "STU-1042", institutionSlug: "harbor-college", programName: "ADN pilot", status: "active", runs: 6, lastActive: "2026-12-09" },
    { id: "s2", handle: "STU-1048", institutionSlug: "harbor-college", programName: "ADN pilot", status: "active", runs: 3, lastActive: "2026-12-08" },
    { id: "s3", handle: "STU-1101", institutionSlug: "harbor-college", programName: "ADN pilot", status: "invited", runs: 0, lastActive: "—" },
    { id: "s4", handle: "STU-2204", institutionSlug: "cedar-ridge", programName: "ADN onboarding", status: "active", runs: 1, lastActive: "2026-12-07" },
  ],
  runs: [
    { id: "r1", runKey: "RUN-3101", agent: "program-guide", status: "completed", latencyMs: 840, steps: 4, provider: "atlas", model: "atlas-small", studentHandle: "STU-1042", actor: "student", beneficiary: "STU-1042", attempt: 1, parentRunKey: null, startedAt: "2026-12-09T16:02:00Z", period: "2026-12", failureReason: null, sanitized: true },
    { id: "r2", runKey: "RUN-3103", agent: "transcript-intake", status: "failed", latencyMs: 2100, steps: 3, provider: "northstar", model: "northstar-mini", studentHandle: "STU-1048", actor: "staff", beneficiary: "STU-1048", attempt: 1, parentRunKey: null, startedAt: "2026-12-08T18:22:00Z", period: "2026-12", failureReason: "Provider timed out", sanitized: true },
    { id: "r3", runKey: "RUN-3105", agent: "session-brief", status: "running", latencyMs: 420, steps: 2, provider: "atlas", model: "atlas-small", studentHandle: null, actor: "system", beneficiary: null, attempt: 1, parentRunKey: null, startedAt: "2026-12-10T01:00:00Z", period: "2026-12", failureReason: null, sanitized: true },
    { id: "r4", runKey: "RUN-3090", agent: "plan-review", status: "completed", latencyMs: 1320, steps: 5, provider: "atlas", model: "atlas-small", studentHandle: "STU-1114", actor: "student", beneficiary: "STU-1114", attempt: 1, parentRunKey: null, startedAt: "2026-11-30T17:05:00Z", period: "2026-11", failureReason: null, sanitized: true },
  ],
  ledger: [
    { id: "l1", entryKey: "LED-1", runKey: "RUN-3101", studentHandle: "STU-1042", agent: "program-guide", provider: "atlas", model: "atlas-small", units: 1200, costStatus: "known", costMicros: 18000, costLabel: "$0.018", allocation: "student", attempt: 1, period: "2026-12" },
    { id: "l2", entryKey: "LED-3", runKey: "RUN-3103", studentHandle: "STU-1048", agent: "transcript-intake", provider: "northstar", model: "northstar-mini", units: 800, costStatus: "unknown", costMicros: null, costLabel: "Unknown", allocation: "student", attempt: 1, period: "2026-12" },
    { id: "l3", entryKey: "LED-5", runKey: "RUN-3105", studentHandle: null, agent: "session-brief", provider: "atlas", model: "atlas-small", units: 400, costStatus: "pending", costMicros: null, costLabel: "Pending", allocation: "shared", attempt: 1, period: "2026-12" },
    { id: "l4", entryKey: "LED-6", runKey: "RUN-3106", studentHandle: "STU-2204", agent: "program-guide", provider: "lumen", model: "lumen-chat", units: 900, costStatus: "known", costMicros: 0, costLabel: "$0.00", allocation: "student", attempt: 1, period: "2026-12" },
  ],
  costByStudent: [
    { name: "STU-1042", knownMicros: 18000, knownLabel: "$0.018", pending: 0, unknown: 0, incomplete: false, entries: 1 },
    { name: "STU-1048", knownMicros: 0, knownLabel: "$0.00", pending: 0, unknown: 1, incomplete: true, entries: 1 },
    { name: "Shared jobs", knownMicros: 0, knownLabel: "$0.00", pending: 1, unknown: 0, incomplete: true, entries: 1 },
    { name: "STU-2204", knownMicros: 0, knownLabel: "$0.00", pending: 0, unknown: 0, incomplete: false, entries: 1 },
  ],
  costByAgent: [
    { name: "program-guide", knownMicros: 18000, knownLabel: "$0.018", pending: 0, unknown: 0, incomplete: false, entries: 2 },
    { name: "transcript-intake", knownMicros: 0, knownLabel: "$0.00", pending: 0, unknown: 1, incomplete: true, entries: 1 },
    { name: "session-brief", knownMicros: 0, knownLabel: "$0.00", pending: 1, unknown: 0, incomplete: true, entries: 1 },
  ],
  costByProvider: [
    { name: "atlas", knownMicros: 18000, knownLabel: "$0.018", pending: 1, unknown: 0, incomplete: true, entries: 2 },
    { name: "northstar", knownMicros: 0, knownLabel: "$0.00", pending: 0, unknown: 1, incomplete: true, entries: 1 },
    { name: "lumen", knownMicros: 0, knownLabel: "$0.00", pending: 0, unknown: 0, incomplete: false, entries: 1 },
  ],
  totals: { knownMicros: 18000, knownLabel: "$0.018", pending: 1, unknown: 1, incomplete: true },
  rateCards: [
    { id: "c1", provider: "atlas", model: "atlas-small", unit: "1k tokens", rateLabel: "$0.015", effectiveFrom: "2026-11-01", status: "current" },
    { id: "c2", provider: "northstar", model: "northstar-mini", unit: "1k tokens", rateLabel: "$0.026", effectiveFrom: "2026-10-15", status: "current" },
  ],
  invoices: [
    { id: "i1", provider: "atlas", period: "2026-11", amountStatus: "known", amountLabel: "$0.0225", reconciled: true },
    { id: "i2", provider: "northstar", period: "2026-12", amountStatus: "pending", amountLabel: "Pending", reconciled: false },
    { id: "i3", provider: "lumen", period: "2026-12", amountStatus: "unknown", amountLabel: "Unknown", reconciled: false },
  ],
  budgets: [
    { id: "b1", scope: "pilot", label: "Synthetic pilot", limitLabel: "$50.00", limitMicros: 50000000, knownMicros: 18000, knownLabel: "$0.018", pending: 1, unknown: 1, incomplete: true, alert: "none", period: "2026-12" },
  ],
  flags: [
    { id: "f1", key: "demo-directory", label: "Pseudonymous student directory", enabled: true, scope: "owner" },
    { id: "f2", key: "cost-alerts", label: "Budget alerts", enabled: true, scope: "owner" },
  ],
  health: [
    { id: "h1", name: "Atlas", kind: "provider", status: "healthy", detail: "Synthetic provider checks passed.", latencyMs: 180 },
    { id: "h2", name: "Northstar", kind: "provider", status: "degraded", detail: "Timeouts on transcript intake.", latencyMs: 2100 },
    { id: "h3", name: "Release 2026.12", kind: "release", status: "healthy", detail: "Demo release is current.", latencyMs: null },
    { id: "h4", name: "Intake eval", kind: "eval", status: "degraded", detail: "1 synthetic case failed.", latencyMs: null },
  ],
  switches: [
    { id: "k1", key: "northstar", label: "Pause Northstar calls", engaged: false, provider: "northstar" },
    { id: "k2", key: "retries", label: "Pause automatic retries", engaged: false, provider: "all" },
  ],
  usage: { entries: 4, units: 3300, attempts: 4, shared: 1 },
};

export const OWNER_COMPLETE_FIXTURE: OwnerSnapshot = {
  ...OWNER_FIXTURE,
  incompleteCost: false,
  totals: { knownMicros: 18000, knownLabel: "$0.018", pending: 0, unknown: 0, incomplete: false },
  ledger: OWNER_FIXTURE.ledger.filter((row) => row.costStatus === "known"),
  costByStudent: OWNER_FIXTURE.costByStudent.filter((row) => !row.incomplete),
  costByAgent: OWNER_FIXTURE.costByAgent.filter((row) => !row.incomplete),
  costByProvider: OWNER_FIXTURE.costByProvider.filter((row) => !row.incomplete),
  budgets: OWNER_FIXTURE.budgets.map((row) => ({ ...row, pending: 0, unknown: 0, incomplete: false })),
  usage: { entries: 2, units: 2100, attempts: 2, shared: 0 },
};
