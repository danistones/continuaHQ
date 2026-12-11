import { describe, expect, it } from "vitest";
import { matchTranscript, officialDeliveryProven } from "./lib/transcriptMatch";
import { SIMULATED_INBOUND, TRANSCRIPT_STUDENTS } from "../fixtures/transcripts";
import { externalEffectsEnabled } from "./lib/effects";
import { permissionsForRole } from "./lib/permissions";

const students = [
  {
    userId: "student-avery",
    legalName: TRANSCRIPT_STUDENTS.avery.legalName,
    email: TRANSCRIPT_STUDENTS.avery.email,
    studentIdentifier: TRANSCRIPT_STUDENTS.avery.studentIdentifier,
    activeStudent: true,
  },
  {
    userId: "student-samira",
    legalName: TRANSCRIPT_STUDENTS.samira.legalName,
    email: TRANSCRIPT_STUDENTS.samira.email,
    studentIdentifier: TRANSCRIPT_STUDENTS.samira.studentIdentifier,
    activeStudent: true,
  },
];

describe("transcript intake matching", () => {
  it("attaches a proven official transcript to the matched student", () => {
    const decision = matchTranscript(SIMULATED_INBOUND.matchedOfficial, students);
    expect(decision.status).toBe("matched");
    if (decision.status === "matched") {
      expect(decision.userId).toBe("student-avery");
      expect(decision.documentKind).toBe("official");
      expect(decision.officialProven).toBe(true);
    }
  });

  it("does not treat sender address as official proof", () => {
    expect(officialDeliveryProven(SIMULATED_INBOUND.senderOnlyOfficialClaim)).toBe(false);
    const decision = matchTranscript(SIMULATED_INBOUND.senderOnlyOfficialClaim, students);
    expect(decision.status).toBe("quarantined");
    expect(decision.officialProven).toBe(false);
    if (decision.status === "quarantined") {
      expect(decision.reason).toContain("Sender address alone");
    }
  });

  it("quarantines an unmatched item", () => {
    const decision = matchTranscript(SIMULATED_INBOUND.unmatched, students);
    expect(decision.status).toBe("quarantined");
    expect(decision.documentKind).toBe("unconfirmed");
  });

  it("holds an incomplete identity match for staff confirmation", () => {
    const decision = matchTranscript(SIMULATED_INBOUND.incompleteIdentity, students);
    expect(decision.status).toBe("incomplete-identity");
    if (decision.status === "incomplete-identity") {
      expect(decision.candidateUserId).toBe("student-avery");
    }
  });

  it("keeps a matched unofficial transcript unofficial", () => {
    const decision = matchTranscript(SIMULATED_INBOUND.unofficialMatched, students);
    expect(decision.status).toBe("matched");
    if (decision.status === "matched") {
      expect(decision.documentKind).toBe("unofficial");
      expect(decision.officialProven).toBe(false);
    }
  });

  it("returns an error for a malformed message", () => {
    const decision = matchTranscript(SIMULATED_INBOUND.malformed, students);
    expect(decision.status).toBe("error");
  });

  it("gives students delivery tracking and staff transcript review", () => {
    expect(permissionsForRole("student")).toContain("transcripts.readOwn");
    expect(permissionsForRole("student")).not.toContain("transcripts.review");
    expect(permissionsForRole("counselor")).toContain("transcripts.review");
  });

  it("keeps external side effects off", () => {
    expect(externalEffectsEnabled()).toBe(false);
  });
});
