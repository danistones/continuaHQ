/**
 * Education plan module contract.
 *
 * Features: AP-001, AP-002, AP-005, AG-003, ST-006, ST-013, RD-002, RD-003, RD-004, RD-005, RD-006, RD-008.
 * Roles: student, own plan only.
 * Permission: account.readOwn to view, account.manageOwn to change.
 * States: loading, empty, success, error, incomplete, permission-denied.
 * Planned courses are not met. Unknown cycle dates stay unknown.
 * Eligibility and GPA are computed by plain functions before this view is rendered.
 */

export type PlanScreenState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied";

export type CycleView = {
  id: string;
  label: string;
  programName: string;
  opensOn: string | null;
  closesOn: string | null;
  startsOn: string | null;
  anchorOn: string | null;
  timeZone: string | null;
  programVersionKey: string;
};

export type RequirementView = {
  key: string;
  label: string;
  group: string;
  kind: string;
  status: string;
  reason: string;
  hint?: string;
  countedOption?: string;
  alternatives: Array<{ code: string; title: string; counts: boolean }>;
};

export type EvaluationView = {
  policyVersionKey: string;
  policyTitle: string;
  cycleId: string;
  cycleLabel: string;
  overall: string;
  readiness: string;
  admissionEligibility: string;
  projectedOverall: string;
  projectedNote: string;
  requirements: RequirementView[];
  gpas: Array<{ scope: string; value: number | null; reason: string; minimum: number | null }>;
  points: {
    label: string;
    total: number | null;
    criteria: Array<{
      key: string;
      label: string;
      points: number | null;
      awarded: boolean;
      reason: string;
    }>;
  };
};

export type PlanView = {
  displayName: string;
  planStatus: string;
  hasCourses: boolean;
  selectedCycleId: string | null;
  cycles: CycleView[];
  terms: Array<{
    term: string;
    courses: Array<{ code: string; title: string; requirementKey: string; assumption: string }>;
  }>;
  assumptions: string[];
  plannerNote: string;
  plannerSource: string;
  pinnedVersionKey: string | null;
  pinnedVersionTitle: string | null;
  evaluation: EvaluationView | null;
  reminders: Array<{ id: string; kind: string; title: string; body: string; dueOn: string | null }>;
  courses: Array<{
    id: string;
    code: string;
    title: string;
    status: string;
    grade: string | null;
    provenance: string;
  }>;
};

export type PlanActions = {
  onSelectCycle?: (cycleId: string) => Promise<void> | void;
  onGenerate?: () => Promise<void> | void;
  onAccept?: () => Promise<void> | void;
  onLoadRecord?: () => Promise<void> | void;
  onDismissReminder?: (reminderId: string) => Promise<void> | void;
  onRetry?: () => Promise<void> | void;
};
