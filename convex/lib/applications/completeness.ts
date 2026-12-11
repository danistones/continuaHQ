/** Completeness is decided here. The screen displays the result. */

export type ChecklistKind = "document" | "attestation" | "field";
export type Severity = "block" | "warn";

export type ChecklistItem = {
  key: string;
  label: string;
  kind: ChecklistKind;
  required: boolean;
  severity: Severity;
  tracks: string[] | null;
  documentKind?: string;
  fieldKey?: string;
};

export type CompletenessInput = {
  trackKey: string;
  checklist: ChecklistItem[];
  documentKinds: string[];
  attested: boolean;
  collegeStudentId: string;
  incompleteMode: "block" | "warn";
  opensAt: number | null;
  closesAt: number | null;
  now: number;
  submitted: boolean;
};

export type Gap = {
  key: string;
  label: string;
  severity: Severity;
  reason: string;
};

export type CompletenessResult = {
  items: Array<ChecklistItem & { done: boolean; reason: string }>;
  gaps: Gap[];
  blocking: Gap[];
  warnings: Gap[];
  canSubmit: boolean;
  cycleReason: string | null;
  progressKnown: boolean;
  doneCount: number;
  totalCount: number;
};

export function itemsForTrack(checklist: ChecklistItem[], trackKey: string): ChecklistItem[] {
  return checklist.filter((item) => item.tracks === null || item.tracks.includes(trackKey));
}

export function cycleWindow(
  opensAt: number | null,
  closesAt: number | null,
  now: number,
): { open: boolean; reason: string | null } {
  if (opensAt === null || closesAt === null) {
    return { open: false, reason: "The cycle dates are unknown, so this application cannot be submitted." };
  }
  if (now < opensAt) {
    return { open: false, reason: "This cycle is not open yet." };
  }
  if (now > closesAt) {
    return { open: false, reason: "This cycle is closed." };
  }
  return { open: true, reason: null };
}

export function evaluateCompleteness(input: CompletenessInput): CompletenessResult {
  const relevant = itemsForTrack(input.checklist, input.trackKey);
  const kinds = new Set(input.documentKinds);
  const items = relevant.map((item) => {
    if (item.kind === "document") {
      const done = item.documentKind ? kinds.has(item.documentKind) : false;
      return {
        ...item,
        done,
        reason: done ? "On file." : `Missing ${item.label.toLowerCase()}.`,
      };
    }
    if (item.kind === "attestation") {
      return {
        ...item,
        done: input.attested,
        reason: input.attested ? "Attested." : "The truthfulness attestation is still needed.",
      };
    }
    const done = input.collegeStudentId.trim().length > 0;
    return {
      ...item,
      done,
      reason: done ? "Recorded." : "The college student ID is still needed.",
    };
  });

  const gaps: Gap[] = items
    .filter((item) => item.required && !item.done)
    .map((item) => ({
      key: item.key,
      label: item.label,
      severity: item.severity === "block" || input.incompleteMode === "block" ? item.severity : item.severity,
      reason: item.reason,
    }));

  const blocking = gaps.filter((gap) => gap.severity === "block" || input.incompleteMode === "block");
  const warnings = gaps.filter((gap) => !blocking.includes(gap));
  const window = cycleWindow(input.opensAt, input.closesAt, input.now);
  const canSubmit = !input.submitted && window.open && blocking.length === 0;

  return {
    items,
    gaps,
    blocking,
    warnings,
    canSubmit,
    cycleReason: window.reason,
    progressKnown: true,
    doneCount: items.filter((item) => item.done).length,
    totalCount: items.length,
  };
}
