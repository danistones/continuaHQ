import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";
import { certificationLabel, cycleStatus, programCycleStatus } from "./lib/programView";
import { externalEffectsEnabled } from "./lib/effects";
import { PROGRAM_CATALOG } from "../fixtures/programs";

const modules = (
  import.meta as ImportMeta & {
    glob: (pattern: string) => Record<string, () => Promise<unknown>>;
  }
).glob("./**/*.ts");

describe("program view helpers", () => {
  it("keeps missing cycle dates unknown", () => {
    expect(cycleStatus({}, Date.now())).toBe("unknown");
    expect(programCycleStatus([], Date.now())).toBe("unknown");
  });

  it("does not treat source review as certification", () => {
    const badge = certificationLabel({
      reviewStatus: "source_reviewed",
      certificationStatus: "uncertified",
      certificationSimulated: false,
      programName: "Harbor College",
    });
    expect(badge.label).toBe("Source reviewed");
    expect(badge.tone).toBe("source");
  });

  it("labels simulated certification as simulated", () => {
    const badge = certificationLabel({
      reviewStatus: "source_reviewed",
      certificationStatus: "institution_certified",
      certificationSimulated: true,
      certifiedByLabel: "Cedar Ridge program reviewer (simulated)",
      programName: "Cedar Ridge College",
    });
    expect(badge.label).toBe("Simulated program confirmation");
    expect(badge.tone).toBe("simulated");
  });

  it("keeps a second institution with different rules", () => {
    const harbor = PROGRAM_CATALOG.find((program) => program.slug === "harbor-adn");
    const cedar = PROGRAM_CATALOG.find((program) => program.slug === "cedar-ridge-radiologic");
    expect(harbor?.published?.selectionMethod).toBe("multi_criteria");
    expect(cedar?.published?.selectionMethod).toBe("lottery");
    expect(harbor?.published?.requirements.find((item) => item.compareKey === "anatomy")?.recencyYears).toBe(5);
    expect(cedar?.published?.requirements.find((item) => item.compareKey === "anatomy")?.recencyYears).toBe(10);
    expect(harbor?.published?.requirements.find((item) => item.compareKey === "anatomy")?.combinedCourseRejected).toBe(true);
    expect(cedar?.published?.requirements.find((item) => item.compareKey === "anatomy")?.combinedCourseRejected).toBe(false);
  });

  it("keeps external side effects off", () => {
    expect(externalEffectsEnabled()).toBe(false);
  });
});

describe("published program queries", () => {
  it("returns published programs only and hides draft wording", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(api.programs.ensureSyntheticCatalog, {});
    const directory = await t.query(api.programs.directory, { now: Date.UTC(2026, 11, 10) });
    const slugs = directory.programs.map((program) => program.slug);
    expect(slugs).toContain("harbor-adn");
    expect(slugs).toContain("cedar-ridge-radiologic");
    expect(slugs).not.toContain("harbor-draft-lvn");
    expect(slugs).not.toContain("cedar-ridge-draft-sonography");

    const detail = await t.query(api.programs.bySlug, { slug: "harbor-adn" });
    expect(detail.status).toBe("ready");
    if (detail.status === "ready") {
      const wording = detail.program.requirements.map((item) => item.originalWording).join(" ");
      expect(wording).not.toContain("DRAFT ONLY");
      expect(detail.program.badgeLabel).toBe("Source reviewed");
      expect(detail.program.cycles.some((cycle) => cycle.name === "Draft cycle")).toBe(false);
      const missingCost = detail.program.info.find((item) => item.title === "Uniform and supply estimate");
      expect(missingCost?.amountProvided).toBe(false);
      expect(missingCost?.amountLabel).toBeNull();
    }
  });

  it("returns a designed not-found for an unpublished slug", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(api.programs.ensureSyntheticCatalog, {});
    const draft = await t.query(api.programs.bySlug, { slug: "harbor-draft-lvn" });
    expect(draft).toEqual({ status: "not-found" });
    const missing = await t.query(api.programs.bySlug, { slug: "missing-program" });
    expect(missing).toEqual({ status: "not-found" });
  });

  it("compares published programs without inventing missing values", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(api.programs.ensureSyntheticCatalog, {});
    const compared = await t.query(api.programs.compare, {
      slugs: ["harbor-adn", "cedar-ridge-radiologic"],
    });
    expect(compared.status).toBe("ready");
    if (compared.status === "ready") {
      const exam = compared.rows.find((row) => row.key === "exam");
      expect(exam?.values.some((value) => value.text.includes("TEAS"))).toBe(true);
      expect(exam?.values.some((value) => value.text.includes("HESI"))).toBe(true);
    }
    const hidden = await t.query(api.programs.compare, {
      slugs: ["harbor-adn", "harbor-draft-lvn"],
    });
    expect(hidden.status).toBe("invalid");
  });

  it("filters the directory by field and credential", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(api.programs.ensureSyntheticCatalog, {});
    const nursing = await t.query(api.programs.directory, { field: "Nursing", credential: "ADN" });
    expect(nursing.programs.map((program) => program.slug)).toEqual(["harbor-adn"]);
  });

  it("denies staff editing when the caller is signed out", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(api.programs.ensureSyntheticCatalog, {});
    const list = await t.query(api.programStaff.listEditable, {});
    expect(list.status).toBe("unauthenticated");
    const saved = await t.mutation(api.programStaff.saveDraft, {
      slug: "harbor-adn",
      summary: "Should not save",
      selectionMethod: "lottery",
      selectionNotes: "Denied",
    });
    expect(saved.status).toBe("unauthenticated");
    const detail = await t.query(api.programs.bySlug, { slug: "harbor-adn" });
    if (detail.status === "ready") {
      expect(detail.program.selectionMethod).toBe("multi_criteria");
    }
  });

  it("lists only published programs for an institution", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(api.programs.ensureSyntheticCatalog, {});
    const harbor = await t.query(api.programs.institutionBySlug, { slug: "harbor-college" });
    expect(harbor.status).toBe("ready");
    if (harbor.status === "ready") {
      expect(harbor.institution.programs.map((program) => program.slug)).toEqual(["harbor-adn"]);
    }
    const cedar = await t.query(api.programs.institutionBySlug, { slug: "cedar-ridge-college" });
    expect(cedar.status).toBe("ready");
    if (cedar.status === "ready") {
      expect(cedar.institution.timezone).toBe("America/Chicago");
      expect(cedar.institution.programs.map((program) => program.slug)).toEqual(["cedar-ridge-radiologic"]);
    }
  });
});
