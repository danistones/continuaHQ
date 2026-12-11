/**
 * Student onboarding module contract.
 *
 * Features: ST-001, ST-002, SR-001, SR-002, SR-003, SR-004, SR-006, SR-007,
 * SR-008, ST-007, ST-014, AP-001, PR-001. AG-002 uses a simulated extractor.
 * PR-003: documents stay in the app.
 *
 * Role: student. A student may only touch their own records.
 * Permission: account.readOwn to read, account.manageOwn to write.
 */

export const ONBOARDING_FEATURES = [
  "ST-001",
  "ST-002",
  "SR-001",
  "SR-002",
  "SR-003",
  "SR-004",
  "SR-006",
  "SR-007",
  "SR-008",
  "ST-007",
  "ST-014",
  "AP-001",
  "PR-001",
  "AG-002",
  "PR-003",
] as const;

export type OnboardingViewState =
  | "loading"
  | "empty"
  | "ready"
  | "skipped"
  | "incomplete-consent"
  | "parse-pending"
  | "parse-failed"
  | "confirm"
  | "success"
  | "error"
  | "permission-denied";

export type OnboardingSnapshot = {
  status: string;
  displayName: string;
  externalEffects: boolean;
  documentsStayInApp: boolean;
  progress: {
    currentStep: string;
    privacyAcknowledged: boolean;
    steps: Array<{ key: string; status: string }>;
    percent: number;
    finishedAt: number | null;
    started: boolean;
  };
  offerings: Array<{
    id: string;
    institutionSlug: string;
    institutionName: string;
    programKey: string;
    programName: string;
    trackKey: string;
    trackLabel: string;
    cycleKey: string;
    cycleLabel: string;
    opensOn: string | null;
    closesOn: string | null;
    timeZone: string;
    synthetic: boolean;
  }>;
  counselors: Array<{ id: string; label: string; institutionName: string }>;
  targets: Array<{
    id: string;
    institutionSlug: string;
    institutionName: string;
    programName: string;
    trackLabel: string;
    cycleLabel: string;
    opensOn: string | null;
    closesOn: string | null;
    timeZone: string;
  }>;
  courses: Array<{
    id: string;
    institutionName: string;
    courseCode: string;
    title: string;
    units: number | null;
    grade: string;
    term: string;
    status: string;
    attemptKind: string;
    provenance: string;
    officialKind: string;
    countsTowardGpa: boolean | null;
    countsTowardUnits: boolean;
    attemptReason: string;
  }>;
  corrections: Array<{
    id: string;
    courseId: string;
    field: string;
    previousValue: string;
    nextValue: string;
    reason: string;
    createdAt: number;
  }>;
  exams: Array<{
    id: string;
    examName: string;
    score: number | null;
    takenOn: string | null;
    status: string;
    attemptNumber: number;
    provenance: string;
  }>;
  documents: Array<{
    id: string;
    kind: string;
    officialKind: string;
    institutionName: string;
    fileName: string;
    contentType: string;
    byteSize: number;
    version: number;
    parseStatus: string;
    parseError: string | null;
    namingPreview: string;
    previewText: string;
    officialLabel: string;
  }>;
  versions: Array<{
    id: string;
    documentId: string;
    version: number;
    fileName: string;
    createdAt: number;
  }>;
  staged: Array<{
    id: string;
    documentId: string;
    institutionName: string;
    courseCode: string;
    title: string;
    units: number | null;
    grade: string;
    term: string;
    status: string;
    attemptKind: string;
    verbatimTitle: string;
  }>;
  discrepancies: Array<{
    id: string;
    kind: string;
    institutionName: string | null;
    detail: string;
    status: string;
    resolution: string | null;
  }>;
  discrepancyHistory: Array<{
    id: string;
    discrepancyId: string;
    action: string;
    note: string;
    createdAt: number;
  }>;
  consents: Array<{
    id: string;
    recipientLabel: string;
    institutionName: string;
    purpose: string;
    records: string[];
    expiresAt: number;
    status: string;
  }>;
  receipts: Array<{
    id: string;
    action: string;
    detail: string;
    createdAt: number;
  }>;
};

export type OnboardingActions = {
  start?: () => Promise<void> | void;
  acknowledgePrivacy?: (acknowledged: boolean) => Promise<void> | void;
  setStep?: (step: string) => Promise<void> | void;
  skipStep?: (step: string) => Promise<void> | void;
  completeStep?: (step: string) => Promise<void> | void;
  saveTargets?: (selections: Array<{ offeringId: string; cycleKey: string }>) => Promise<void> | void;
  addCourse?: (input: {
    institutionName: string;
    courseCode: string;
    title: string;
    units: number | null;
    grade: string;
    term: string;
    status: string;
    attemptKind?: "first" | "repeat" | "forgiven" | "withdrawal";
  }) => Promise<void> | void;
  correctCourse?: (input: {
    courseId: string;
    title?: string;
    grade?: string;
    reason: string;
  }) => Promise<void> | void;
  addExam?: (input: {
    examName: string;
    score: number | null;
    takenOn: string | null;
    status: "taken" | "scheduled" | "unknown";
  }) => Promise<void> | void;
  saveDocument?: (input: {
    kind: "transcript" | "exam_report" | "other";
    officialKind: "unofficial" | "official";
    institutionName: string;
    fileName: string;
    contentType: string;
    byteSize: number;
    storedText: string;
    replaceDocumentId?: string;
    institutionSlug?: string;
    file?: File;
    storageId?: string;
  }) => Promise<void> | void;
  finishPendingParse?: (documentId: string) => Promise<void> | void;
  confirmParsedRows?: (documentId: string, confirmed: boolean) => Promise<void> | void;
  resolveDiscrepancy?: (discrepancyId: string, resolution: string) => Promise<void> | void;
  grantConsent?: (input: {
    recipientLabel: string;
    institutionName: string;
    purpose: string;
    records: string[];
    expiresAt: number;
  }) => Promise<void> | void;
  revokeConsent?: (grantId: string) => Promise<void> | void;
};
