import type { ChecklistItem } from "./completeness";
import type { FilenameCase } from "./filenames";

export type ProgramTrack = {
  key: string;
  label: string;
  description: string;
};

export type SyntheticProgram = {
  key: string;
  institutionName: string;
  institutionSlug: string;
  programName: string;
  programVersion: string;
  cycleKey: string;
  cycleLabel: string;
  timezone: string;
  opensAt: number | null;
  closesAt: number | null;
  incompleteMode: "block" | "warn";
  filenameTemplate: string;
  filenameCase: FilenameCase;
  bundleKind: "zip" | "separate";
  tracks: ProgramTrack[];
  checklist: ChecklistItem[];
  synthetic: true;
  published: true;
};

const DAY = 24 * 60 * 60 * 1000;

/** Wide synthetic windows so a student can apply during the demonstration. */
const OPEN = Date.UTC(2026, 0, 1);
const CLOSE = Date.UTC(2027, 11, 31);
const CLOSED_OPEN = Date.UTC(2025, 0, 1);
const CLOSED_CLOSE = Date.UTC(2025, 1, 1);

export const SYNTHETIC_PROGRAMS: SyntheticProgram[] = [
  {
    key: "harbor-adn-spring-2027",
    institutionName: "Harbor College",
    institutionSlug: "harbor-college",
    programName: "Associate Degree Nursing",
    programVersion: "harbor-adn-2027.1",
    cycleKey: "spring-2027",
    cycleLabel: "Spring 2027",
    timezone: "America/Los_Angeles",
    opensAt: OPEN,
    closesAt: CLOSE,
    incompleteMode: "block",
    filenameTemplate: "{lastName}_{firstInitial}_{documentKind}.{extension}",
    filenameCase: "preserve",
    bundleKind: "zip",
    tracks: [
      {
        key: "adn",
        label: "ADN",
        description: "Traditional associate degree nursing track. Synthetic Harbor College rules.",
      },
      {
        key: "lvn-rn",
        label: "LVN to RN",
        description: "Licensed vocational nurse pathway. Adds the LVN license document.",
      },
      {
        key: "cep",
        label: "CEP concurrent enrollment",
        description: "Concurrent enrollment pathway. Adds a partner-school attestation document.",
      },
    ],
    checklist: [
      {
        key: "college-id",
        label: "College student ID",
        kind: "field",
        required: true,
        severity: "block",
        tracks: null,
        fieldKey: "collegeStudentId",
      },
      {
        key: "transcript",
        label: "Unofficial transcript",
        kind: "document",
        required: true,
        severity: "block",
        tracks: null,
        documentKind: "Transcript",
      },
      {
        key: "teas",
        label: "TEAS score report",
        kind: "document",
        required: true,
        severity: "block",
        tracks: null,
        documentKind: "TEAS",
      },
      {
        key: "lvn-license",
        label: "LVN license",
        kind: "document",
        required: true,
        severity: "block",
        tracks: ["lvn-rn"],
        documentKind: "LVNLicense",
      },
      {
        key: "cep-partner",
        label: "Partner school form",
        kind: "document",
        required: true,
        severity: "block",
        tracks: ["cep"],
        documentKind: "PartnerForm",
      },
      {
        key: "volunteer",
        label: "Volunteer letter",
        kind: "document",
        required: false,
        severity: "warn",
        tracks: null,
        documentKind: "Volunteer",
      },
      {
        key: "attest",
        label: "Truthfulness attestation",
        kind: "attestation",
        required: true,
        severity: "block",
        tracks: null,
      },
    ],
    synthetic: true,
    published: true,
  },
  {
    key: "cedar-vn-fall-2027",
    institutionName: "Cedar Ridge College",
    institutionSlug: "cedar-ridge-college",
    programName: "Vocational Nursing",
    programVersion: "cedar-vn-2027.1",
    cycleKey: "fall-2027",
    cycleLabel: "Fall 2027",
    timezone: "America/Los_Angeles",
    opensAt: OPEN,
    closesAt: CLOSE,
    incompleteMode: "warn",
    filenameTemplate: "{firstInitial}-{lastName}-{documentKind}.{extension}",
    filenameCase: "lower",
    bundleKind: "separate",
    tracks: [
      {
        key: "vn",
        label: "Vocational nursing",
        description: "Cedar Ridge vocational nursing. Incomplete required items warn and do not block.",
      },
      {
        key: "vn-evening",
        label: "Evening vocational nursing",
        description: "Evening track. Same documents, stored as its own track on submit.",
      },
    ],
    checklist: [
      {
        key: "college-id",
        label: "College student ID",
        kind: "field",
        required: true,
        severity: "warn",
        tracks: null,
        fieldKey: "collegeStudentId",
      },
      {
        key: "transcript",
        label: "Unofficial transcript",
        kind: "document",
        required: true,
        severity: "warn",
        tracks: null,
        documentKind: "Transcript",
      },
      {
        key: "attest",
        label: "Truthfulness attestation",
        kind: "attestation",
        required: true,
        severity: "block",
        tracks: null,
      },
    ],
    synthetic: true,
    published: true,
  },
  {
    key: "harbor-adn-closed",
    institutionName: "Harbor College",
    institutionSlug: "harbor-college",
    programName: "Associate Degree Nursing",
    programVersion: "harbor-adn-2025.1",
    cycleKey: "closed-2025",
    cycleLabel: "Closed 2025 cycle",
    timezone: "America/Los_Angeles",
    opensAt: CLOSED_OPEN,
    closesAt: CLOSED_CLOSE,
    incompleteMode: "block",
    filenameTemplate: "{lastName}_{firstInitial}_{documentKind}.{extension}",
    filenameCase: "preserve",
    bundleKind: "zip",
    tracks: [
      {
        key: "adn",
        label: "ADN",
        description: "Closed synthetic cycle. Submission stays blocked.",
      },
    ],
    checklist: [
      {
        key: "attest",
        label: "Truthfulness attestation",
        kind: "attestation",
        required: true,
        severity: "block",
        tracks: null,
      },
    ],
    synthetic: true,
    published: true,
  },
  {
    key: "harbor-adn-unknown-dates",
    institutionName: "Harbor College",
    institutionSlug: "harbor-college",
    programName: "Associate Degree Nursing",
    programVersion: "harbor-adn-dates-unknown",
    cycleKey: "dates-unknown",
    cycleLabel: "Cycle dates unknown",
    timezone: "America/Los_Angeles",
    opensAt: null,
    closesAt: null,
    incompleteMode: "block",
    filenameTemplate: "{lastName}_{firstInitial}_{documentKind}.{extension}",
    filenameCase: "preserve",
    bundleKind: "zip",
    tracks: [
      {
        key: "adn",
        label: "ADN",
        description: "Cycle dates are unknown. Submission stays blocked.",
      },
    ],
    checklist: [
      {
        key: "attest",
        label: "Truthfulness attestation",
        kind: "attestation",
        required: true,
        severity: "block",
        tracks: null,
      },
    ],
    synthetic: true,
    published: true,
  },
];

export const DEADLINE_NOTICE_WINDOW_MS = 14 * DAY;
