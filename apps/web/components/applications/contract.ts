export type WorkspaceState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied"
  | "frozen"
  | "ready";

export type TrackOption = {
  key: string;
  label: string;
  description: string;
};

export type ProgramOption = {
  id: string;
  key: string;
  institutionName: string;
  programName: string;
  programVersion: string;
  cycleLabel: string;
  tracks: TrackOption[];
  opensAt: number | null;
  closesAt: number | null;
  filenameTemplate: string;
};

export type ApplicationSummary = {
  id: string;
  programKey: string;
  trackKey: string;
  status: string;
  receiptId: string | null;
};

export type ChecklistRow = {
  key: string;
  label: string;
  required: boolean;
  done: boolean;
  reason: string;
  kind: string;
  documentKind?: string;
};

export type ApplicationDetail = {
  id: string;
  programKey: string;
  institutionName: string;
  programName: string;
  programVersion: string;
  cycleLabel: string;
  timezone: string;
  opensAt: number | null;
  closesAt: number | null;
  incompleteMode: "block" | "warn";
  filenameTemplate: string;
  bundleKind: "zip" | "separate";
  tracks: TrackOption[];
  trackKey: string;
  trackLabel: string;
  status: string;
  attested: boolean;
  collegeStudentId: string;
  displayName: string;
  frozen: boolean;
  receiptId: string | null;
  submittedAt: number | null;
  snapshotName: string | null;
  documents: Array<{
    kind: string;
    originalName: string;
    mimeType: string;
    size: number;
    contentHash: string;
  }>;
  events: Array<{ id: string; kind: string; message: string; createdAt: number }>;
  corrections: Array<{
    id: string;
    message: string;
    requestedKind: string;
    status: string;
    createdAt: number;
  }>;
  completeness: {
    items: ChecklistRow[];
    gaps: Array<{ key: string; label: string; severity: string; reason: string }>;
    blocking: Array<{ key: string; label: string; severity: string; reason: string }>;
    warnings: Array<{ key: string; label: string; severity: string; reason: string }>;
    canSubmit: boolean;
    cycleReason: string | null;
    doneCount: number;
    totalCount: number;
  };
  pack:
    | {
        ok: true;
        bundleKind: "zip" | "separate";
        blocked: string[];
        entries: Array<{ kind: string; originalName: string; exportName: string; contentHash: string }>;
      }
    | { ok: false; reason: string };
  assistant: {
    summary: string;
    gaps: string[];
    simulated: boolean;
    modelCalled: boolean;
  } | null;
};

export type NoticeRow = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  channel: string;
  externalSent: boolean;
};

export type WorkspaceView = {
  displayName: string;
  programs: ProgramOption[];
  applications: ApplicationSummary[];
  selected: ApplicationDetail | null;
  notices: NoticeRow[];
};

export type WorkspaceActions = {
  onPrepare?: () => void;
  onStart?: (programKey: string, trackKey: string) => void;
  onSelect?: (applicationId: string) => void;
  onTrack?: (trackKey: string) => void;
  onSaveField?: (collegeStudentId: string) => void;
  onAttest?: (attested: boolean) => void;
  onUpload?: (kind: string, file: File) => void;
  onSubmit?: () => void;
  onAssistant?: () => void;
  onWatcher?: () => void;
  onDownload?: () => void;
  onExampleCorrection?: () => void;
  onRespondCorrection?: (note: string) => void;
  onMarkNotice?: (noticeId: string) => void;
};
