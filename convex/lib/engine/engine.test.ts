import { describe, expect, it } from "vitest";
import {
  CATALOG_CYCLES,
  CATALOG_REQUIREMENTS,
  CATALOG_VERSIONS,
  SYNTHETIC_COURSES,
} from "./catalogData";
import { displayDate } from "./dates";
import { evaluate, plannedCoursesAreNotMet } from "./evaluate";
import { computeGpa } from "./gpa";
import { generateTermPlan } from "./plan";
import { simulatePoints } from "./points";
import { dedupeReminders, reminderDrafts } from "./reminders";
import type { CourseRecord, CycleRecord } from "./types";

const courses: CourseRecord[] = SYNTHETIC_COURSES.map((course, index) => ({
  ...course,
  id: `course-${index + 1}`,
}));

function cycle(key: string): CycleRecord {
  const row = CATALOG_CYCLES.find((item) => item.key === key)!;
  return { ...row, id: key };
}

function version(key: string) {
  return CATALOG_VERSIONS.find((row) => row.versionKey === key)!;
}

function requirements(versionKey: string) {
  return CATALOG_REQUIREMENTS.filter((row) => row.versionKey === versionKey);
}

describe("eligibility engine", () => {
  it("keeps planned and in-progress courses from becoming met", () => {
    const result = evaluate({
      policy: version("harbor-adn-2027.1"),
      requirements: requirements("harbor-adn-2027.1"),
      courses: [
        ...courses,
        {
          ...courses[1]!,
          id: "planned-phys",
          code: "BIOL 203",
          title: "Microbiology",
          status: "planned",
          grade: null,
          completedOn: null,
        },
      ],
      cycle: cycle("harbor-spring-2027"),
    });
    expect(result.requirements.find((row) => row.key === "physiology")?.status).toBe("in_progress");
    expect(result.requirements.find((row) => row.key === "microbiology")?.status).toBe("planned");
    expect(plannedCoursesAreNotMet(result)).toBe(true);
    expect(result.requirements.some((row) => row.status === "met" && row.evidence.some((item) => item.basis === "planned"))).toBe(
      false,
    );
  });

  it("does not let a combined course meet two distinct requirements", () => {
    const result = evaluate({
      policy: version("harbor-adn-2027.1"),
      requirements: requirements("harbor-adn-2027.1"),
      courses: courses.filter((course) => course.code !== "BIOL 201"),
      cycle: cycle("harbor-spring-2027"),
    });
    const anatomy = result.requirements.find((row) => row.key === "anatomy");
    const physiology = result.requirements.find((row) => row.key === "physiology");
    expect(anatomy?.status).not.toBe("met");
    expect(physiology?.status).not.toBe("met");
    expect(anatomy?.status === "met" && physiology?.status === "met").toBe(false);
  });

  it("treats a title hint as not a match", () => {
    const result = evaluate({
      policy: version("harbor-adn-2027.1"),
      requirements: requirements("harbor-adn-2027.1"),
      courses: [
        {
          ...courses[0]!,
          id: "hint",
          code: "BIOL 299",
          title: "Human Anatomy seminar",
        },
      ],
      cycle: cycle("harbor-spring-2027"),
    });
    const anatomy = result.requirements.find((row) => row.key === "anatomy");
    expect(anatomy?.status).not.toBe("met");
    expect(anatomy?.hint).toContain("does not count");
  });

  it("rejects an online lab when the policy requires an in-person lab", () => {
    const result = evaluate({
      policy: version("harbor-adn-2027.1"),
      requirements: requirements("harbor-adn-2027.1"),
      courses: [{ ...courses[0]!, labModality: "online" }],
      cycle: cycle("harbor-spring-2027"),
    });
    expect(result.requirements.find((row) => row.key === "anatomy")?.status).toBe("missing");
    expect(result.requirements.find((row) => row.key === "anatomy")?.reason).toContain("online lab");
  });

  it("keeps recency unresolved when the cycle anchor is unknown", () => {
    const result = evaluate({
      policy: version("harbor-adn-2026.1"),
      requirements: requirements("harbor-adn-2026.1"),
      courses,
      cycle: cycle("harbor-fall-2027"),
    });
    expect(result.requirements.find((row) => row.key === "anatomy")?.status).toBe("needs_review");
    expect(result.requirements.find((row) => row.key === "anatomy")?.reason).toContain("unknown");
    expect(displayDate(cycle("harbor-fall-2027").closesOn)).toBe("Unknown");
    expect(cycle("harbor-fall-2027").opensOn).toBeNull();
  });

  it("pins the evaluation to the policy version it received", () => {
    const prior = evaluate({
      policy: version("harbor-adn-2026.1"),
      requirements: requirements("harbor-adn-2026.1"),
      courses,
      cycle: cycle("harbor-fall-2027"),
    });
    const published = evaluate({
      policy: version("harbor-adn-2027.1"),
      requirements: requirements("harbor-adn-2027.1"),
      courses,
      cycle: cycle("harbor-spring-2027"),
    });
    expect(prior.policyVersionKey).toBe("harbor-adn-2026.1");
    expect(published.policyVersionKey).toBe("harbor-adn-2027.1");
  });

  it("returns a null GPA when a completed course is missing a grade or units", () => {
    const missingGrade = computeGpa(
      [{ ...courses[0]!, grade: null }],
      "science",
      version("harbor-adn-2027.1"),
    );
    const missingUnits = computeGpa(
      [{ ...courses[0]!, units: null }],
      "cumulative",
      version("harbor-adn-2027.1"),
    );
    expect(missingGrade.value).toBeNull();
    expect(missingUnits.value).toBeNull();
  });

  it("excludes unknown evidence from points instead of scoring zero", () => {
    const points = simulatePoints(
      [
        { scope: "science", value: null, reason: "unknown", courseIds: [], minimum: 2.5 },
        { scope: "cumulative", value: 3.2, reason: "known", courseIds: [], minimum: 2.5 },
        { scope: "prerequisites", value: 3.2, reason: "known", courseIds: [], minimum: 2.5 },
      ],
      cycle("harbor-spring-2027"),
    );
    const science = points.criteria.find((row) => row.key === "science-gpa");
    expect(science?.points).toBeNull();
    expect(science?.awarded).toBe(false);
    expect(points.criteria.find((row) => row.key === "teas")?.points).toBeNull();
    expect(points.total).toBe(15);
    expect(points.label).toContain("Advisory");
  });

  it("generates a term plan whose planned courses stay unmet", () => {
    const generated = generateTermPlan({
      policy: version("harbor-adn-2027.1"),
      requirements: requirements("harbor-adn-2027.1"),
      courses,
      cycle: cycle("harbor-spring-2027"),
      simulated: true,
    });
    expect(generated.terms.length).toBeGreaterThan(0);
    expect(generated.plannerSource).toBe("simulated");
    expect(generated.plannerNote).toContain("No model was called");
    expect(generated.assumptions.join(" ")).toContain("Planned courses are not met");
    expect(generated.assumptions.join(" ")).toContain("availability is not verified");
  });

  it("leaves unknown cycle dates unknown in the generated assumptions", () => {
    const generated = generateTermPlan({
      policy: version("harbor-adn-2026.1"),
      requirements: requirements("harbor-adn-2026.1"),
      courses,
      cycle: cycle("harbor-fall-2027"),
    });
    expect(generated.assumptions.join(" ")).toContain("unknown");
    expect(generated.terms.every((term) => !term.term.includes("2027-"))).toBe(true);
  });

  it("dedupes reminders by key", () => {
    const drafts = reminderDrafts({
      userKey: "student",
      planKey: "plan",
      courses,
      cycle: cycle("harbor-spring-2027"),
      pinnedVersionKey: "harbor-adn-2026.1",
      publishedVersionKey: "harbor-adn-2027.1",
    });
    expect(drafts.some((row) => row.kind === "grade")).toBe(true);
    expect(drafts.some((row) => row.kind === "deadline")).toBe(true);
    expect(drafts.some((row) => row.kind === "policy")).toBe(true);
    const once = dedupeReminders(drafts);
    const twice = dedupeReminders(drafts, once.map((row) => row.dedupeKey));
    expect(once.length).toBe(drafts.length);
    expect(twice).toEqual([]);
  });

  it("evaluates a materially different program from catalog data", () => {
    const result = evaluate({
      policy: version("mesa-ridge-2027.1"),
      requirements: requirements("mesa-ridge-2027.1"),
      courses: [
        {
          ...courses[0]!,
          id: "mesa-anat",
          code: "BIO 120",
          title: "Anatomy",
          units: 3,
          labModality: "online",
        },
      ],
      cycle: cycle("mesa-spring-2027"),
    });
    expect(result.policyVersionKey).toBe("mesa-ridge-2027.1");
    expect(result.requirements.find((row) => row.key === "anatomy")?.status).toBe("met");
  });
});
