export type Portal = "student" | "staff";
export const primary = "https://continua.sh";
export const portals = {
  student: "https://student.continua.sh",
  staff: "https://staff.continua.sh",
} as const;
export function attendanceCollege(path: string) {
  return /^\/staff\/attendance\/([a-z0-9][a-z0-9-]{0,62})\/?$/.exec(path)?.[1];
}
export function attendancePath(code: string) {
  return "/staff/attendance/" + code;
}
export function hostPortal(origin: string): Portal | undefined {
  if (origin === portals.student) return "student";
  if (origin === portals.staff) return "staff";
}
// All destinations are fixed. Never accept redirect URLs supplied by a caller.
export function destination(
  kind: Portal,
  page: string,
  origin: string,
  live: boolean,
  path: string,
  hash: string,
) {
  if (!live) return page === kind || page === "local" ? null : "/" + kind;
  if (hostPortal(origin) === kind) return null;
  const code = attendanceCollege(path);
  if (kind === "staff" && code) return portals.staff + attendancePath(code);
  if (kind === "student" && page === "student") {
    const route = path.replace(/^\/student\/?/, "/");
    if (
      /^\/(home|profile|record|points|documents|interests|onboarding\/(personal-information|colleges|personal|schools|pathways|documents|review))$/.test(
        route,
      )
    )
      return (
        portals.student +
        route +
        (/^#(colleges|schools|pathways)$/.test(hash) ? hash : "")
      );
  }
  return portals[kind] + "/";
}
