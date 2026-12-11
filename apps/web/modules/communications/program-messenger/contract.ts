/**
 * Program messenger contract.
 *
 * Features: ST-004, AS-001, AD-004, and the counselor admissions handoff in CO-006.
 * Roles: student sees own threads. Staff see the one inbox for their college.
 * Counselors see counseling-queue threads and threads they handed off.
 *
 * Each college has one inbox. Every message carries a track label such as ADN or LVN-ADN.
 * A student send happens only on explicit submit.
 * Agent-authored staff replies stay pending until an authorized person approves them.
 * Email aliases stay off. In-app messages are canonical.
 */
export const PROGRAM_MESSENGER_CONTRACT = {
  id: "messenger",
  features: ["ST-004", "AS-001", "AD-004", "CO-006"],
  permission: "messages.read",
  states: [
    "loading",
    "empty",
    "success",
    "error",
    "missing-track",
    "permission-denied",
  ],
} as const;
