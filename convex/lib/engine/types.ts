/** Presentation-independent planning and eligibility types. */

export type CourseStatus = "completed" | "in_progress" | "planned" | "withdrawn";

export type LabModality = "in_person" | "online" | "hybrid";

export type RequirementStatus = "met" | "in_progress" | "planned" | "missing" | "needs_review";

export type OverallStatus = "eligible" | "on_track" | "not_yet" | "needs_review";

export type RequirementGroup = "eligibility" | "graduation";

export type RequirementKind = "any_of" | "distinct" | "all_of" | "ge" | "degree";

export type CourseOption = {
  code: string;
  title: string;
  minUnits: number | null;
  requiresLab: boolean;
  science: boolean;
};

export type CourseRecord = {
  id: string;
  institution: string;
  code: string;
  title: string;
  units: number | null;
  grade: string | null;
  term: string | null;
  completedOn: string | null;
  status: CourseStatus;
  hasLab: boolean | null;
  labModality: LabModality | null;
  combinedSequence: boolean;
  science: boolean;
  prerequisite: boolean;
  ge: boolean;
  degreeApplicable: boolean;
};

export type RequirementRecord = {
  key: string;
  label: string;
  kind: RequirementKind;
  group: RequirementGroup;
  options: CourseOption[];
  sequenceAfter?: string;
  distinctFrom?: string[];
};

export type PolicyRules = {
  versionKey: string;
  status: "draft" | "published" | "superseded";
  title: string;
  minGrade: string;
  requireInPersonLab: boolean;
  rejectCombinedForDistinct: boolean;
  combinedUnknownNeedsReview: boolean;
  scienceRecencyYears: number | null;
  cumulativeGpaMin: number | null;
  scienceGpaMin: number | null;
  prerequisiteGpaMin: number | null;
  completeByAnchor: boolean;
  acceptsPass: boolean | null;
};

export type CycleRecord = {
  id: string;
  label: string;
  opensOn: string | null;
  closesOn: string | null;
  startsOn: string | null;
  anchorOn: string | null;
  timeZone: string | null;
  programVersionKey: string;
};

export type Evidence = {
  kind: "course" | "policy";
  refId: string;
  basis: string;
  grade?: string;
  term?: string;
};

export type RequirementResult = {
  key: string;
  label: string;
  group: RequirementGroup;
  kind: RequirementKind;
  status: RequirementStatus;
  reason: string;
  evidence: Evidence[];
  hint?: string;
  countedOption?: string;
  alternatives: Array<{
    code: string;
    title: string;
    counts: boolean;
  }>;
};

export type GpaResult = {
  scope: "cumulative" | "prerequisites" | "science";
  value: number | null;
  reason: string;
  courseIds: string[];
  minimum: number | null;
};

export type PointCriterion = {
  key: string;
  label: string;
  points: number | null;
  awarded: boolean;
  reason: string;
};

export type PointScenario = {
  advisory: true;
  label: string;
  total: number | null;
  criteria: PointCriterion[];
};

export type Evaluation = {
  policyVersionKey: string;
  policyTitle: string;
  cycleId: string;
  cycleLabel: string;
  overall: OverallStatus;
  readiness: OverallStatus;
  admissionEligibility: OverallStatus;
  requirements: RequirementResult[];
  gpas: GpaResult[];
  points: PointScenario;
  projected: {
    overall: OverallStatus;
    note: string;
  };
};

export type PlannedCourse = {
  code: string;
  title: string;
  requirementKey: string;
  assumption: string;
};

export type PlanTerm = {
  term: string;
  courses: PlannedCourse[];
};

export type GeneratedPlan = {
  terms: PlanTerm[];
  assumptions: string[];
  plannerSource: "deterministic" | "simulated";
  plannerNote: string;
};

export type ReminderDraft = {
  kind: "grade" | "deadline" | "policy";
  dedupeKey: string;
  title: string;
  body: string;
  dueOn: string | null;
};
