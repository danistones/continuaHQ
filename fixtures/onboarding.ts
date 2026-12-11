/** Synthetic onboarding fixtures. No real students, transcripts, or scores. */

export const SYNTHETIC_TRANSCRIPT = `Institution: Harbor College
Student: Avery Chen
BIOL 201 | Human Anatomy | 4 | B | Fall 2024 | completed
CHEM 101 | Introductory Chemistry | 4 | W | Spring 2024 | withdrawn
BIOL 201 | Human Anatomy | 4 | A | Fall 2025 | repeat
MICR 220 | Microbiology | 4 | A- | Spring 2025 | completed
`;

export const SYNTHETIC_TRANSCRIPT_PENDING = `PARSE_PENDING
Institution: Harbor College
Student: Avery Chen
BIOL 201 | Human Anatomy | 4 | B | Fall 2024 | completed
`;

export const SYNTHETIC_TRANSCRIPT_FAIL = `PARSE_FAIL
This synthetic scan has no readable course rows.
`;

export const SYNTHETIC_TRANSCRIPT_OTHER_NAME = `Institution: Cedar Ridge College
Student: Avery C.
BIOL 210 | Anatomy and Physiology | 5 | unknown | unknown | completed
`;

export const ONBOARDING_FIXTURE_STUDENT = {
  name: "Avery Chen",
  email: "avery.chen@example.test",
};

const steps = [
  { key: "privacy", status: "pending" as const },
  { key: "programs", status: "pending" as const },
  { key: "transcripts", status: "pending" as const },
  { key: "courses", status: "pending" as const },
  { key: "exams", status: "pending" as const },
  { key: "documents", status: "pending" as const },
  { key: "discrepancies", status: "pending" as const },
  { key: "consent", status: "pending" as const },
  { key: "review", status: "pending" as const },
];

export const EMPTY_SNAPSHOT = {
  status: "ready" as const,
  displayName: ONBOARDING_FIXTURE_STUDENT.name,
  externalEffects: false,
  documentsStayInApp: true,
  progress: {
    currentStep: "privacy",
    privacyAcknowledged: false,
    steps,
    percent: 0,
    finishedAt: null,
    started: false,
  },
  offerings: [
    {
      id: "off-harbor-adn",
      institutionSlug: "harbor-college",
      institutionName: "Harbor College",
      programKey: "adn",
      programName: "Associate Degree Nursing",
      trackKey: "adn",
      trackLabel: "ADN",
      cycleKey: "spring-2027",
      cycleLabel: "Spring 2027",
      opensOn: "2026-10-01",
      closesOn: "2026-11-15",
      timeZone: "America/Los_Angeles",
      synthetic: true,
    },
    {
      id: "off-harbor-fall",
      institutionSlug: "harbor-college",
      institutionName: "Harbor College",
      programKey: "adn",
      programName: "Associate Degree Nursing",
      trackKey: "adn",
      trackLabel: "ADN",
      cycleKey: "fall-2027",
      cycleLabel: "Fall 2027",
      opensOn: null,
      closesOn: null,
      timeZone: "America/Los_Angeles",
      synthetic: true,
    },
    {
      id: "off-cedar",
      institutionSlug: "cedar-ridge",
      institutionName: "Cedar Ridge College",
      programKey: "adn",
      programName: "Nursing, ADN",
      trackKey: "generic",
      trackLabel: "Generic ADN",
      cycleKey: "winter-2027",
      cycleLabel: "Winter 2027",
      opensOn: "2026-09-08",
      closesOn: "2026-09-22",
      timeZone: "America/Denver",
      synthetic: true,
    },
  ],
  counselors: [
    { id: "c1", label: "Jordan Hale", institutionName: "Harbor College" },
    { id: "c2", label: "Sam Ortiz", institutionName: "Cedar Ridge College" },
  ],
  targets: [],
  courses: [],
  corrections: [],
  exams: [],
  documents: [],
  versions: [],
  staged: [],
  discrepancies: [],
  discrepancyHistory: [],
  consents: [],
  receipts: [],
};

export const SUCCESS_SNAPSHOT = {
  ...EMPTY_SNAPSHOT,
  progress: {
    currentStep: "review",
    privacyAcknowledged: true,
    steps: steps.map((step) => ({
      ...step,
      status: step.key === "exams" ? ("skipped" as const) : ("complete" as const),
    })),
    percent: 100,
    finishedAt: 1_765_000_000_000,
    started: true,
  },
  targets: [
    {
      id: "t1",
      institutionSlug: "harbor-college",
      institutionName: "Harbor College",
      programName: "Associate Degree Nursing",
      trackLabel: "ADN",
      cycleLabel: "Spring 2027",
      opensOn: "2026-10-01",
      closesOn: "2026-11-15",
      timeZone: "America/Los_Angeles",
    },
    {
      id: "t2",
      institutionSlug: "cedar-ridge",
      institutionName: "Cedar Ridge College",
      programName: "Nursing, ADN",
      trackLabel: "Generic ADN",
      cycleLabel: "Winter 2027",
      opensOn: "2026-09-08",
      closesOn: "2026-09-22",
      timeZone: "America/Denver",
    },
  ],
  courses: [
    {
      id: "course-1",
      institutionName: "Harbor College",
      courseCode: "BIOL 201",
      title: "Human Anatomy",
      units: 4,
      grade: "B",
      term: "Fall 2024",
      status: "completed",
      attemptKind: "first",
      provenance: "transcript_parsed_confirmed",
      officialKind: "unofficial",
      countsTowardGpa: false,
      countsTowardUnits: false,
      attemptReason: "Earlier attempt is replaced by the later repeat.",
    },
    {
      id: "course-2",
      institutionName: "Harbor College",
      courseCode: "BIOL 201",
      title: "Human Anatomy",
      units: 4,
      grade: "A",
      term: "Fall 2025",
      status: "completed",
      attemptKind: "repeat",
      provenance: "transcript_parsed_confirmed",
      officialKind: "unofficial",
      countsTowardGpa: true,
      countsTowardUnits: true,
      attemptReason: "Later repeat counts. The earlier attempt is not double-counted.",
    },
    {
      id: "course-3",
      institutionName: "Harbor College",
      courseCode: "CHEM 101",
      title: "Introductory Chemistry",
      units: 4,
      grade: "W",
      term: "Spring 2024",
      status: "withdrawn",
      attemptKind: "withdrawal",
      provenance: "self_reported",
      officialKind: "unofficial",
      countsTowardGpa: false,
      countsTowardUnits: false,
      attemptReason: "Withdrawal does not count as a completed attempt.",
    },
  ],
  corrections: [
    {
      id: "corr-1",
      courseId: "course-2",
      field: "grade",
      previousValue: "A-",
      nextValue: "A",
      reason: "Student correction",
      createdAt: 1_765_000_000_000,
    },
  ],
  exams: [
    {
      id: "exam-1",
      examName: "TEAS",
      score: 78,
      takenOn: "2026-03-12",
      status: "taken",
      attemptNumber: 1,
      provenance: "self_reported",
    },
  ],
  documents: [
    {
      id: "doc-1",
      kind: "transcript",
      officialKind: "unofficial",
      institutionName: "Harbor College",
      fileName: "harbor-unofficial.txt",
      contentType: "text/plain",
      byteSize: 240,
      version: 2,
      parseStatus: "confirmed",
      parseError: null,
      namingPreview: "Chen_Avery_transcript_unofficial.pdf",
      previewText: SYNTHETIC_TRANSCRIPT,
      officialLabel: "Unofficial. Student confirmation does not make this official.",
    },
  ],
  versions: [
    {
      id: "ver-1",
      documentId: "doc-1",
      version: 1,
      fileName: "harbor-unofficial.txt",
      createdAt: 1_764_000_000_000,
    },
    {
      id: "ver-2",
      documentId: "doc-1",
      version: 2,
      fileName: "harbor-unofficial-v2.txt",
      createdAt: 1_765_000_000_000,
    },
  ],
  consents: [
    {
      id: "grant-1",
      recipientLabel: "Jordan Hale",
      institutionName: "Harbor College",
      purpose: "Advising review",
      records: ["courses", "exams"],
      expiresAt: 1_800_000_000_000,
      status: "active",
    },
  ],
  receipts: [
    {
      id: "rcpt-1",
      action: "granted",
      detail: "Shared with Jordan Hale for Advising review.",
      createdAt: 1_765_000_000_000,
    },
  ],
};

export const SKIPPED_SNAPSHOT = {
  ...EMPTY_SNAPSHOT,
  progress: {
    currentStep: "courses",
    privacyAcknowledged: true,
    steps: steps.map((step) => {
      if (step.key === "privacy" || step.key === "programs") return { ...step, status: "complete" as const };
      if (step.key === "transcripts") return { ...step, status: "skipped" as const };
      return step;
    }),
    percent: 33,
    finishedAt: null,
    started: true,
  },
};

export const PARSE_PENDING_SNAPSHOT = {
  ...EMPTY_SNAPSHOT,
  progress: {
    ...EMPTY_SNAPSHOT.progress,
    currentStep: "transcripts",
    privacyAcknowledged: true,
    started: true,
    steps: steps.map((step) =>
      step.key === "privacy" || step.key === "programs" ? { ...step, status: "complete" as const } : step,
    ),
    percent: 22,
  },
  documents: [
    {
      id: "doc-pending",
      kind: "transcript",
      officialKind: "unofficial",
      institutionName: "Harbor College",
      fileName: "harbor-pending.txt",
      contentType: "text/plain",
      byteSize: 120,
      version: 1,
      parseStatus: "pending",
      parseError: null,
      namingPreview: "Chen_Avery_transcript_unofficial.pdf",
      previewText: SYNTHETIC_TRANSCRIPT_PENDING,
      officialLabel: "Unofficial. Student confirmation does not make this official.",
    },
  ],
};

export const PARSE_FAILED_SNAPSHOT = {
  ...PARSE_PENDING_SNAPSHOT,
  documents: [
    {
      id: "doc-fail",
      kind: "transcript",
      officialKind: "unofficial",
      institutionName: "Harbor College",
      fileName: "harbor-fail.txt",
      contentType: "text/plain",
      byteSize: 80,
      version: 1,
      parseStatus: "failed",
      parseError: "The transcript could not be read. Enter the courses manually.",
      namingPreview: "Chen_Avery_transcript_unofficial.pdf",
      previewText: SYNTHETIC_TRANSCRIPT_FAIL,
      officialLabel: "Unofficial. Student confirmation does not make this official.",
    },
  ],
};

export const CONFIRM_SNAPSHOT = {
  ...PARSE_PENDING_SNAPSHOT,
  documents: [
    {
      id: "doc-ready",
      kind: "transcript",
      officialKind: "unofficial",
      institutionName: "Harbor College",
      fileName: "harbor-unofficial.txt",
      contentType: "text/plain",
      byteSize: 240,
      version: 1,
      parseStatus: "ready",
      parseError: null,
      namingPreview: "Chen_Avery_transcript_unofficial.pdf",
      previewText: SYNTHETIC_TRANSCRIPT,
      officialLabel: "Unofficial. Student confirmation does not make this official.",
    },
  ],
  staged: [
    {
      id: "stage-1",
      documentId: "doc-ready",
      institutionName: "Harbor College",
      courseCode: "BIOL 201",
      title: "Human Anatomy",
      units: 4,
      grade: "B",
      term: "Fall 2024",
      status: "completed",
      attemptKind: "first",
      verbatimTitle: "Human Anatomy",
    },
    {
      id: "stage-2",
      documentId: "doc-ready",
      institutionName: "Harbor College",
      courseCode: "CHEM 101",
      title: "Introductory Chemistry",
      units: 4,
      grade: "W",
      term: "Spring 2024",
      status: "withdrawn",
      attemptKind: "withdrawal",
      verbatimTitle: "Introductory Chemistry",
    },
  ],
};

export const DISCREPANCY_SNAPSHOT = {
  ...SUCCESS_SNAPSHOT,
  progress: {
    ...SUCCESS_SNAPSHOT.progress,
    currentStep: "discrepancies",
    finishedAt: null,
  },
  discrepancies: [
    {
      id: "disc-1",
      kind: "missing_institution",
      institutionName: "Cedar Ridge College",
      detail: "Courses list Cedar Ridge College, and no transcript for that institution is on file.",
      status: "open",
      resolution: null,
    },
    {
      id: "disc-2",
      kind: "name_mismatch",
      institutionName: "Cedar Ridge College",
      detail: 'The transcript name "Avery C." does not match the account name.',
      status: "resolved",
      resolution: "Name confirmed as Avery Chen.",
    },
  ],
  discrepancyHistory: [
    {
      id: "de-1",
      discrepancyId: "disc-2",
      action: "resolved",
      note: "Name confirmed as Avery Chen.",
      createdAt: 1_765_000_000_000,
    },
  ],
};
