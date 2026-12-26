const step =
  "(personal-information|personal|colleges|schools|pathways|documents|review)";
const studentRoute = new RegExp(
  "^/(home|profile|record|points|interests|documents|onboarding/" + step + ")$",
);
export function isPage(pathname: string, studentHost = false, dev = false) {
  const path = pathname.replace(/\/$/, "");
  if (
    !path ||
    /^\/(admin|staff|student|sign-up|sign-in|principles|demo|index\.html)$/.test(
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
