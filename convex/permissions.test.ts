import { describe, expect, it } from "vitest";
import { permissionsForRole, STAFF_PERMISSIONS, STUDENT_PERMISSIONS } from "./lib/permissions";
import { isInvitedRole, isStaffRole } from "./lib/roles";
import { externalEffectsEnabled } from "./lib/effects";

describe("role permissions", () => {
  it("gives students their own account permissions and program messages", () => {
    expect(permissionsForRole("student")).toEqual(STUDENT_PERMISSIONS);
    expect(permissionsForRole("student")).toContain("messages.read");
    expect(permissionsForRole("student")).toContain("messages.write");
    expect(permissionsForRole("student")).not.toContain("staff.access");
  });

  it("gives every staff role the full staff permission set", () => {
    for (const role of ["counselor", "program_director", "program_coordinator", "program_admin"] as const) {
      expect(isStaffRole(role)).toBe(true);
      expect(permissionsForRole(role)).toEqual(STAFF_PERMISSIONS);
      expect(permissionsForRole(role)).toContain("staff.access");
      expect(permissionsForRole(role)).not.toContain("owner.dashboard");
    }
  });

  it("keeps staff and founder accounts invitation only", () => {
    expect(isInvitedRole("student")).toBe(false);
    expect(isInvitedRole("counselor")).toBe(true);
    expect(isInvitedRole("founder")).toBe(true);
    expect(permissionsForRole("founder")).toContain("owner.dashboard");
  });

  it("keeps external side effects off by default", () => {
    expect(externalEffectsEnabled()).toBe(false);
  });
});
