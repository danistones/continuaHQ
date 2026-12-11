import { v } from "convex/values";

export const roleKey = v.union(
  v.literal("student"),
  v.literal("counselor"),
  v.literal("program_director"),
  v.literal("program_coordinator"),
  v.literal("program_admin"),
  v.literal("founder"),
);

export type RoleKey =
  | "student"
  | "counselor"
  | "program_director"
  | "program_coordinator"
  | "program_admin"
  | "founder";

export const STAFF_ROLES: RoleKey[] = [
  "counselor",
  "program_director",
  "program_coordinator",
  "program_admin",
];

export const ROLE_LABELS: Record<RoleKey, string> = {
  student: "Student",
  counselor: "Counselor",
  program_director: "Program director",
  program_coordinator: "Program coordinator",
  program_admin: "Program admin",
  founder: "Founder",
};

export function isStaffRole(role: RoleKey): boolean {
  return STAFF_ROLES.includes(role);
}

export function isInvitedRole(role: RoleKey): boolean {
  return role !== "student";
}
