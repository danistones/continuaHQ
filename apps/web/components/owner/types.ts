export type OwnerViewState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied";

export type CostGroup = {
  name: string;
  knownMicros: number;
  knownLabel: string;
  pending: number;
  unknown: number;
  incomplete: boolean;
  entries: number;
};

export type OwnerSnapshot = {
  status: "success";
  incompleteCost: boolean;
  externalEffects: boolean;
  resetCount: number;
  programs: {
    id: string;
    institutionName: string;
    institutionSlug: string;
    programName: string;
    stage: string;
    students: number;
  }[];
  students: {
    id: string;
    handle: string;
    institutionSlug: string;
    programName: string;
    status: string;
    runs: number;
    lastActive: string;
  }[];
  runs: {
    id: string;
    runKey: string;
    agent: string;
    status: string;
    latencyMs: number;
    steps: number;
    provider: string;
    model: string;
    studentHandle: string | null;
    actor: string;
    beneficiary: string | null;
    attempt: number;
    parentRunKey: string | null;
    startedAt: string;
    period: string;
    failureReason: string | null;
    sanitized: boolean;
  }[];
  ledger: {
    id: string;
    entryKey: string;
    runKey: string;
    studentHandle: string | null;
    agent: string;
    provider: string;
    model: string;
    units: number;
    costStatus: "known" | "pending" | "unknown";
    costMicros: number | null;
    costLabel: string;
    allocation: string;
    attempt: number;
    period: string;
  }[];
  costByStudent: CostGroup[];
  costByAgent: CostGroup[];
  costByProvider: CostGroup[];
  totals: {
    knownMicros: number;
    knownLabel: string;
    pending: number;
    unknown: number;
    incomplete: boolean;
  };
  rateCards: {
    id: string;
    provider: string;
    model: string;
    unit: string;
    rateLabel: string;
    effectiveFrom: string;
    status: string;
  }[];
  invoices: {
    id: string;
    provider: string;
    period: string;
    amountStatus: string;
    amountLabel: string;
    reconciled: boolean;
  }[];
  budgets: {
    id: string;
    scope: string;
    label: string;
    limitLabel: string;
    limitMicros: number;
    knownMicros: number;
    knownLabel: string;
    pending: number;
    unknown: number;
    incomplete: boolean;
    alert: string;
    period: string;
  }[];
  flags: { id: string; key: string; label: string; enabled: boolean; scope: string }[];
  health: {
    id: string;
    name: string;
    kind: string;
    status: string;
    detail: string;
    latencyMs: number | null;
  }[];
  switches: { id: string; key: string; label: string; engaged: boolean; provider: string }[];
  usage: { entries: number; units: number; attempts: number; shared: number };
};

export type OwnerActions = {
  onPrepare?: () => void;
  onFlag?: (key: string, enabled: boolean) => void;
  onSwitch?: (key: string, engaged: boolean) => void;
  onRetry?: (runKey: string) => void;
  onReset?: (confirmation: string) => void;
  onSignOut?: () => void;
  onAccount?: () => void;
};
