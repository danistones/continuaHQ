/** Synthetic program catalog. No real colleges, students, or policy text. */

export const PROGRAM_FIXTURE_META = {
  synthetic: true,
  externalEffects: false,
} as const;

export type FixtureRequirement = {
  compareKey: string;
  label: string;
  kind: "course" | "gpa" | "exam" | "attendance" | "document" | "other";
  originalWording: string;
  trackSlug?: string;
  minGrade?: string;
  minUnits?: number;
  recencyYears?: number;
  labModality?: string;
  completeBy?: string;
  anyOf?: string[];
  combinedCourseRejected?: boolean;
  minGpa?: number;
  examName?: string;
  examMinimum?: number;
  sourceTitle?: string;
};

export type FixtureInfo = {
  kind: "cost" | "contact" | "form" | "faq";
  title: string;
  body: string;
  amountLabel?: string;
  sourceTitle?: string;
};

export type FixtureSource = {
  title: string;
  kind: "web" | "document" | "table";
  url: string;
  locator: string;
  retrievedAt: number;
  originalWording: string;
  reviewStatus: "discovered" | "source_reviewed" | "needs_review" | "awaiting_confirmation";
  importStatus: "registered" | "pending_review" | "accepted" | "rejected";
};

export type FixtureCycle = {
  name: string;
  timezone: string;
  opensAt?: number;
  closesAt?: number;
  startsAt?: number;
  capacity?: number;
  publication: "draft" | "published";
};

export type FixtureRestriction = {
  key: string;
  ruleKind: string;
  summary: string;
  severity: "block" | "warn" | "manual";
  sourceExcerpt: string;
  namingTemplate?: string;
};

export type FixtureCriterion = {
  key: string;
  label: string;
  maxPoints?: number;
  evidenceKind: string;
  effectiveCycleName?: string;
};

export type FixtureProgram = {
  institutionSlug: string;
  slug: string;
  name: string;
  field: string;
  credential: string;
  region: string;
  summary: string;
  tracks: Array<{ slug: string; name: string; summary: string }>;
  published?: {
    versionNumber: number;
    summary: string;
    selectionMethod: "points" | "lottery" | "first_come" | "multi_criteria" | "blend";
    selectionNotes: string;
    reviewStatus: "discovered" | "source_reviewed" | "needs_review" | "awaiting_confirmation";
    certificationStatus: "uncertified" | "institution_certified";
    certificationSimulated: boolean;
    certifiedByLabel?: string;
    lastVerifiedAt?: number;
    publishedAt: number;
    requirements: FixtureRequirement[];
    cycles: FixtureCycle[];
    info: FixtureInfo[];
    sources: FixtureSource[];
    restrictions: FixtureRestriction[];
    criteria: FixtureCriterion[];
  };
  draft?: {
    versionNumber: number;
    summary: string;
    selectionMethod: "points" | "lottery" | "first_come" | "multi_criteria" | "blend";
    selectionNotes: string;
    requirements: FixtureRequirement[];
    cycles: FixtureCycle[];
    info: FixtureInfo[];
    sources: FixtureSource[];
    restrictions: FixtureRestriction[];
    criteria: FixtureCriterion[];
  };
};

const DEC_1 = Date.UTC(2026, 11, 1);
const JAN_15 = Date.UTC(2027, 0, 15);
const FEB_2 = Date.UTC(2027, 1, 2);
const FEB_6 = Date.UTC(2027, 1, 6);
const MAR_1 = Date.UTC(2027, 2, 1);
const VERIFIED = Date.UTC(2026, 11, 8);

export const PROGRAM_INSTITUTIONS = [
  {
    name: "Harbor College",
    slug: "harbor-college",
    synthetic: true,
    region: "Southern California",
    timezone: "America/Los_Angeles",
  },
  {
    name: "Cedar Ridge College",
    slug: "cedar-ridge-college",
    synthetic: true,
    region: "Central California",
    timezone: "America/Chicago",
  },
] as const;

export const PROGRAM_CATALOG: FixtureProgram[] = [
  {
    institutionSlug: "harbor-college",
    slug: "harbor-adn",
    name: "Harbor College Associate Degree Nursing",
    field: "Nursing",
    credential: "ADN",
    region: "Southern California",
    summary:
      "Synthetic Harbor College ADN program. Figures are examples for demonstration, not a college catalog.",
    tracks: [
      {
        slug: "generic-adn",
        name: "Generic ADN",
        summary: "Standard associate degree nursing pathway.",
      },
      {
        slug: "lvn-adn",
        name: "LVN to ADN",
        summary: "Licensed vocational nurse pathway with a longer science recency window.",
      },
    ],
    published: {
      versionNumber: 2,
      summary: "Published Harbor ADN policy, source reviewed. Not institution certified.",
      selectionMethod: "multi_criteria",
      selectionNotes: "Selection uses a synthetic multicriteria rubric labeled illustrative.",
      reviewStatus: "source_reviewed",
      certificationStatus: "uncertified",
      certificationSimulated: false,
      lastVerifiedAt: VERIFIED,
      publishedAt: VERIFIED,
      requirements: [
        {
          compareKey: "anatomy",
          label: "Anatomy",
          kind: "course",
          originalWording: "Human anatomy with laboratory, grade of C or higher.",
          minGrade: "C",
          minUnits: 4,
          recencyYears: 5,
          labModality: "in-person",
          combinedCourseRejected: true,
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          compareKey: "physiology",
          label: "Physiology",
          kind: "course",
          originalWording: "Human physiology with laboratory, grade of C or higher.",
          minGrade: "C",
          minUnits: 4,
          recencyYears: 5,
          labModality: "in-person",
          combinedCourseRejected: true,
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          compareKey: "microbiology",
          label: "Microbiology",
          kind: "course",
          originalWording: "Microbiology with laboratory, completed before the application deadline.",
          minGrade: "C",
          recencyYears: 5,
          labModality: "in-person",
          completeBy: "application deadline",
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          compareKey: "science-gpa",
          label: "Science GPA",
          kind: "gpa",
          originalWording: "Combined science GPA of 2.50 or higher.",
          minGpa: 2.5,
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          compareKey: "teas",
          label: "TEAS",
          kind: "exam",
          originalWording: "TEAS composite of 62 percent or higher. First score within one year.",
          examName: "TEAS",
          examMinimum: 62,
          sourceTitle: "Harbor TEAS policy page",
        },
        {
          compareKey: "info-session",
          label: "Information session",
          kind: "attendance",
          originalWording: "In-person information session attendance before applying.",
          sourceTitle: "Harbor information sessions",
        },
        {
          compareKey: "lvn-recency",
          label: "LVN science recency",
          kind: "course",
          trackSlug: "lvn-adn",
          originalWording: "LVN to ADN science recency may extend to seven years.",
          recencyYears: 7,
          sourceTitle: "Harbor LVN to ADN pathway",
        },
      ],
      cycles: [
        {
          name: "Spring 2027",
          timezone: "America/Los_Angeles",
          opensAt: FEB_2,
          closesAt: FEB_6,
          startsAt: Date.UTC(2027, 0, 20),
          capacity: 40,
          publication: "published",
        },
        {
          name: "Fall 2027 dates pending",
          timezone: "America/Los_Angeles",
          publication: "published",
        },
      ],
      info: [
        {
          kind: "cost",
          title: "Estimated program fees",
          body: "Example fee total for the synthetic Harbor ADN program.",
          amountLabel: "$1,840",
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          kind: "cost",
          title: "Uniform and supply estimate",
          body: "This figure is not published for the current version.",
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          kind: "contact",
          title: "Nursing office",
          body: "Harbor College nursing office, synthetic contact desk.",
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          kind: "form",
          title: "ADN application checklist",
          body: "Checklist of documents named in the published Harbor ADN policy.",
          sourceTitle: "Harbor ADN catalog page",
        },
        {
          kind: "faq",
          title: "Are online science labs accepted?",
          body: "The published Harbor ADN policy requires an in-person science laboratory.",
          sourceTitle: "Harbor ADN catalog page",
        },
      ],
      sources: [
        {
          title: "Harbor ADN catalog page",
          kind: "web",
          url: "https://example.test/harbor/adn",
          locator: "Prerequisites section",
          retrievedAt: VERIFIED,
          originalWording:
            "Anatomy, Physiology, and Microbiology are listed as separate courses. Combined anatomy and physiology does not meet both requirements.",
          reviewStatus: "source_reviewed",
          importStatus: "accepted",
        },
        {
          title: "Harbor TEAS policy page",
          kind: "web",
          url: "https://example.test/harbor/teas",
          locator: "Minimum score",
          retrievedAt: VERIFIED,
          originalWording: "A TEAS composite of 62 percent is the published minimum for this synthetic policy.",
          reviewStatus: "source_reviewed",
          importStatus: "accepted",
        },
        {
          title: "Harbor information sessions",
          kind: "web",
          url: "https://example.test/harbor/sessions",
          locator: "Attendance",
          retrievedAt: VERIFIED,
          originalWording: "Applicants attend an in-person information session before applying.",
          reviewStatus: "source_reviewed",
          importStatus: "accepted",
        },
        {
          title: "Harbor LVN to ADN pathway",
          kind: "web",
          url: "https://example.test/harbor/lvn-adn",
          locator: "Recency",
          retrievedAt: VERIFIED,
          originalWording: "LVN to ADN science recency may extend to seven years.",
          reviewStatus: "source_reviewed",
          importStatus: "accepted",
        },
      ],
      restrictions: [
        {
          key: "combined-ap",
          ruleKind: "distinct_courses",
          summary: "A combined anatomy and physiology course does not meet both anatomy and physiology.",
          severity: "manual",
          sourceExcerpt: "Anatomy and Physiology are listed separately.",
        },
        {
          key: "filename",
          ruleKind: "document_naming",
          summary: "Derived files use last name, first initial, and document name.",
          severity: "block",
          sourceExcerpt: "Documents use last name, first initial, and the document name.",
          namingTemplate: "{lastName}_{firstInitial}_{documentKind}",
        },
      ],
      criteria: [
        {
          key: "science-gpa",
          label: "Science GPA",
          maxPoints: 20,
          evidenceKind: "transcript",
          effectiveCycleName: "Spring 2027",
        },
        {
          key: "teas",
          label: "TEAS composite",
          maxPoints: 15,
          evidenceKind: "exam score",
          effectiveCycleName: "Spring 2027",
        },
      ],
    },
    draft: {
      versionNumber: 3,
      summary: "Draft Harbor ADN wording that must not appear on public pages.",
      selectionMethod: "multi_criteria",
      selectionNotes: "Draft selection note.",
      requirements: [
        {
          compareKey: "anatomy",
          label: "Anatomy draft",
          kind: "course",
          originalWording: "DRAFT ONLY: anatomy wording that public queries must hide.",
          minGrade: "B",
        },
      ],
      cycles: [
        {
          name: "Draft cycle",
          timezone: "America/Los_Angeles",
          publication: "draft",
        },
      ],
      info: [],
      sources: [
        {
          title: "Harbor draft import",
          kind: "document",
          url: "https://example.test/harbor/adn-draft",
          locator: "Draft packet",
          retrievedAt: DEC_1,
          originalWording: "DRAFT ONLY source text.",
          reviewStatus: "needs_review",
          importStatus: "pending_review",
        },
      ],
      restrictions: [],
      criteria: [],
    },
  },
  {
    institutionSlug: "harbor-college",
    slug: "harbor-draft-lvn",
    name: "Harbor College Vocational Nursing",
    field: "Nursing",
    credential: "LVN",
    region: "Southern California",
    summary: "Unpublished Harbor program used to prove draft pages stay hidden.",
    tracks: [{ slug: "vn", name: "Vocational nursing", summary: "Draft vocational nursing track." }],
    draft: {
      versionNumber: 1,
      summary: "Draft vocational nursing policy.",
      selectionMethod: "first_come",
      selectionNotes: "Draft only.",
      requirements: [
        {
          compareKey: "vn-prereq",
          label: "Draft prerequisite",
          kind: "course",
          originalWording: "DRAFT ONLY vocational nursing prerequisite.",
        },
      ],
      cycles: [],
      info: [],
      sources: [],
      restrictions: [],
      criteria: [],
    },
  },
  {
    institutionSlug: "cedar-ridge-college",
    slug: "cedar-ridge-radiologic",
    name: "Cedar Ridge Radiologic Technology",
    field: "Allied health",
    credential: "AS",
    region: "Central California",
    summary:
      "Synthetic Cedar Ridge radiologic technology program with rules that differ from Harbor College.",
    tracks: [
      {
        slug: "radiologic-as",
        name: "Radiologic technology",
        summary: "Associate pathway with lottery selection.",
      },
    ],
    published: {
      versionNumber: 1,
      summary: "Published Cedar Ridge policy, source reviewed, with a simulated certification badge.",
      selectionMethod: "lottery",
      selectionNotes: "Eligible applicants enter a synthetic lottery. Points are not used.",
      reviewStatus: "source_reviewed",
      certificationStatus: "institution_certified",
      certificationSimulated: true,
      certifiedByLabel: "Cedar Ridge program reviewer (simulated)",
      lastVerifiedAt: VERIFIED,
      publishedAt: VERIFIED,
      requirements: [
        {
          compareKey: "anatomy",
          label: "Anatomy and physiology",
          kind: "course",
          originalWording: "One combined anatomy and physiology course meets this requirement.",
          minGrade: "C",
          recencyYears: 10,
          labModality: "online accepted",
          combinedCourseRejected: false,
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
        {
          compareKey: "physiology",
          label: "Physiology",
          kind: "course",
          originalWording: "Physiology is covered by the combined anatomy and physiology course.",
          minGrade: "C",
          recencyYears: 10,
          labModality: "online accepted",
          combinedCourseRejected: false,
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
        {
          compareKey: "science-gpa",
          label: "Science GPA",
          kind: "gpa",
          originalWording: "Science GPA of 2.00 or higher.",
          minGpa: 2,
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
        {
          compareKey: "teas",
          label: "Entrance exam",
          kind: "exam",
          originalWording: "HESI A2 composite of 75 percent or higher. TEAS is not used.",
          examName: "HESI A2",
          examMinimum: 75,
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
        {
          compareKey: "observation",
          label: "Observation hours",
          kind: "other",
          originalWording: "Documented observation hours with a signed letter.",
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
      ],
      cycles: [
        {
          name: "Fall 2027",
          timezone: "America/Chicago",
          opensAt: JAN_15,
          closesAt: MAR_1,
          capacity: 24,
          publication: "published",
        },
      ],
      info: [
        {
          kind: "cost",
          title: "Program tuition estimate",
          body: "Example tuition for the synthetic Cedar Ridge program.",
          amountLabel: "$3,260",
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
        {
          kind: "contact",
          title: "Allied health office",
          body: "Cedar Ridge allied health office, synthetic contact desk.",
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
        {
          kind: "faq",
          title: "Is an online lab accepted?",
          body: "The published Cedar Ridge policy accepts an online science laboratory.",
          sourceTitle: "Cedar Ridge radiologic handbook",
        },
      ],
      sources: [
        {
          title: "Cedar Ridge radiologic handbook",
          kind: "document",
          url: "https://example.test/cedar-ridge/radiologic",
          locator: "Admission requirements",
          retrievedAt: VERIFIED,
          originalWording:
            "A combined anatomy and physiology course is accepted. Online laboratories are accepted. Selection is by lottery.",
          reviewStatus: "source_reviewed",
          importStatus: "accepted",
        },
      ],
      restrictions: [
        {
          key: "combined-ap",
          ruleKind: "combined_course",
          summary: "A combined anatomy and physiology course may meet the science requirement.",
          severity: "warn",
          sourceExcerpt: "A combined anatomy and physiology course is accepted.",
        },
        {
          key: "filename",
          ruleKind: "document_naming",
          summary: "Derived files use program code, last name, and document kind.",
          severity: "block",
          sourceExcerpt: "Name files with the program code, last name, and document kind.",
          namingTemplate: "{programCode}-{lastName}-{documentKind}",
        },
      ],
      criteria: [
        {
          key: "lottery-pool",
          label: "Lottery eligibility",
          evidenceKind: "completed application",
          effectiveCycleName: "Fall 2027",
        },
      ],
    },
  },
  {
    institutionSlug: "cedar-ridge-college",
    slug: "cedar-ridge-draft-sonography",
    name: "Cedar Ridge Diagnostic Sonography",
    field: "Allied health",
    credential: "AS",
    region: "Central California",
    summary: "Unpublished Cedar Ridge program.",
    tracks: [],
    draft: {
      versionNumber: 1,
      summary: "Draft sonography policy.",
      selectionMethod: "points",
      selectionNotes: "Draft only.",
      requirements: [],
      cycles: [],
      info: [],
      sources: [],
      restrictions: [],
      criteria: [],
    },
  },
];

export const DIRECTORY_SUCCESS_ITEMS = PROGRAM_CATALOG.filter((program) => program.published).map(
  (program) => ({
    slug: program.slug,
    name: program.name,
    institutionName:
      PROGRAM_INSTITUTIONS.find((institution) => institution.slug === program.institutionSlug)?.name ??
      program.institutionSlug,
    institutionSlug: program.institutionSlug,
    field: program.field,
    credential: program.credential,
    region: program.region,
    summary: program.summary,
    lastVerifiedAt: program.published?.lastVerifiedAt ?? null,
    reviewStatus: program.published?.reviewStatus ?? "needs_review",
    certificationStatus: program.published?.certificationStatus ?? "uncertified",
    certificationSimulated: program.published?.certificationSimulated ?? false,
    selectionMethod: program.published?.selectionMethod ?? "points",
    cycleStatus: program.slug === "harbor-adn" ? "upcoming" : "open",
  }),
);
