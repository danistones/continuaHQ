/**
 * Transcript email intake.
 * Features: ST-008, AS-010, SR-008, SR-007.
 * Staff review uses transcripts.review. Students read their own deliveries.
 * Simulated inbound messages only. External mail stays off.
 */
export const TRANSCRIPT_INTAKE_CONTRACT = {
  features: ["ST-008", "AS-010", "SR-008", "SR-007"],
  staffPermission: "transcripts.review",
  studentPermission: "transcripts.readOwn",
  states: [
    "loading",
    "empty",
    "success",
    "quarantine",
    "error",
    "incomplete",
    "permission-denied",
  ],
} as const;

export type IntakeState =
  | "loading"
  | "empty"
  | "success"
  | "quarantine"
  | "error"
  | "incomplete"
  | "permission-denied"
  | "ready";

export type IntakeItem = {
  id: string;
  messageKey: string;
  fromAddress: string;
  subject: string;
  claimedStudentEmail: string;
  claimedStudentName: string;
  claimedStudentIdentifier: string;
  institutionName: string;
  claimedKind: "official" | "unofficial";
  deliveryProof: "simulated-channel-token" | "none";
  attachmentName: string;
  status: "matched" | "quarantined" | "incomplete-identity" | "error";
  documentKind: "official" | "unofficial" | "unconfirmed";
  officialProven: boolean;
  quarantineReason: string | null;
};

export type DeliveryItem = {
  id: string;
  subject: string;
  institutionName: string;
  status: string;
  documentKind: string;
  officialProven: boolean;
  attachmentName: string;
};

export type HistoryItem = {
  id: string;
  action: string;
  detail: string;
};

export type NoticeItem = {
  id: string;
  title: string;
  body: string;
};
