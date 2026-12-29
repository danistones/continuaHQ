import { roles } from "./staffChecks.ts";
export type StaffRole = keyof typeof roles;
export type InviteFields = {
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
  programId: string;
};
export const lifetime = 7 * 86400000;
export const normalizeInvite = <T extends InviteFields>(a: T) => ({
  ...a,
  firstName: a.firstName.trim().replace(/\s+/g, " "),
  lastName: a.lastName.trim().replace(/\s+/g, " "),
  email: a.email.trim().toLowerCase(),
});
export type InviteCheck =
  | { kind: "available" | "student" | "blocked" | "ambiguous" }
  | { kind: "staff"; id: string; name: string }
  | { kind: "pending"; expiresAt: number }
  | { kind: "sending" | "revoking" }
  | { kind: "cooldown"; retryAfter: number };

export function validInviteEmail(email: string) {
  return (
    email.length <= 254 &&
    /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
  );
}
export function inviteError(input: InviteFields) {
  const a = normalizeInvite(input);
  if (
    !a.firstName ||
    !a.lastName ||
    a.firstName.length + a.lastName.length > 79
  )
    return "Enter a first and last name totaling at most 79 characters.";
  if (!validInviteEmail(a.email)) return "Enter a valid work email address.";
  if (!a.programId || !Object.hasOwn(roles, a.role))
    return "Choose a program and role.";
  return "";
}
export type AccessRow = {
  accountId?: string;
  id: string;
  pathwayIds?: string[];
  name: string;
  email: string;
  role: StaffRole;
  programId: string;
  state:
    | "creating"
    | "pending"
    | "active"
    | "paused"
    | "revoked"
    | "expired"
    | "failed"
    | "blocked";
  revision: number;
  updatedAt: number;
  expiresAt?: number;
  revocationPending?: boolean;
};
export const stateLabels = {
  creating: "Sending",
  pending: "Invited",
  active: "Active",
  paused: "Paused",
  revoked: "Revoked",
  expired: "Expired",
  failed: "Failed",
  blocked: "Blocked",
} as const;
export const visibleState = (r: AccessRow, now: number): AccessRow["state"] =>
  r.expiresAt && r.expiresAt <= now && r.state === "pending"
    ? "expired"
    : r.state === "creating" && r.updatedAt + 120000 < now
      ? "failed"
      : r.state;
