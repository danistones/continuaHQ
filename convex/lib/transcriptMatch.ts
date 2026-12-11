/**
 * Deterministic transcript intake matching.
 * Sender address alone never proves an official transcript.
 */

export type DeliveryProof = "simulated-channel-token" | "none";
export type ClaimedKind = "official" | "unofficial";

export type InboundTranscript = {
  messageKey: string;
  fromAddress: string;
  subject: string;
  claimedStudentEmail: string;
  claimedStudentName: string;
  claimedStudentIdentifier: string;
  institutionName: string;
  claimedKind: ClaimedKind;
  deliveryProof: DeliveryProof;
  attachmentName: string;
};

export type StudentIdentity = {
  userId: string;
  legalName: string;
  email: string;
  studentIdentifier: string;
  activeStudent: boolean;
};

export type MatchDecision =
  | {
      status: "matched";
      userId: string;
      documentKind: "official" | "unofficial";
      officialProven: boolean;
      reason: string;
    }
  | {
      status: "quarantined";
      documentKind: "unconfirmed";
      officialProven: false;
      reason: string;
      candidateUserId?: string;
    }
  | {
      status: "incomplete-identity";
      documentKind: "unconfirmed";
      officialProven: false;
      reason: string;
      candidateUserId: string;
    }
  | {
      status: "error";
      documentKind: "unconfirmed";
      officialProven: false;
      reason: string;
    };

export function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function officialDeliveryProven(message: InboundTranscript): boolean {
  return message.claimedKind === "official" && message.deliveryProof === "simulated-channel-token";
}

export function validateInbound(message: InboundTranscript): string | null {
  if (!message.messageKey.trim()) return "The message is missing an identifier.";
  if (!message.fromAddress.trim() || !message.subject.trim()) return "The message is missing sender or subject.";
  if (!message.attachmentName.trim()) return "The message has no transcript attachment.";
  if (message.claimedKind !== "official" && message.claimedKind !== "unofficial") {
    return "The document kind is not recognized.";
  }
  return null;
}

export function matchTranscript(
  message: InboundTranscript,
  students: StudentIdentity[],
): MatchDecision {
  const invalid = validateInbound(message);
  if (invalid) {
    return { status: "error", documentKind: "unconfirmed", officialProven: false, reason: invalid };
  }

  const email = normalizeEmail(message.claimedStudentEmail);
  const name = normalizeName(message.claimedStudentName);
  const identifier = message.claimedStudentIdentifier.trim();

  if (!email || !name) {
    return {
      status: "quarantined",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "Claimed student identity is incomplete, so the item stays quarantined.",
    };
  }

  const active = students.filter((student) => student.activeStudent);
  const byEmail = active.filter((student) => normalizeEmail(student.email) === email);
  const byIdentifier = identifier
    ? active.filter((student) => student.studentIdentifier === identifier)
    : [];

  if (byEmail.length > 1 || byIdentifier.length > 1) {
    return {
      status: "quarantined",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "More than one student matches this identity, so the item stays quarantined.",
    };
  }

  const emailMatch = byEmail[0];
  const identifierMatch = byIdentifier[0];

  if (emailMatch && identifierMatch && emailMatch.userId !== identifierMatch.userId) {
    return {
      status: "incomplete-identity",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "The claimed email and student identifier point to different students.",
      candidateUserId: emailMatch.userId,
    };
  }

  const candidate = emailMatch ?? identifierMatch;
  if (!candidate) {
    return {
      status: "quarantined",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "No student matches the claimed identity. Sender address is not used as proof.",
    };
  }

  const nameMatches = normalizeName(candidate.legalName) === name;
  const identifierMatches = !identifier || candidate.studentIdentifier === identifier;
  const emailMatches = normalizeEmail(candidate.email) === email;

  if (!emailMatches || !nameMatches || !identifierMatches) {
    return {
      status: "incomplete-identity",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "The claimed identity matches a student only in part. Staff must confirm the match.",
      candidateUserId: candidate.userId,
    };
  }

  if (identifier && candidate.studentIdentifier !== identifier) {
    return {
      status: "incomplete-identity",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "The student identifier does not match the claimed identity.",
      candidateUserId: candidate.userId,
    };
  }

  const proven = officialDeliveryProven(message);
  if (message.claimedKind === "official" && !proven) {
    return {
      status: "quarantined",
      documentKind: "unconfirmed",
      officialProven: false,
      reason: "Sender address alone does not prove an official transcript. Delivery proof is missing.",
      candidateUserId: candidate.userId,
    };
  }

  if (message.claimedKind === "unofficial") {
    return {
      status: "matched",
      userId: candidate.userId,
      documentKind: "unofficial",
      officialProven: false,
      reason: "Identity matched. An unofficial transcript stays unofficial.",
    };
  }

  return {
    status: "matched",
    userId: candidate.userId,
    documentKind: "official",
    officialProven: true,
    reason: "Identity matched and simulated official delivery was proven.",
  };
}
