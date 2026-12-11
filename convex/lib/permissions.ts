import type { RoleKey } from "./roles";
import { STAFF_ROLES } from "./roles";

export type PermissionDef = {
  key: string;
  label: string;
  area: string;
};

/** Permission keys later modules check with requirePermission. */
export const PERMISSIONS: PermissionDef[] = [
  { key: "account.readOwn", label: "Read own account", area: "account" },
  { key: "account.manageOwn", label: "Manage own account", area: "account" },
  { key: "applications.readOwn", label: "Read own applications", area: "applications" },
  { key: "applications.manageOwn", label: "Manage own applications", area: "applications" },
  { key: "staff.access", label: "Open staff features", area: "staff" },
  { key: "memberships.manage", label: "Manage memberships", area: "memberships" },
  { key: "invitations.manage", label: "Manage invitations", area: "invitations" },
  { key: "programs.read", label: "Read programs", area: "programs" },
  { key: "programs.write", label: "Edit programs", area: "programs" },
  { key: "policies.read", label: "Read policies", area: "policies" },
  { key: "policies.write", label: "Edit policies", area: "policies" },
  { key: "policies.certify", label: "Certify policies", area: "policies" },
  { key: "sessions.manage", label: "Manage info sessions", area: "sessions" },
  { key: "messages.read", label: "Read program messages", area: "messages" },
  { key: "messages.write", label: "Write program messages", area: "messages" },
  { key: "caseload.read", label: "Read consented caseload", area: "caseload" },
  { key: "transcripts.review", label: "Review transcripts", area: "transcripts" },
  { key: "owner.dashboard", label: "Open the owner dashboard", area: "owner" },
  { key: "owner.usage", label: "Read usage and cost", area: "owner" },
];

export const STUDENT_PERMISSIONS = [
  "account.readOwn",
  "account.manageOwn",
  "applications.readOwn",
  "applications.manageOwn",
];

export const STAFF_PERMISSIONS = PERMISSIONS.filter(
  (permission) => !permission.key.startsWith("owner."),
).map((permission) => permission.key);

export const FOUNDER_PERMISSIONS = PERMISSIONS.map((permission) => permission.key);

export function permissionsForRole(role: RoleKey): string[] {
  if (role === "student") return STUDENT_PERMISSIONS;
  if (role === "founder") return FOUNDER_PERMISSIONS;
  if (STAFF_ROLES.includes(role)) return STAFF_PERMISSIONS;
  return [];
}
