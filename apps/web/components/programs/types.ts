export type ProgramViewState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "not-found"
  | "permission-denied";

export type DirectoryProgram = {
  slug: string;
  name: string;
  institutionName: string;
  institutionSlug: string;
  field: string;
  credential: string;
  region: string;
  summary: string;
  lastVerifiedAt: number | null;
  selectionMethod: string;
  cycleStatus: string;
  badgeLabel: string;
  badgeTone: string;
};

export type DirectoryFacets = {
  fields: string[];
  credentials: string[];
  regions: string[];
};

export type ProgramDetail = {
  slug: string;
  name: string;
  field: string;
  credential: string;
  region: string;
  summary: string;
  institutionName: string;
  institutionSlug: string;
  institutionSynthetic: boolean;
  timezone: string | null;
  versionNumber: number;
  policySummary: string;
  selectionMethod: string;
  selectionNotes: string;
  lastVerifiedAt: number | null;
  publishedAt: number | null;
  badgeLabel: string;
  badgeTone: string;
  reviewStatus: string;
  certificationStatus: string;
  certificationSimulated: boolean;
  tracks: Array<{ slug: string; name: string; summary: string }>;
  requirements: Array<{
    label: string;
    kind: string;
    originalWording: string;
    trackName: string | null;
    minGrade: string | null;
    minUnits: number | null;
    recencyYears: number | null;
    labModality: string | null;
    completeBy: string | null;
    combinedCourseRejected: boolean | null;
    minGpa: number | null;
    examName: string | null;
    examMinimum: number | null;
    sourceTitle: string | null;
    sourceLocator: string | null;
  }>;
  cycles: Array<{
    name: string;
    timezone: string;
    opensAt: number | null;
    closesAt: number | null;
    startsAt: number | null;
    capacity: number | null;
    status: string;
  }>;
  info: Array<{
    kind: string;
    title: string;
    body: string;
    amountLabel: string | null;
    amountProvided: boolean;
    sourceTitle: string | null;
    sourceLocator: string | null;
  }>;
  sources: Array<{
    title: string;
    kind: string;
    url: string;
    locator: string;
    retrievedAt: number;
    originalWording: string;
    reviewStatus: string;
  }>;
  restrictions: Array<{
    key: string;
    summary: string;
    severity: string;
    namingTemplate: string | null;
    sourceExcerpt: string;
  }>;
  criteria: Array<{
    label: string;
    maxPoints: number | null;
    evidenceKind: string;
    effectiveCycleName: string | null;
  }>;
};

export type CompareResult = {
  programs: Array<{
    slug: string;
    name: string;
    institutionName: string;
    selectionMethod: string;
    selectionNotes: string;
    badgeLabel: string;
  }>;
  rows: Array<{
    key: string;
    label: string;
    values: Array<{ slug: string; text: string; known: boolean }>;
  }>;
};

export function formatDate(value: number | null): string {
  if (value === null) return "Unknown";
  return new Date(value).toISOString().slice(0, 10);
}

export function knownOrUnknown(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "Unknown";
  return String(value);
}
