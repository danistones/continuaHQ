export type BadgeKind = "uncertified" | "source-reviewed" | "certified" | "invalidated";

export type BadgeView = {
  kind: BadgeKind;
  label: string;
  shield: boolean;
  sourceReviewed: boolean;
};

export type ConfirmationAnswers = {
  wordingMatchesSource: boolean;
  citationsAccurate: boolean;
  trackScopeCorrect: boolean;
  cycleDataAccurate: boolean;
  staffAttestation: boolean;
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

export const EMPTY_ANSWERS: ConfirmationAnswers = {
  wordingMatchesSource: false,
  citationsAccurate: false,
  trackScopeCorrect: false,
  cycleDataAccurate: false,
  staffAttestation: false,
};

export type QueueItem = {
  versionId: string;
  programTitle: string;
  institutionName: string;
  subjectKind: "page" | "track";
  trackLabel: string | null;
  title: string;
  versionNumber: number;
  contentHash: string;
  confirmationComplete: boolean;
  badge: BadgeView;
  canSign: boolean;
  synthetic: boolean;
};

export type CitationView = {
  claim: string;
  locator: string;
  quote: string;
  sourceTitle: string;
  sourceLocator: string;
  originalWording: string;
  retrievedAt: number;
  reviewStatus: string;
  reviewedByRole: string | null;
};

export type ItemDetail = {
  versionId: string;
  programTitle: string;
  institutionName: string;
  subjectKind: "page" | "track";
  trackLabel: string | null;
  title: string;
  summary: string;
  requirementsText: string;
  versionNumber: number;
  contentHash: string;
  confirmationComplete: boolean;
  confirmationNotes: string;
  answers: ConfirmationAnswers | null;
  badge: BadgeView;
  citations: CitationView[];
  signatureLabel: string | null;
  invalidationReason: string | null;
  canConfirm: boolean;
  canSign: boolean;
  founderReviewOnly: boolean;
  roleKey: string;
};

export type WorkspaceState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "invalidated"
  | "permission-denied"
  | "ready";

export function answersComplete(answers: ConfirmationAnswers): boolean {
  return CONFIRMATION_QUESTIONS.every((question) => answers[question.key]);
}
