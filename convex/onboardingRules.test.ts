import { describe, expect, it } from "vitest";
import {
  accountAttempts,
  canSkip,
  classifyAttempt,
  consentIsComplete,
  defaultSteps,
  detectDiscrepancies,
  ownsRecord,
  previewDocumentName,
  progressPercent,
  resumeStep,
  simulateTranscriptRead,
} from "./lib/onboardingRules";
import { externalEffectsEnabled } from "./lib/effects";

describe("onboarding rules", () => {
  it("starts empty and resumes the first incomplete step", () => {
    const steps = defaultSteps();
    expect(progressPercent(steps)).toBe(0);
    expect(resumeStep(steps, "privacy")).toBe("privacy");
    expect(canSkip("privacy")).toBe(false);
    expect(canSkip("transcripts")).toBe(true);
    expect(canSkip("consent")).toBe(true);
  });

  it("counts a skipped optional step toward progress", () => {
    const steps = defaultSteps().map((step) =>
      step.key === "transcripts" ? { ...step, status: "skipped" as const } : step,
    );
    expect(progressPercent(steps)).toBeGreaterThan(0);
    expect(resumeStep(steps, "transcripts")).not.toBe("transcripts");
  });

  it("classifies repeats, withdrawals, and forgiveness without treating unknown grades as zero", () => {
    expect(classifyAttempt("B", "completed", 0)).toBe("first");
    expect(classifyAttempt("A", "completed", 1)).toBe("repeat");
    expect(classifyAttempt("W", "withdrawn", 0)).toBe("withdrawal");
    expect(classifyAttempt("F", "forgiven", 0)).toBe("forgiven");
    const counted = accountAttempts([
      {
        id: "1",
        institutionName: "Harbor College",
        courseCode: "BIOL 201",
        grade: "B",
        term: "Fall 2024",
        attemptKind: "first",
        status: "completed",
      },
      {
        id: "2",
        institutionName: "Harbor College",
        courseCode: "BIOL 201",
        grade: "A",
        term: "Fall 2025",
        attemptKind: "repeat",
        status: "completed",
      },
      {
        id: "3",
        institutionName: "Harbor College",
        courseCode: "CHEM 101",
        grade: "W",
        term: "Spring 2024",
        attemptKind: "withdrawal",
        status: "withdrawn",
      },
      {
        id: "4",
        institutionName: "Harbor College",
        courseCode: "MICR 220",
        grade: "",
        term: "Spring 2025",
        attemptKind: "first",
        status: "completed",
      },
    ]);
    expect(counted.find((row) => row.id === "1")?.countsTowardGpa).toBe(false);
    expect(counted.find((row) => row.id === "2")?.countsTowardGpa).toBe(true);
    expect(counted.find((row) => row.id === "3")?.countsTowardUnits).toBe(false);
    expect(counted.find((row) => row.id === "4")?.countsTowardGpa).toBeNull();
  });

  it("keeps naming previews deterministic and institution-specific", () => {
    const harbor = previewDocumentName({
      displayName: "Avery Chen",
      institutionName: "Harbor College",
      institutionSlug: "harbor-college",
      kind: "transcript",
      officialKind: "unofficial",
      version: 1,
    });
    const cedar = previewDocumentName({
      displayName: "Avery Chen",
      institutionName: "Cedar Ridge College",
      institutionSlug: "cedar-ridge",
      kind: "transcript",
      officialKind: "unofficial",
      version: 2,
    });
    expect(harbor).toContain("Chen");
    expect(harbor).not.toEqual(cedar);
    expect(
      previewDocumentName({
        displayName: "Avery Chen",
        institutionName: "Harbor College",
        institutionSlug: "harbor-college",
        kind: "transcript",
        officialKind: "unofficial",
        version: 1,
      }),
    ).toBe(harbor);
  });

  it("simulates transcript reads without a model and preserves verbatim titles", () => {
    const text = `Institution: Harbor College
Student: Avery Chen
BIOL 201 | Human Anatomy | 4 | B | Fall 2024 | completed
CHEM 101 | Introductory Chemistry | 4 | W | Spring 2024 | withdrawn
`;
    const ready = simulateTranscriptRead("harbor-unofficial.txt", text);
    expect(ready.status).toBe("ready");
    if (ready.status === "ready") {
      expect(ready.rows[0]?.verbatimTitle ?? ready.rows[0]?.title).toBe("Human Anatomy");
      expect(ready.rows.some((row) => row.title === "Introductory Chemistry")).toBe(true);
    }
    expect(simulateTranscriptRead("harbor-pending.txt", text).status).toBe("pending");
    expect(simulateTranscriptRead("harbor-fail.txt", "PARSE_FAIL").status).toBe("failed");
    expect(simulateTranscriptRead("empty.txt", "").status).toBe("failed");
  });

  it("detects missing institutions and name mismatches", () => {
    const drafts = detectDiscrepancies({
      displayName: "Avery Chen",
      courses: [
        {
          institutionName: "Cedar Ridge College",
          courseCode: "BIOL 210",
          title: "Anatomy and Physiology",
          provenance: "self_reported",
        },
      ],
      documents: [
        {
          institutionName: "Harbor College",
          kind: "transcript",
          parsedName: "Avery C.",
        },
      ],
    });
    expect(drafts.some((row) => row.kind === "missing_institution")).toBe(true);
    expect(drafts.some((row) => row.kind === "name_mismatch")).toBe(true);
  });

  it("rejects incomplete counselor consent and foreign records", () => {
    expect(
      consentIsComplete({
        recipientLabel: "",
        institutionName: "Harbor College",
        purpose: "Advising review",
        records: ["courses"],
        expiresAt: Date.now() + 86_400_000,
        now: Date.now(),
      }),
    ).toBe(false);
    expect(
      consentIsComplete({
        recipientLabel: "Jordan Hale",
        institutionName: "Harbor College",
        purpose: "Advising review",
        records: ["courses"],
        expiresAt: Date.now() + 86_400_000,
        now: Date.now(),
      }),
    ).toBe(true);
    expect(ownsRecord("student-a", "student-a")).toBe(true);
    expect(ownsRecord("student-a", "student-b")).toBe(false);
    expect(externalEffectsEnabled()).toBe(false);
  });
});
