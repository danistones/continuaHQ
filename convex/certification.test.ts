import { describe, expect, it } from "vitest";
import {
  badgeFor,
  canConfirm,
  canReviewSource,
  canSign,
  confirmationComplete,
  contentHash,
} from "./lib/certification";
import { externalEffectsEnabled } from "./lib/effects";

const complete = {
  wordingMatchesSource: true,
  citationsAccurate: true,
  trackScopeCorrect: true,
  cycleDataAccurate: true,
  staffAttestation: true,
};

describe("certification rules", () => {
  it("requires every confirmation statement", () => {
    expect(confirmationComplete(complete)).toBe(true);
    expect(confirmationComplete({ ...complete, citationsAccurate: false })).toBe(false);
  });

  it("lets program staff confirm and limits signing to authorized approvers", () => {
    expect(canConfirm("counselor")).toBe(true);
    expect(canConfirm("program_coordinator")).toBe(true);
    expect(canConfirm("program_director")).toBe(true);
    expect(canConfirm("program_admin")).toBe(true);
    expect(canConfirm("student")).toBe(false);
    expect(canConfirm("founder")).toBe(false);
    expect(canSign("program_director")).toBe(true);
    expect(canSign("program_admin")).toBe(true);
    expect(canSign("counselor")).toBe(false);
    expect(canSign("program_coordinator")).toBe(false);
    expect(canSign("founder")).toBe(false);
    expect(canSign("student")).toBe(false);
    expect(canReviewSource("founder")).toBe(true);
  });

  it("keeps founder source review distinct from institutional certification", () => {
    const reviewed = badgeFor({
      programTitle: "Harbor College ADN",
      sourceReviewed: true,
      certificationStatus: null,
      signedContentHash: null,
      currentContentHash: "abc",
      certifiedVersionId: null,
      currentVersionId: "v1",
    });
    expect(reviewed.kind).toBe("source-reviewed");
    expect(reviewed.shield).toBe(false);
    expect(reviewed.label).toBe("Source reviewed");

    const certified = badgeFor({
      programTitle: "Harbor College ADN",
      sourceReviewed: true,
      certificationStatus: "certified",
      signedContentHash: "abc",
      currentContentHash: "abc",
      certifiedVersionId: "v1",
      currentVersionId: "v1",
    });
    expect(certified.kind).toBe("certified");
    expect(certified.shield).toBe(true);
    expect(certified.label).toBe("Verified by Harbor College ADN");
  });

  it("invalidates the badge when the signed content no longer matches", () => {
    const changed = badgeFor({
      programTitle: "Harbor College ADN",
      sourceReviewed: true,
      certificationStatus: "certified",
      signedContentHash: "abc",
      currentContentHash: "def",
      certifiedVersionId: "v1",
      currentVersionId: "v2",
    });
    expect(changed.kind).toBe("invalidated");
    expect(changed.shield).toBe(false);

    const marked = badgeFor({
      programTitle: "Harbor College ADN",
      sourceReviewed: true,
      certificationStatus: "invalidated",
      signedContentHash: "abc",
      currentContentHash: "def",
      certifiedVersionId: "v1",
      currentVersionId: "v2",
    });
    expect(marked.kind).toBe("invalidated");
    expect(marked.label).toBe("Certification invalidated");
  });

  it("changes the content hash when published wording changes", () => {
    const first = contentHash({
      title: "ADN track",
      summary: "Published ADN track requirements.",
      requirementsText: "Five years.",
      versionNumber: 1,
    });
    const second = contentHash({
      title: "ADN track",
      summary: "Published ADN track requirements.",
      requirementsText: "Seven years.",
      versionNumber: 2,
    });
    expect(first).not.toBe(second);
  });

  it("keeps external side effects off", () => {
    expect(externalEffectsEnabled()).toBe(false);
  });
});
