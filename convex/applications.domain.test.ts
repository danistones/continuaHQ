import { describe, expect, it } from "vitest";
import { buildExportFilename, packEntryName, sanitizeFilenamePart } from "./lib/applications/filenames";
import { evaluateCompleteness, type ChecklistItem } from "./lib/applications/completeness";
import { previewPack, buildZip } from "./lib/applications/pack";
import { simulateApplicationAssistant } from "./lib/applications/assistant";
import { buildWatcherNotices } from "./lib/applications/watcher";
import { ownsApplication, rejectDocument } from "./lib/applications/ownership";
import { SYNTHETIC_PROGRAMS } from "./lib/applications/programs";
import { externalEffectsEnabled } from "./lib/effects";

const harbor = {
  template: "{lastName}_{firstInitial}_{documentKind}.{extension}",
  caseStyle: "preserve" as const,
  maxLength: 80,
};
const cedar = {
  template: "{firstInitial}-{lastName}-{documentKind}.{extension}",
  caseStyle: "lower" as const,
  maxLength: 80,
};

describe("export filenames", () => {
  it("names a Harbor document from the applicant and kind", () => {
    expect(
      buildExportFilename({
        displayName: "Avery Chen",
        documentKind: "Transcript",
        originalName: "scan.pdf",
        policy: harbor,
      }),
    ).toEqual({ ok: true, filename: "Chen_A_Transcript.pdf" });
  });

  it("uses the Cedar Ridge pattern and lower case", () => {
    expect(
      buildExportFilename({
        displayName: "Avery Chen",
        documentKind: "Transcript",
        originalName: "scan.PDF",
        policy: cedar,
      }),
    ).toEqual({ ok: true, filename: "a-chen-transcript.pdf" });
  });

  it("keeps accents and hyphenated names", () => {
    const accent = buildExportFilename({
      displayName: "José Álvarez",
      documentKind: "Transcript",
      originalName: "scan.pdf",
      policy: harbor,
    });
    expect(accent.ok).toBe(true);
    if (accent.ok) expect(accent.filename).toBe("Álvarez_J_Transcript.pdf");

    const hyphen = buildExportFilename({
      displayName: "Avery Chen-Lopez",
      documentKind: "TEAS",
      originalName: "score.pdf",
      policy: harbor,
    });
    expect(hyphen).toEqual({ ok: true, filename: "Chen-Lopez_A_TEAS.pdf" });
  });

  it("suffixes a duplicate export name", () => {
    expect(
      buildExportFilename({
        displayName: "Avery Chen",
        documentKind: "Transcript",
        originalName: "scan.pdf",
        policy: harbor,
        existingNames: ["Chen_A_Transcript.pdf"],
      }),
    ).toEqual({ ok: true, filename: "Chen_A_Transcript_2.pdf" });
  });

  it("keeps Unicode letters", () => {
    const result = buildExportFilename({
      displayName: "李 明",
      documentKind: "Transcript",
      originalName: "scan.pdf",
      policy: harbor,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.filename).toContain("Transcript.pdf");
  });

  it("blocks a missing name and a path injection", () => {
    expect(
      buildExportFilename({
        displayName: "   ",
        documentKind: "Transcript",
        originalName: "scan.pdf",
        policy: harbor,
      }).ok,
    ).toBe(false);
    expect(sanitizeFilenamePart("../etc/passwd")).not.toContain("..");
    expect(sanitizeFilenamePart("../etc/passwd")).not.toContain("/");
    expect(packEntryName("../secret.pdf").ok).toBe(false);
    expect(packEntryName("Chen_A_Transcript.pdf")).toEqual({ ok: true, filename: "Chen_A_Transcript.pdf" });
  });

  it("blocks an unknown document kind", () => {
    expect(
      buildExportFilename({
        displayName: "Avery Chen",
        documentKind: "///",
        originalName: "scan.pdf",
        policy: harbor,
      }).ok,
    ).toBe(false);
  });
});

const harborItems: ChecklistItem[] = SYNTHETIC_PROGRAMS[0].checklist;

describe("completeness", () => {
  const base = {
    trackKey: "adn",
    checklist: harborItems,
    documentKinds: [] as string[],
    attested: false,
    collegeStudentId: "",
    incompleteMode: "block" as const,
    opensAt: Date.UTC(2026, 0, 1),
    closesAt: Date.UTC(2027, 11, 31),
    now: Date.UTC(2026, 11, 10),
    submitted: false,
  };

  it("blocks Harbor when required items are missing", () => {
    const result = evaluateCompleteness(base);
    expect(result.canSubmit).toBe(false);
    expect(result.blocking.length).toBeGreaterThan(0);
  });

  it("adds LVN license only for the LVN track", () => {
    const adn = evaluateCompleteness(base);
    const lvn = evaluateCompleteness({ ...base, trackKey: "lvn-rn" });
    expect(adn.items.some((item) => item.key === "lvn-license")).toBe(false);
    expect(lvn.items.some((item) => item.key === "lvn-license")).toBe(true);
  });

  it("does not require the optional volunteer letter", () => {
    const result = evaluateCompleteness({
      ...base,
      documentKinds: ["Transcript", "TEAS"],
      attested: true,
      collegeStudentId: "H-1001",
    });
    expect(result.canSubmit).toBe(true);
    expect(result.gaps.some((gap) => gap.key === "volunteer")).toBe(false);
  });

  it("warns on Cedar Ridge without blocking a missing transcript", () => {
    const cedarProgram = SYNTHETIC_PROGRAMS[1];
    const result = evaluateCompleteness({
      trackKey: "vn",
      checklist: cedarProgram.checklist,
      documentKinds: [],
      attested: true,
      collegeStudentId: "",
      incompleteMode: "warn",
      opensAt: cedarProgram.opensAt,
      closesAt: cedarProgram.closesAt,
      now: Date.UTC(2026, 11, 10),
      submitted: false,
    });
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.canSubmit).toBe(true);
  });

  it("rejects submission outside the cycle and when dates are unknown", () => {
    const closed = evaluateCompleteness({
      ...base,
      attested: true,
      opensAt: Date.UTC(2025, 0, 1),
      closesAt: Date.UTC(2025, 1, 1),
    });
    expect(closed.canSubmit).toBe(false);
    expect(closed.cycleReason).toBe("This cycle is closed.");

    const unknown = evaluateCompleteness({ ...base, opensAt: null, closesAt: null, attested: true });
    expect(unknown.canSubmit).toBe(false);
    expect(unknown.cycleReason).toContain("unknown");
  });
});

describe("pack, assistant, watcher, and access", () => {
  it("previews export names without changing the original name", () => {
    const pack = previewPack({
      displayName: "Avery Chen",
      documents: [
        {
          kind: "Transcript",
          originalName: "my transcript.pdf",
          content: "original-bytes",
          contentHash: "hash-1",
        },
      ],
      template: harbor.template,
      caseStyle: "preserve",
      bundleKind: "zip",
    });
    expect(pack.ok).toBe(true);
    if (pack.ok) {
      expect(pack.entries[0].originalName).toBe("my transcript.pdf");
      expect(pack.entries[0].exportName).toBe("Chen_A_Transcript.pdf");
      expect(pack.entries[0].content).toBe("original-bytes");
    }
    const zip = buildZip(pack.ok ? pack.entries : []);
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
  });

  it("keeps assistant notes simulated", () => {
    const note = simulateApplicationAssistant({
      programName: "Associate Degree Nursing",
      trackLabel: "ADN",
      completeness: evaluateCompleteness({
        trackKey: "adn",
        checklist: harborItems,
        documentKinds: [],
        attested: false,
        collegeStudentId: "",
        incompleteMode: "block",
        opensAt: Date.UTC(2026, 0, 1),
        closesAt: Date.UTC(2027, 11, 31),
        now: Date.UTC(2026, 11, 10),
        submitted: false,
      }),
      frozen: false,
    });
    expect(note.simulated).toBe(true);
    expect(note.modelCalled).toBe(false);
    expect(note.gaps.length).toBeGreaterThan(0);
  });

  it("dedupes watcher notices by key and does not invent a deadline", () => {
    const notices = buildWatcherNotices({
      applicationId: "app-1",
      programName: "Associate Degree Nursing",
      closesAt: null,
      now: Date.UTC(2026, 11, 10),
      missingLabels: ["TEAS score report"],
      openCorrection: true,
      submitted: false,
    });
    expect(notices.map((notice) => notice.dedupeKey)).toEqual([
      "app-1:deadline-unknown",
      "app-1:missing",
      "app-1:correction",
    ]);
    expect(notices[0].body).toContain("No reminder date was invented");
  });

  it("limits a student to their own application and rejects bad uploads", () => {
    expect(ownsApplication("student-a", "student-a")).toBe(true);
    expect(ownsApplication("student-a", "student-b")).toBe(false);
    expect(rejectDocument({ mimeType: "application/zip", size: 10, kind: "Transcript" })).toContain("PDF");
    expect(rejectDocument({ mimeType: "application/pdf", size: 6 * 1024 * 1024, kind: "Transcript" })).toContain("5 MB");
    expect(rejectDocument({ mimeType: "application/pdf", size: 100, kind: "Transcript" })).toBeNull();
    expect(externalEffectsEnabled()).toBe(false);
  });
});
