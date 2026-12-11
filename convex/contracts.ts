/**
 * Contracts later feature modules use. They do not create a second identity store.
 *
 * Identity: Convex Auth session, then users + memberships.
 * Authorization: requirePermission(permissionKey) on the server.
 * Student sign-up creates a student membership only.
 * Staff and founder accounts start from invitations.
 */
export const MODULE_CONTRACTS = [
  {
    id: "onboarding",
    features: ["ST-001", "ST-002", "SR-001", "SR-002", "SR-003", "SR-004", "AG-002"],
    permission: "account.manageOwn",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "profile",
    features: ["ST-010", "ST-009", "PD-003"],
    permission: "account.readOwn",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "education-plan",
    features: ["AP-001", "AP-002", "AP-005", "ST-006", "ST-013"],
    permission: "account.manageOwn",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "programs",
    features: ["PD-001", "PD-002", "PD-005", "PD-006", "PA-001"],
    permission: "programs.read",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "program-chat",
    features: ["ST-003", "AG-001", "ST-012"],
    permission: "programs.read",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "info-sessions",
    features: ["PD-004", "ST-005", "AS-002"],
    permission: "sessions.manage",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "certification",
    features: ["CA-003", "UX-003", "CA-002"],
    permission: "policies.certify",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "applications",
    features: ["ST-011", "APL-001", "APL-002", "APL-003", "APL-004", "APL-005", "APL-006", "AS-004", "AG-004", "AG-006"],
    permission: "applications.manageOwn",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied", "frozen"],
  },
  {
    id: "owner-dashboard",
    features: ["FA-001", "FA-002", "FA-005", "MT-001"],
    permission: "owner.dashboard",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "messenger",
    features: ["ST-004", "AS-001"],
    permission: "messages.read",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
  {
    id: "transcript-intake",
    features: ["ST-008", "AS-010", "SR-008"],
    permission: "transcripts.review",
    states: ["loading", "empty", "success", "error", "incomplete", "permission-denied"],
  },
] as const;

/** Metering boundary later paid calls must use. No provider is called here. */
export const METERING_CONTRACT = {
  feature: "MT-001",
  requiredBeforePaidCall: true,
  unknownCostIsNotZero: true,
} as const;
