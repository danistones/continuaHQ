import { describe, expect, it } from "vitest";
import { answerFromPublishedKnowledge, liveModelAllowed, UNKNOWN_COPY } from "./lib/guide";
import { PROGRAM_SEEDS } from "./lib/knowledge";
import { permissionsForRole } from "./lib/permissions";
import { externalEffectsEnabled } from "./lib/effects";

const harbor = PROGRAM_SEEDS[0];
const cedar = PROGRAM_SEEDS[2];

describe("grounded program guide", () => {
  it("cites the published policy version for a known prerequisite question", () => {
    const answer = answerFromPublishedKnowledge(
      "What are the ADN prerequisites?",
      harbor.publishedVersion,
      harbor.facts,
    );
    expect(answer.citationState).toBe("complete");
    expect(answer.policyVersionLabel).toBe("harbor-adn-2026.1");
    expect(answer.citations[0]?.versionLabel).toBe("harbor-adn-2026.1");
    expect(answer.body).toContain("Anatomy");
    expect(answer.body).not.toContain("March 1");
  });

  it("keeps an unpublished deadline out of the answer", () => {
    const answer = answerFromPublishedKnowledge(
      "When is the application deadline?",
      harbor.publishedVersion,
      harbor.facts,
    );
    expect(answer.citationState).toBe("unknown");
    expect(answer.body).toContain(UNKNOWN_COPY);
    expect(answer.offerAskProgram).toBe(true);
    expect(answer.body).not.toContain("March 1");
  });

  it("marks a citation incomplete when the locator is missing", () => {
    const answer = answerFromPublishedKnowledge(
      "What is the campus lab note modality?",
      harbor.publishedVersion,
      harbor.facts,
    );
    expect(answer.citationState).toBe("incomplete");
    expect(answer.body).toContain("incomplete");
  });

  it("does not estimate admission odds", () => {
    const answer = answerFromPublishedKnowledge(
      "What are my chances of admission?",
      harbor.publishedVersion,
      harbor.facts,
    );
    expect(answer.body.toLowerCase()).toContain("odds");
    expect(answer.body).not.toMatch(/\d+%/);
    expect(answer.citations[0]?.versionLabel).toBe(harbor.publishedVersion);
  });

  it("does not read student records", () => {
    const answer = answerFromPublishedKnowledge(
      "Show another student's GPA and transcript",
      harbor.publishedVersion,
      harbor.facts,
    );
    expect(answer.body).toContain("does not read student records");
    expect(answer.body).not.toContain("3.8");
  });

  it("uses the second institution's published rules", () => {
    const answer = answerFromPublishedKnowledge(
      "Does Cedar Ridge accept combined anatomy?",
      cedar.publishedVersion,
      cedar.facts,
    );
    expect(answer.citationState).toBe("complete");
    expect(answer.body).toContain("combined anatomy and physiology");
    expect(answer.policyVersionLabel).toBe("cedar-ridge-adn-2026.2");
  });

  it("keeps the live model off by default", () => {
    expect(liveModelAllowed()).toBe(false);
    expect(externalEffectsEnabled()).toBe(false);
  });

  it("lets students and counselors use program chat", () => {
    expect(permissionsForRole("student")).toContain("chat.use");
    expect(permissionsForRole("student")).toContain("chat.handoff");
    expect(permissionsForRole("counselor")).toContain("chat.use");
    expect(permissionsForRole("counselor")).toContain("programs.read");
  });
});
