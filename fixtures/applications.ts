import type { ApplicationDetail, WorkspaceView } from "../apps/web/components/applications/contract";

const tracks = [
  { key: "adn", label: "ADN", description: "Traditional associate degree nursing track." },
  { key: "lvn-rn", label: "LVN to RN", description: "Licensed vocational nurse pathway." },
  { key: "cep", label: "CEP concurrent enrollment", description: "Concurrent enrollment pathway." },
];

function detail(overrides: Partial<ApplicationDetail>): ApplicationDetail {
  return {
    id: "app-harbor",
    programKey: "harbor-adn-spring-2027",
    institutionName: "Harbor College",
    programName: "Associate Degree Nursing",
    programVersion: "harbor-adn-2027.1",
    cycleLabel: "Spring 2027",
    timezone: "America/Los_Angeles",
    opensAt: Date.UTC(2026, 0, 1),
    closesAt: Date.UTC(2027, 11, 31),
    incompleteMode: "block",
    filenameTemplate: "{lastName}_{firstInitial}_{documentKind}.{extension}",
    bundleKind: "zip",
    tracks,
    trackKey: "adn",
    trackLabel: "ADN",
    status: "draft",
    attested: true,
    collegeStudentId: "H-1001",
    displayName: "Avery Chen",
    frozen: false,
    receiptId: null,
    submittedAt: null,
    snapshotName: null,
    documents: [
      {
        kind: "Transcript",
        originalName: "my transcript.pdf",
        mimeType: "application/pdf",
        size: 1200,
        contentHash: "abc",
      },
    ],
    events: [{ id: "ev-1", kind: "started", message: "Started Associate Degree Nursing on adn.", createdAt: Date.UTC(2026, 11, 1) }],
    corrections: [],
    completeness: {
      items: [
        {
          key: "transcript",
          label: "Unofficial transcript",
          required: true,
          done: true,
          reason: "On file.",
          kind: "document",
          documentKind: "Transcript",
        },
        {
          key: "teas",
          label: "TEAS score report",
          required: true,
          done: true,
          reason: "On file.",
          kind: "document",
          documentKind: "TEAS",
        },
      ],
      gaps: [],
      blocking: [],
      warnings: [],
      canSubmit: true,
      cycleReason: null,
      doneCount: 2,
      totalCount: 2,
    },
    pack: {
      ok: true,
      bundleKind: "zip",
      blocked: [],
      entries: [
        {
          kind: "Transcript",
          originalName: "my transcript.pdf",
          exportName: "Chen_A_Transcript.pdf",
          contentHash: "abc",
        },
      ],
    },
    assistant: {
      summary: "ADN looks complete against the published checklist. This note is simulated and is not an admission decision.",
      gaps: [],
      simulated: true,
      modelCalled: false,
    },
    ...overrides,
  };
}

function view(selected: ApplicationDetail | null, applications = selected ? [{ id: selected.id, programKey: selected.programKey, trackKey: selected.trackKey, status: selected.status, receiptId: selected.receiptId }] : []): WorkspaceView {
  return {
    displayName: "Avery Chen",
    programs: [
      {
        id: "prog-harbor",
        key: "harbor-adn-spring-2027",
        institutionName: "Harbor College",
        programName: "Associate Degree Nursing",
        programVersion: "harbor-adn-2027.1",
        cycleLabel: "Spring 2027",
        tracks,
        opensAt: Date.UTC(2026, 0, 1),
        closesAt: Date.UTC(2027, 11, 31),
        filenameTemplate: "{lastName}_{firstInitial}_{documentKind}.{extension}",
      },
    ],
    applications,
    selected,
    notices: [
      {
        id: "notice-1",
        title: "Application items are still missing",
        body: "Still needed: TEAS score report.",
        read: false,
        channel: "in-app",
        externalSent: false,
      },
    ],
  };
}

export const APPLICATION_FIXTURES = {
  success: view(detail({})),
  incomplete: view(
    detail({
      attested: false,
      collegeStudentId: "",
      completeness: {
        items: [
          {
            key: "teas",
            label: "TEAS score report",
            required: true,
            done: false,
            reason: "Missing teas score report.",
            kind: "document",
            documentKind: "TEAS",
          },
          {
            key: "attest",
            label: "Truthfulness attestation",
            required: true,
            done: false,
            reason: "The truthfulness attestation is still needed.",
            kind: "attestation",
          },
        ],
        gaps: [
          { key: "teas", label: "TEAS score report", severity: "block", reason: "Missing teas score report." },
          { key: "attest", label: "Truthfulness attestation", severity: "block", reason: "The truthfulness attestation is still needed." },
        ],
        blocking: [
          { key: "teas", label: "TEAS score report", severity: "block", reason: "Missing teas score report." },
        ],
        warnings: [],
        canSubmit: false,
        cycleReason: null,
        doneCount: 0,
        totalCount: 2,
      },
      pack: { ok: true, bundleKind: "zip", blocked: [], entries: [] },
      assistant: null,
    }),
  ),
  frozen: view(
    detail({
      status: "submitted",
      frozen: true,
      receiptId: "RCP-HARBOR-1",
      submittedAt: Date.UTC(2026, 11, 8),
      snapshotName: "Avery Chen",
      displayName: "Avery Chen",
      events: [
        { id: "ev-1", kind: "started", message: "Started Associate Degree Nursing on adn.", createdAt: Date.UTC(2026, 11, 1) },
        { id: "ev-2", kind: "submitted", message: "Submitted. Receipt RCP-HARBOR-1.", createdAt: Date.UTC(2026, 11, 8) },
      ],
    }),
  ),
  emptyChecklist: view(
    detail({
      completeness: {
        items: [],
        gaps: [],
        blocking: [],
        warnings: [],
        canSubmit: false,
        cycleReason: null,
        doneCount: 0,
        totalCount: 0,
      },
    }),
  ),
  none: view(null, []),
};
