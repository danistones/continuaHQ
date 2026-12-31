import { attendanceCollege } from "./portalRoutes.ts";
const step =
  "(personal-information|personal|colleges|schools|pathways|documents|review)";
const studentRoute = new RegExp(
  "^/(home|profile|record|points|interests|documents|onboarding/" + step + ")$",
);
export function isPage(pathname: string, studentHost = false, dev = false) {
  const path = pathname.replace(/\/$/, "");
  if (
    !path ||
    !!attendanceCollege(path) ||
    /^\/(admin|info-session|check-in|staff|student|sign-up|sign-in|principles|demo|index\.html)$/.test(
      path,
    )
  )
    return true;
  if (dev && path === "/local") return true;
  if (studentHost && studentRoute.test(path)) return true;
  return (
    path.startsWith("/student/") &&
    studentRoute.test(path.slice("/student".length))
  );
}

// Only the public hash router handles these legacy bookmarks. Signed-in
// staff use a separate host and their own navigation.
export function isRetiredQueue(hash: string) {
  return /^#\/?staff\/queue(?:[/?#]|$)/i.test(hash);
}
