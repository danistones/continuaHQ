const e = "lbcc/adn";
function o(n) {
  return new URLSearchParams(n).get("compare") === e ? "?compare=" + e : "";
}
function i(n) {
  return "/student/home?compare=" + e;
}
function s(n, t, a) {
  const r = location.hostname === "student.continua.sh" ? "" : "/student";
  return n === "colleges" || n === "pathways"
    ? r + "/onboarding/" + n
    : n === "home"
      ? r + "/documents"
      : n === "personal-information" || n === "personal"
        ? r + "/onboarding/personal-information"
        : r + "/onboarding/documents";
}
function u(n) {
  const t = new URLSearchParams(n).get("view");
  return t === "points" || t === "record"
    ? "/student/" + t
    : t === "documents"
      ? "/student?view=documents"
      : "/student" + o(n);
}
export { o as a, i as c, e as p, s as r, u as s };
