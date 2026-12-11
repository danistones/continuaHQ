import { DIRECTORY_SUCCESS_ITEMS, PROGRAM_CATALOG } from "./programs";

export const DIRECTORY_FIXTURE = DIRECTORY_SUCCESS_ITEMS.map((item) => ({
  ...item,
  badgeLabel:
    item.certificationStatus === "institution_certified"
      ? item.certificationSimulated
        ? "Simulated program confirmation"
        : "Verified by Cedar Ridge College"
      : item.reviewStatus === "source_reviewed"
        ? "Source reviewed"
        : "Awaiting program confirmation",
  badgeTone:
    item.certificationStatus === "institution_certified"
      ? item.certificationSimulated
        ? "simulated"
        : "certified"
      : "source",
}));

export const DIRECTORY_FACETS = {
  fields: ["Allied health", "Nursing"],
  credentials: ["ADN", "AS"],
  regions: ["Central California", "Southern California"],
};

const harbor = PROGRAM_CATALOG.find((program) => program.slug === "harbor-adn")!;
const published = harbor.published!;

export const HARBOR_DETAIL = {
  slug: harbor.slug,
  name: harbor.name,
  field: harbor.field,
  credential: harbor.credential,
  region: harbor.region,
  summary: harbor.summary,
  institutionName: "Harbor College",
  institutionSlug: "harbor-college",
  institutionSynthetic: true,
  timezone: "America/Los_Angeles",
  versionNumber: published.versionNumber,
  policySummary: published.summary,
  selectionMethod: published.selectionMethod,
  selectionNotes: published.selectionNotes,
  lastVerifiedAt: published.lastVerifiedAt ?? null,
  publishedAt: published.publishedAt,
  badgeLabel: "Source reviewed",
  badgeTone: "source",
  reviewStatus: published.reviewStatus,
  certificationStatus: published.certificationStatus,
  certificationSimulated: published.certificationSimulated,
  tracks: harbor.tracks,
  requirements: published.requirements.map((requirement) => ({
    label: requirement.label,
    kind: requirement.kind,
    originalWording: requirement.originalWording,
    trackName: requirement.trackSlug
      ? (harbor.tracks.find((track) => track.slug === requirement.trackSlug)?.name ?? null)
      : null,
    minGrade: requirement.minGrade ?? null,
    minUnits: requirement.minUnits ?? null,
    recencyYears: requirement.recencyYears ?? null,
    labModality: requirement.labModality ?? null,
    completeBy: requirement.completeBy ?? null,
    combinedCourseRejected: requirement.combinedCourseRejected ?? null,
    minGpa: requirement.minGpa ?? null,
    examName: requirement.examName ?? null,
    examMinimum: requirement.examMinimum ?? null,
    sourceTitle: requirement.sourceTitle ?? null,
    sourceLocator: "Prerequisites section",
  })),
  cycles: published.cycles.map((cycle) => ({
    name: cycle.name,
    timezone: cycle.timezone,
    opensAt: cycle.opensAt ?? null,
    closesAt: cycle.closesAt ?? null,
    startsAt: cycle.startsAt ?? null,
    capacity: cycle.capacity ?? null,
    status: cycle.opensAt ? "upcoming" : "unknown",
  })),
  info: published.info.map((item) => ({
    kind: item.kind,
    title: item.title,
    body: item.body,
    amountLabel: item.amountLabel ?? null,
    amountProvided: item.kind !== "cost" || Boolean(item.amountLabel),
    sourceTitle: item.sourceTitle ?? null,
    sourceLocator: "Prerequisites section",
  })),
  sources: published.sources.map((source) => ({
    title: source.title,
    kind: source.kind,
    url: source.url,
    locator: source.locator,
    retrievedAt: source.retrievedAt,
    originalWording: source.originalWording,
    reviewStatus: source.reviewStatus,
  })),
  restrictions: published.restrictions.map((restriction) => ({
    key: restriction.key,
    summary: restriction.summary,
    severity: restriction.severity,
    namingTemplate: restriction.namingTemplate ?? null,
    sourceExcerpt: restriction.sourceExcerpt,
  })),
  criteria: published.criteria.map((criterion) => ({
    label: criterion.label,
    maxPoints: criterion.maxPoints ?? null,
    evidenceKind: criterion.evidenceKind,
    effectiveCycleName: criterion.effectiveCycleName ?? null,
  })),
};

export const COMPARE_FIXTURE = {
  programs: [
    {
      slug: "harbor-adn",
      name: "Harbor College Associate Degree Nursing",
      institutionName: "Harbor College",
      selectionMethod: "multi_criteria",
      selectionNotes: published.selectionNotes,
      badgeLabel: "Source reviewed",
    },
    {
      slug: "cedar-ridge-radiologic",
      name: "Cedar Ridge Radiologic Technology",
      institutionName: "Cedar Ridge College",
      selectionMethod: "lottery",
      selectionNotes: "Eligible applicants enter a synthetic lottery.",
      badgeLabel: "Simulated program confirmation",
    },
  ],
  rows: [
    {
      key: "prerequisites",
      label: "Prerequisites",
      values: [
        { slug: "harbor-adn", text: "Anatomy, grade C, combined course not accepted", known: true },
        { slug: "cedar-ridge-radiologic", text: "Anatomy and physiology, grade C, combined course accepted", known: true },
      ],
    },
    {
      key: "recency",
      label: "Recency",
      values: [
        { slug: "harbor-adn", text: "Anatomy: 5 years", known: true },
        { slug: "cedar-ridge-radiologic", text: "Anatomy and physiology: 10 years", known: true },
      ],
    },
    {
      key: "exam",
      label: "Exam",
      values: [
        { slug: "harbor-adn", text: "TEAS: 62", known: true },
        { slug: "cedar-ridge-radiologic", text: "HESI A2: 75", known: true },
      ],
    },
    {
      key: "selection",
      label: "Selection method",
      values: [
        { slug: "harbor-adn", text: "multi criteria", known: true },
        { slug: "cedar-ridge-radiologic", text: "lottery", known: true },
      ],
    },
    {
      key: "cycles",
      label: "Cycles",
      values: [
        { slug: "harbor-adn", text: "Spring 2027 (America/Los_Angeles)", known: true },
        { slug: "cedar-ridge-radiologic", text: "Fall 2027 (America/Chicago)", known: true },
      ],
    },
  ],
};

export const STAFF_LIST_FIXTURE = PROGRAM_CATALOG.map((program) => ({
  slug: program.slug,
  name: program.name,
  institutionName: program.institutionSlug === "harbor-college" ? "Harbor College" : "Cedar Ridge College",
  hasDraft: Boolean(program.draft),
  hasPublished: Boolean(program.published),
}));

export const STAFF_EDITOR_FIXTURE = {
  slug: harbor.slug,
  name: harbor.name,
  institutionName: "Harbor College",
  publishedSummary: published.summary,
  publishedVersionNumber: published.versionNumber,
  draftSummary: harbor.draft?.summary ?? null,
  draftVersionNumber: harbor.draft?.versionNumber ?? null,
  selectionMethod: published.selectionMethod,
  selectionNotes: published.selectionNotes,
  reviewStatus: published.reviewStatus,
  certificationStatus: published.certificationStatus,
  cycles: published.cycles.map((cycle, index) => ({
    id: `cycle-${index}`,
    name: cycle.name,
    timezone: cycle.timezone,
    opensAt: cycle.opensAt ?? null,
    closesAt: cycle.closesAt ?? null,
    capacity: cycle.capacity ?? null,
    publication: cycle.publication,
  })),
  sources: [
    ...published.sources.map((source, index) => ({
      id: `source-${index}`,
      title: source.title,
      locator: source.locator,
      originalWording: source.originalWording,
      reviewStatus: source.reviewStatus,
      importStatus: source.importStatus,
    })),
    {
      id: "source-draft",
      title: "Harbor draft import",
      locator: "Draft packet",
      originalWording: "DRAFT ONLY source text.",
      reviewStatus: "needs_review",
      importStatus: "pending_review",
    },
  ],
  restrictions: published.restrictions.map((restriction, index) => ({
    id: `restriction-${index}`,
    key: restriction.key,
    summary: restriction.summary,
    severity: restriction.severity,
    namingTemplate: restriction.namingTemplate ?? null,
  })),
  criteria: published.criteria.map((criterion, index) => ({
    id: `criterion-${index}`,
    label: criterion.label,
    maxPoints: criterion.maxPoints ?? null,
    evidenceKind: criterion.evidenceKind,
    effectiveCycleName: criterion.effectiveCycleName ?? null,
  })),
  requirements: (harbor.draft?.requirements ?? published.requirements).map((requirement) => ({
    label: requirement.label,
    originalWording: requirement.originalWording,
  })),
};
