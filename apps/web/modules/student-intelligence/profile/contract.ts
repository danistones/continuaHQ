/**
 * Student profile module contract.
 *
 * Features: ST-010, ST-009, PD-003, ST-006, RD-001, RD-007, IO-004 (student correction).
 * Roles: student, own profile only.
 * Missing figures stay unknown. Unknown is never shown as met or as zero.
 */

export const PROFILE_FEATURES = [
  "ST-010",
  "ST-009",
  "PD-003",
  "ST-006",
  "RD-001",
  "RD-007",
  "IO-004",
] as const;

export const PROFILE_STATES = [
  "loading",
  "empty",
  "success",
  "error",
  "incomplete",
  "permission-denied",
] as const;

export type ProfileState = (typeof PROFILE_STATES)[number];

export type ProfileSection =
  | "profile"
  | "settings"
  | "privacy"
  | "tasks"
  | "programs"
  | "readiness"
  | "courses";

export type RequirementStatus = "met" | "unmet" | "unknown" | "needs_review";

export type EligibilityStatus =
  | "meets_published_requirements"
  | "does_not_meet"
  | "unknown"
  | "needs_review";

export type ProfileTask = {
  id: string;
  title: string;
  detail: string;
  dueAt: number | null;
  status: "open" | "done" | "dismissed";
};

export type ProfileReceipt = {
  id: string;
  purpose: string;
  recipient: string;
  status: "granted" | "revoked";
  grantedAt: number;
  revokedAt: number | null;
  retentionNote: string;
};

export type SavedProgramView = {
  slug: string;
  name: string;
  institutionName: string;
  track: string;
  cycleLabel: string | null;
  publication: "published" | "unpublished" | "unknown";
  advisingReadiness: number | null;
  admissionEligibility: EligibilityStatus;
  selectionNote: string | null;
  points: number | null;
  criteria: Array<{ key: string; label: string; points: number | null; reason: string }>;
  requirements: Array<{
    key: string;
    label: string;
    status: RequirementStatus;
    reason: string;
    cycleLabel: string | null;
  }>;
};

export type ProfileCourse = {
  id: string;
  institutionName: string;
  code: string;
  title: string;
  units: number | null;
  grade: string | null;
  term: string | null;
  provenance: "self_reported" | "transcript_parsed" | "student_confirmed" | "staff_verified";
  correctionPending: boolean;
};

export type ProfileCorrection = {
  id: string;
  courseId: string;
  field: string;
  previousValue: string;
  nextValue: string;
  reason: string;
  applied: boolean;
  createdAt: number;
};

export type ProfileView = {
  email: string;
  displayName: string;
  preferredName: string | null;
  phone: string | null;
  timezone: string | null;
  reducedMotion: boolean;
  largerText: boolean;
  empty: boolean;
  notifications: {
    inAppTasks: boolean;
    inAppDeadlines: boolean;
    inAppPolicyChanges: boolean;
    emailTasks: boolean;
    emailDeadlines: boolean;
    emailDelivery: "off";
  };
  tasks: ProfileTask[];
  receipts: ProfileReceipt[];
  deletion: null | {
    status: "pending" | "cancelled";
    reason: string | null;
    requestedAt: number;
    retentionExceptions: string[];
  };
  catalog: Array<{
    slug: string;
    name: string;
    institutionName: string;
    track: string;
    cycleLabel: string | null;
  }>;
  savedPrograms: SavedProgramView[];
  courses: ProfileCourse[];
  corrections: ProfileCorrection[];
};

export type ProfileActions = {
  onSaveProfile?: (input: { preferredName: string; phone: string; timezone: string }) => Promise<string | null>;
  onSaveSettings?: (input: { reducedMotion: boolean; largerText: boolean; timezone: string }) => Promise<string | null>;
  onSaveNotifications?: (input: ProfileView["notifications"]) => Promise<string | null>;
  onAddTask?: (input: { title: string; detail: string; dueAt: number | null }) => Promise<string | null>;
  onSetTaskStatus?: (taskId: string, status: ProfileTask["status"]) => Promise<string | null>;
  onSaveProgram?: (slug: string) => Promise<string | null>;
  onUnsaveProgram?: (slug: string) => Promise<string | null>;
  onRevokeConsent?: (receiptId: string) => Promise<string | null>;
  onRequestDeletion?: (reason: string) => Promise<string | null>;
  onCancelDeletion?: () => Promise<string | null>;
  onCorrectCourse?: (input: {
    courseId: string;
    field: string;
    nextValue: string;
    reason: string;
  }) => Promise<string | null>;
  onRetry?: () => void;
};
