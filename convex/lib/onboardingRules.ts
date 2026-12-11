/** Deterministic onboarding rules. No database access and no model calls. */

export const ONBOARDING_STEPS = [
  { key: "privacy", label: "Privacy notice", optional: false },
  { key: "programs", label: "Schools, tracks, and cycles", optional: false },
  { key: "transcripts", label: "Transcripts", optional: true },
  { key: "courses", label: "Courses", optional: true },
  { key: "exams", label: "Exam scores", optional: true },
  { key: "documents", label: "Document vault", optional: true },
  { key: "discrepancies", label: "Discrepancies", optional: true },
  { key: "consent", label: "Counselor sharing", optional: true },
  { key: "review", label: "Review", optional: false },
] as const;

export type StepKey = (typeof ONBOARDING_STEPS)[number]["key"];
export type StepStatus = "pending" | "skipped" | "complete";

export type StepRecord = {
  key: StepKey;
  status: StepStatus;
};

export function defaultSteps(): StepRecord[] {
  return ONBOARDING_STEPS.map((step) => ({ key: step.key, status: "pending" }));
}

export function progressPercent(steps: StepRecord[]): number {
  if (steps.length === 0) return 0;
  const done = steps.filter((step) => step.status === "complete" || step.status === "skipped").length;
  return Math.round((done / steps.length) * 100);
}

export function resumeStep(steps: StepRecord[], currentStep: StepKey): StepKey {
  const current = steps.find((step) => step.key === currentStep);
  if (current && current.status === "pending") return currentStep;
  const next = steps.find((step) => step.status === "pending");
  return next?.key ?? "review";
}

export function canSkip(key: StepKey): boolean {
  return ONBOARDING_STEPS.find((step) => step.key === key)?.optional === true;
}

export type AttemptKind = "first" | "repeat" | "forgiven" | "withdrawal";

export type CourseAttempt = {
  id: string;
  institutionName: string;
  courseCode: string;
  grade: string;
  term: string;
  attemptKind: AttemptKind;
  status: string;
};

const WITHDRAWAL = new Set(["W", "EW", "WU", "MW"]);

export function classifyAttempt(grade: string, status: string, priorCount: number): AttemptKind {
  const normalized = grade.trim().toUpperCase();
  if (status === "withdrawn" || WITHDRAWAL.has(normalized)) return "withdrawal";
  if (status === "forgiven") return "forgiven";
  if (priorCount > 0 || status === "repeated") return "repeat";
  return "first";
}

export type CountedAttempt = CourseAttempt & {
  countsTowardUnits: boolean;
  countsTowardGpa: boolean | null;
  reason: string;
};

/**
 * Repeat, forgiveness, and withdrawal accounting for display.
 * A withdrawal does not count. A forgiven earlier attempt does not count.
 * The later repeat counts. Unknown grades stay unknown.
 */
export function accountAttempts(courses: CourseAttempt[]): CountedAttempt[] {
  const groups = new Map<string, CourseAttempt[]>();
  for (const course of courses) {
    const key = `${course.institutionName.trim().toLowerCase()}::${course.courseCode.trim().toUpperCase()}`;
    const list = groups.get(key) ?? [];
    list.push(course);
    groups.set(key, list);
  }

  const result: CountedAttempt[] = [];
  for (const group of groups.values()) {
    const ordered = [...group];
    const laterRepeat = ordered.some((course) => course.attemptKind === "repeat" || course.attemptKind === "forgiven");
    ordered.forEach((course, index) => {
      if (course.attemptKind === "withdrawal" || WITHDRAWAL.has(course.grade.trim().toUpperCase())) {
        result.push({
          ...course,
          countsTowardUnits: false,
          countsTowardGpa: false,
          reason: "Withdrawal does not count as a completed attempt.",
        });
        return;
      }
      if (course.attemptKind === "forgiven") {
        result.push({
          ...course,
          countsTowardUnits: false,
          countsTowardGpa: false,
          reason: "Forgiven attempt is excluded. History is kept.",
        });
        return;
      }
      const forgivenLater = ordered.some(
        (other, otherIndex) => otherIndex > index && other.attemptKind === "forgiven",
      );
      if (forgivenLater) {
        result.push({
          ...course,
          countsTowardUnits: false,
          countsTowardGpa: false,
          reason: "Earlier attempt is forgiven by a later recorded forgiveness.",
        });
        return;
      }
      if (laterRepeat && course.attemptKind === "first" && index < ordered.length - 1) {
        const replacement = ordered.slice(index + 1).find((other) => other.attemptKind === "repeat");
        if (replacement) {
          result.push({
            ...course,
            countsTowardUnits: false,
            countsTowardGpa: false,
            reason: "Earlier attempt is replaced by the later repeat.",
          });
          return;
        }
      }
      const grade = course.grade.trim().toUpperCase();
      if (!grade || grade === "I" || grade === "IP" || grade === "UNKNOWN") {
        result.push({
          ...course,
          countsTowardUnits: true,
          countsTowardGpa: null,
          reason: "Grade is unknown, so GPA treatment stays unknown.",
        });
        return;
      }
      result.push({
        ...course,
        countsTowardUnits: true,
        countsTowardGpa: true,
        reason:
          course.attemptKind === "repeat"
            ? "Later repeat counts. The earlier attempt is not double-counted."
            : "This attempt counts.",
      });
    });
  }
  return result;
}

export type NamingRule = {
  institutionSlug: string;
  pattern: string;
};

export const NAMING_RULES: NamingRule[] = [
  { institutionSlug: "harbor-college", pattern: "{last}_{first}_{kind}_{official}" },
  { institutionSlug: "cedar-ridge", pattern: "{institution}_{last}_{kind}_v{version}" },
  { institutionSlug: "default", pattern: "{last}_{first}_{institution}_{kind}" },
];

export function previewDocumentName(input: {
  displayName: string;
  institutionName: string;
  institutionSlug?: string;
  kind: string;
  officialKind: string;
  version: number;
}): string {
  const parts = input.displayName.trim().split(/\s+/).filter(Boolean);
  const first = sanitizeName(parts[0] ?? "Student");
  const last = sanitizeName(parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? "Student");
  const rule =
    NAMING_RULES.find((item) => item.institutionSlug === input.institutionSlug) ??
    NAMING_RULES.find((item) => item.institutionSlug === "default")!;
  const filled = rule.pattern
    .replaceAll("{last}", last)
    .replaceAll("{first}", first)
    .replaceAll("{institution}", sanitizeName(input.institutionName || "Institution"))
    .replaceAll("{kind}", sanitizeName(input.kind))
    .replaceAll("{official}", sanitizeName(input.officialKind))
    .replaceAll("{version}", String(input.version));
  return `${filled}.pdf`;
}

function sanitizeName(value: string): string {
  return value.replace(/[^A-Za-z0-9]+/g, "").slice(0, 40) || "Item";
}

export type ParsedRow = {
  institutionName: string;
  courseCode: string;
  title: string;
  units: number | null;
  grade: string;
  term: string;
  status: string;
  attemptKind: AttemptKind;
  verbatimTitle: string;
};

export type ParseResult =
  | { status: "pending" }
  | { status: "failed"; message: string }
  | { status: "ready"; studentName: string | null; rows: ParsedRow[] };

/**
 * Simulated transcript reader. Reads text already stored in the app.
 * Does not call a model or send the document outside Continua.
 */
export function simulateTranscriptRead(fileName: string, text: string): ParseResult {
  const name = fileName.toLowerCase();
  const body = text ?? "";
  if (name.includes("pending") || body.includes("PARSE_PENDING")) {
    return { status: "pending" };
  }
  if (name.includes("fail") || body.trim().length === 0 || body.includes("PARSE_FAIL")) {
    return {
      status: "failed",
      message: "The transcript could not be read. Enter the courses manually.",
    };
  }

  let institutionName = "";
  let studentName: string | null = null;
  const rows: ParsedRow[] = [];
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.toLowerCase().startsWith("institution:")) {
      institutionName = line.slice("institution:".length).trim();
      continue;
    }
    if (line.toLowerCase().startsWith("student:")) {
      studentName = line.slice("student:".length).trim();
      continue;
    }
    const parts = line.split("|").map((part) => part.trim());
    if (parts.length < 5) continue;
    const [courseCode, title, unitsRaw, grade, term, statusRaw] = parts;
    if (!courseCode || !title) continue;
    const units = unitsRaw === "" || unitsRaw.toLowerCase() === "unknown" ? null : Number(unitsRaw);
    const status = statusRaw || "completed";
    rows.push({
      institutionName: institutionName || "Unknown institution",
      courseCode,
      title,
      units: units !== null && Number.isFinite(units) ? units : null,
      grade: grade || "",
      term: term || "",
      status,
      attemptKind: classifyAttempt(grade || "", status, 0),
      verbatimTitle: title,
    });
  }

  const seen = new Map<string, number>();
  for (const row of rows) {
    const key = `${row.institutionName}::${row.courseCode.toUpperCase()}`;
    const prior = seen.get(key) ?? 0;
    row.attemptKind = classifyAttempt(row.grade, row.status, prior);
    seen.set(key, prior + 1);
  }

  if (rows.length === 0) {
    return {
      status: "failed",
      message: "No course rows were found. Enter the courses manually.",
    };
  }
  return { status: "ready", studentName, rows };
}

export type DiscrepancyDraft = {
  kind: "missing_institution" | "course_mismatch" | "name_mismatch";
  institutionName?: string;
  detail: string;
};

export function detectDiscrepancies(input: {
  displayName: string;
  courses: Array<{ institutionName: string; courseCode: string; title: string; provenance: string }>;
  documents: Array<{ institutionName: string; kind: string; parsedName?: string | null }>;
}): DiscrepancyDraft[] {
  const drafts: DiscrepancyDraft[] = [];
  const transcriptInstitutions = new Set(
    input.documents
      .filter((doc) => doc.kind === "transcript")
      .map((doc) => doc.institutionName.trim().toLowerCase())
      .filter(Boolean),
  );

  const courseInstitutions = new Set(
    input.courses.map((course) => course.institutionName.trim()).filter(Boolean),
  );
  for (const institution of courseInstitutions) {
    if (!transcriptInstitutions.has(institution.toLowerCase())) {
      drafts.push({
        kind: "missing_institution",
        institutionName: institution,
        detail: `Courses list ${institution}, and no transcript for that institution is on file.`,
      });
    }
  }

  for (const doc of input.documents) {
    if (doc.kind !== "transcript" || !doc.parsedName) continue;
    if (doc.parsedName.trim().toLowerCase() !== input.displayName.trim().toLowerCase()) {
      drafts.push({
        kind: "name_mismatch",
        institutionName: doc.institutionName,
        detail: `The transcript name "${doc.parsedName}" does not match the account name.`,
      });
    }
  }

  const byCode = new Map<string, string>();
  for (const course of input.courses) {
    const key = `${course.institutionName.toLowerCase()}::${course.courseCode.toUpperCase()}`;
    const prior = byCode.get(key);
    if (prior && prior !== course.title && course.provenance !== "staff_verified") {
      drafts.push({
        kind: "course_mismatch",
        institutionName: course.institutionName,
        detail: `${course.courseCode} is stored with different titles.`,
      });
    }
    byCode.set(key, course.title);
  }

  return drafts;
}

export function consentIsComplete(input: {
  recipientLabel: string;
  institutionName: string;
  purpose: string;
  records: string[];
  expiresAt: number;
  now: number;
}): boolean {
  return (
    input.recipientLabel.trim().length > 0 &&
    input.institutionName.trim().length > 0 &&
    input.purpose.trim().length > 0 &&
    input.records.length > 0 &&
    input.expiresAt > input.now
  );
}

export function ownsRecord(actorUserId: string, recordUserId: string): boolean {
  return actorUserId === recordUserId;
}

export const ALLOWED_UPLOAD_TYPES = ["application/pdf", "text/plain", "image/png", "image/jpeg"];
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
