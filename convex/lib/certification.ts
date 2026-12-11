import type { RoleKey } from "./roles";
import { isStaffRole } from "./roles";

export type SubjectKind = "page" | "track";

export type ConfirmationAnswers = {
  wordingMatchesSource: boolean;
  citationsAccurate: boolean;
  trackScopeCorrect: boolean;
  cycleDataAccurate: boolean;
  staffAttestation: boolean;
};

export type BadgeKind = "uncertified" | "source-reviewed" | "certified" | "invalidated";

export type BadgeView = {
  kind: BadgeKind;
  label: string;
  shield: boolean;
  sourceReviewed: boolean;
};

export const CONFIRMATION_QUESTIONS: Array<{
  key: keyof ConfirmationAnswers;
  prompt: string;
}> = [
  {
    key: "wordingMatchesSource",
    prompt: "The page or track wording matches the published source wording.",
  },
  {
    key: "citationsAccurate",
    prompt: "Citations, locators, and retrieval dates are accurate for this version.",
  },
  {
    key: "trackScopeCorrect",
    prompt: "The track scope is correct for this page or track.",
  },
  {
    key: "cycleDataAccurate",
    prompt: "Cycle dates, requirements, and program information are accurate for this version.",
  },
  {
    key: "staffAttestation",
    prompt:
      "I am authorized program staff confirming this published version. Student input does not certify it.",
  },
];

export function contentHash(input: {
  title: string;
  summary: string;
  requirementsText: string;
  versionNumber: number;
}): string {
  const text = `${input.versionNumber}\n${input.title}\n${input.summary}\n${input.requirementsText}`;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function confirmationComplete(answers: ConfirmationAnswers): boolean {
  return (
    answers.wordingMatchesSource &&
    answers.citationsAccurate &&
    answers.trackScopeCorrect &&
    answers.cycleDataAccurate &&
    answers.staffAttestation
  );
}

export function canConfirm(role: RoleKey | null): boolean {
  return role !== null && isStaffRole(role);
}

export function canSign(role: RoleKey | null): boolean {
  return role === "program_director" || role === "program_admin";
}

export function canReviewSource(role: RoleKey | null): boolean {
  return role === "founder" || (role !== null && isStaffRole(role));
}

export function badgeFor(input: {
  programTitle: string;
  sourceReviewed: boolean;
  certificationStatus: "certified" | "invalidated" | null;
  signedContentHash: string | null;
  currentContentHash: string;
  certifiedVersionId: string | null;
  currentVersionId: string;
}): BadgeView {
  const sourceReviewed = input.sourceReviewed;
  if (input.certificationStatus === "invalidated") {
    return {
      kind: "invalidated",
      label: "Certification invalidated",
      shield: false,
      sourceReviewed,
    };
  }
  const stillBound =
    input.certificationStatus === "certified" &&
    input.signedContentHash === input.currentContentHash &&
    input.certifiedVersionId === input.currentVersionId;
  if (input.certificationStatus === "certified" && !stillBound) {
    return {
      kind: "invalidated",
      label: "Certification invalidated",
      shield: false,
      sourceReviewed,
    };
  }
  if (stillBound) {
    return {
      kind: "certified",
      label: `Verified by ${input.programTitle}`,
      shield: true,
      sourceReviewed,
    };
  }
  if (sourceReviewed) {
    return {
      kind: "source-reviewed",
      label: "Source reviewed",
      shield: false,
      sourceReviewed: true,
    };
  }
  return {
    kind: "uncertified",
    label: "Not certified",
    shield: false,
    sourceReviewed: false,
  };
}
