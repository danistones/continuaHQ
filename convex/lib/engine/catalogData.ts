import type { CourseRecord, CycleRecord, PolicyRules, RequirementRecord } from "./types";

/** Synthetic published catalog. Institution rules live here as data. */

export type CatalogProgram = {
  slug: string;
  name: string;
  track: string;
  institutionSlug: string;
  institutionName: string;
};

export type CatalogVersion = PolicyRules & {
  programSlug: string;
};

export type CatalogCycle = Omit<CycleRecord, "id"> & {
  key: string;
  programSlug: string;
};

export type CatalogRequirement = RequirementRecord & {
  programSlug: string;
  versionKey: string;
};

export const CATALOG_PROGRAMS: CatalogProgram[] = [
  {
    slug: "harbor-adn",
    name: "Harbor College ADN",
    track: "ADN",
    institutionSlug: "harbor-college",
    institutionName: "Harbor College",
  },
  {
    slug: "mesa-ridge-lvn",
    name: "Mesa Ridge College LVN to RN",
    track: "LVN-RN",
    institutionSlug: "mesa-ridge-college",
    institutionName: "Mesa Ridge College",
  },
];

export const CATALOG_VERSIONS: CatalogVersion[] = [
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2026.1",
    status: "superseded",
    title: "Harbor College ADN policy, synthetic 2026.1",
    minGrade: "C",
    requireInPersonLab: true,
    rejectCombinedForDistinct: true,
    combinedUnknownNeedsReview: true,
    scienceRecencyYears: 5,
    cumulativeGpaMin: 2.5,
    scienceGpaMin: 2.5,
    prerequisiteGpaMin: 2.5,
    completeByAnchor: true,
    acceptsPass: null,
  },
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    status: "published",
    title: "Harbor College ADN policy, synthetic 2027.1",
    minGrade: "C",
    requireInPersonLab: true,
    rejectCombinedForDistinct: true,
    combinedUnknownNeedsReview: true,
    scienceRecencyYears: 5,
    cumulativeGpaMin: 2.5,
    scienceGpaMin: 2.5,
    prerequisiteGpaMin: 2.5,
    completeByAnchor: true,
    acceptsPass: null,
  },
  {
    programSlug: "mesa-ridge-lvn",
    versionKey: "mesa-ridge-2027.1",
    status: "published",
    title: "Mesa Ridge College LVN to RN policy, synthetic 2027.1",
    minGrade: "C-",
    requireInPersonLab: false,
    rejectCombinedForDistinct: false,
    combinedUnknownNeedsReview: true,
    scienceRecencyYears: 7,
    cumulativeGpaMin: 2,
    scienceGpaMin: null,
    prerequisiteGpaMin: 2,
    completeByAnchor: true,
    acceptsPass: false,
  },
];

export const CATALOG_CYCLES: CatalogCycle[] = [
  {
    key: "harbor-spring-2027",
    programSlug: "harbor-adn",
    label: "Harbor spring 2027",
    opensOn: "2027-01-12",
    closesOn: "2027-02-06",
    startsOn: "2027-08-16",
    anchorOn: "2027-02-06",
    timeZone: "America/Los_Angeles",
    programVersionKey: "harbor-adn-2027.1",
  },
  {
    key: "harbor-fall-2027",
    programSlug: "harbor-adn",
    label: "Harbor fall 2027",
    opensOn: null,
    closesOn: null,
    startsOn: null,
    anchorOn: null,
    timeZone: "America/Los_Angeles",
    programVersionKey: "harbor-adn-2026.1",
  },
  {
    key: "mesa-spring-2027",
    programSlug: "mesa-ridge-lvn",
    label: "Mesa Ridge spring 2027",
    opensOn: "2027-03-01",
    closesOn: "2027-03-20",
    startsOn: "2027-08-20",
    anchorOn: "2027-03-20",
    timeZone: "America/Los_Angeles",
    programVersionKey: "mesa-ridge-2027.1",
  },
];

const harborRequirements: CatalogRequirement[] = [
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    key: "anatomy",
    label: "Anatomy",
    kind: "distinct",
    group: "eligibility",
    distinctFrom: ["physiology"],
    options: [
      { code: "BIOL 201", title: "Human Anatomy", minUnits: 4, requiresLab: true, science: true },
      { code: "BIOL 211", title: "Human Anatomy with lab", minUnits: 4, requiresLab: true, science: true },
    ],
  },
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    key: "physiology",
    label: "Physiology",
    kind: "distinct",
    group: "eligibility",
    distinctFrom: ["anatomy"],
    sequenceAfter: "anatomy",
    options: [{ code: "BIOL 202", title: "Human Physiology", minUnits: 4, requiresLab: true, science: true }],
  },
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    key: "microbiology",
    label: "Microbiology",
    kind: "any_of",
    group: "eligibility",
    sequenceAfter: "physiology",
    options: [
      { code: "BIOL 203", title: "Microbiology", minUnits: 4, requiresLab: true, science: true },
      { code: "BIOL 213", title: "General Microbiology", minUnits: 5, requiresLab: true, science: true },
    ],
  },
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    key: "english",
    label: "English composition",
    kind: "any_of",
    group: "eligibility",
    options: [
      { code: "ENGL 101", title: "English Composition", minUnits: 3, requiresLab: false, science: false },
      { code: "ENGL 1A", title: "College Composition", minUnits: 3, requiresLab: false, science: false },
    ],
  },
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    key: "ge-humanities",
    label: "Humanities general education",
    kind: "ge",
    group: "graduation",
    options: [{ code: "HUM 110", title: "Introduction to Humanities", minUnits: 3, requiresLab: false, science: false }],
  },
  {
    programSlug: "harbor-adn",
    versionKey: "harbor-adn-2027.1",
    key: "degree-units",
    label: "Degree-applicable coursework",
    kind: "degree",
    group: "graduation",
    options: [{ code: "MATH 120", title: "Intermediate Algebra", minUnits: 3, requiresLab: false, science: false }],
  },
];

const harborPrior = harborRequirements.map((row) => ({
  ...row,
  versionKey: "harbor-adn-2026.1",
}));

const mesaRequirements: CatalogRequirement[] = [
  {
    programSlug: "mesa-ridge-lvn",
    versionKey: "mesa-ridge-2027.1",
    key: "anatomy",
    label: "Anatomy",
    kind: "any_of",
    group: "eligibility",
    options: [{ code: "BIO 120", title: "Anatomy", minUnits: 3, requiresLab: true, science: true }],
  },
  {
    programSlug: "mesa-ridge-lvn",
    versionKey: "mesa-ridge-2027.1",
    key: "physiology",
    label: "Physiology",
    kind: "any_of",
    group: "eligibility",
    options: [{ code: "BIO 121", title: "Physiology", minUnits: 3, requiresLab: true, science: true }],
  },
];

export const CATALOG_REQUIREMENTS: CatalogRequirement[] = [
  ...harborRequirements,
  ...harborPrior,
  ...mesaRequirements,
];

export const SYNTHETIC_COURSES: Array<Omit<CourseRecord, "id">> = [
  {
    institution: "Harbor College",
    code: "BIOL 201",
    title: "Human Anatomy",
    units: 4,
    grade: "B",
    term: "2024 Fall",
    completedOn: "2024-12-12",
    status: "completed",
    hasLab: true,
    labModality: "in_person",
    combinedSequence: false,
    science: true,
    prerequisite: true,
    ge: false,
    degreeApplicable: true,
  },
  {
    institution: "Harbor College",
    code: "BIOL 202",
    title: "Human Physiology",
    units: 4,
    grade: null,
    term: "2026 Fall",
    completedOn: null,
    status: "in_progress",
    hasLab: true,
    labModality: "in_person",
    combinedSequence: false,
    science: true,
    prerequisite: true,
    ge: false,
    degreeApplicable: true,
  },
  {
    institution: "Harbor College",
    code: "ENGL 101",
    title: "English Composition",
    units: 3,
    grade: "A",
    term: "2024 Spring",
    completedOn: "2024-05-18",
    status: "completed",
    hasLab: false,
    labModality: null,
    combinedSequence: false,
    science: false,
    prerequisite: true,
    ge: true,
    degreeApplicable: true,
  },
  {
    institution: "Harbor College",
    code: "MATH 120",
    title: "Intermediate Algebra",
    units: 3,
    grade: "C",
    term: "2023 Fall",
    completedOn: "2023-12-14",
    status: "completed",
    hasLab: false,
    labModality: null,
    combinedSequence: false,
    science: false,
    prerequisite: true,
    ge: false,
    degreeApplicable: true,
  },
  {
    institution: "Harbor College",
    code: "BIOL 240",
    title: "Anatomy and Physiology",
    units: 5,
    grade: "B",
    term: "2023 Spring",
    completedOn: "2023-05-20",
    status: "completed",
    hasLab: true,
    labModality: "in_person",
    combinedSequence: true,
    science: true,
    prerequisite: true,
    ge: false,
    degreeApplicable: true,
  },
];
