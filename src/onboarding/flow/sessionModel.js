import { v as l } from "./programPolicy.js";
import { a as t } from "./errors.js";
(t.id("programs"),
  t.id("infoSessions"),
  t.number(),
  t.id("programs"),
  t.string(),
  t.string(),
  t.string(),
  t.string());
const c = 100;
function f(e) {
  return e.trim() === "Nursing" ? "Associate’s of Nursing" : e.trim();
}
function S(e, n) {
  return e?.trim().replace(/\s+/g, " ") || f(n);
}
t.object({
  name: t.optional(t.string()),
  date: t.string(),
  start: t.string(),
  end: t.string(),
  mode: t.union(t.literal("In person"), t.literal("Online")),
  place: t.string(),
  link: t.string(),
});
const g = "America/Los_Angeles",
  d = new Intl.DateTimeFormat("sv-SE", {
    timeZone: g,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
function u(e) {
  return Object.fromEntries(d.formatToParts(e).map((n) => [n.type, n.value]));
}
function o(e, n) {
  if (!l(e) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(n)) return null;
  const i = Date.parse(e + "T" + n + ":00Z"),
    r = [7, 8]
      .map((s) => i + s * 36e5)
      .filter((s) => {
        const a = u(s);
        return (
          [a.year, a.month, a.day].join("-") === e &&
          a.hour + ":" + a.minute === n
        );
      });
  return r.length === 1 ? r[0] : null;
}
function v(e) {
  if (e.name && e.name.trim().length > c)
    return "Use a session name of 100 characters or fewer.";
  const n = o(e.date, e.start),
    i = o(e.date, e.end);
  if (n === null || i === null)
    return "Choose a valid date and Pacific times outside a clock change.";
  if (i <= n) return "Choose an end time later on the same day.";
  if (e.place.length > 180 || !e.place.trim())
    return e.mode === "Online"
      ? "Enter the meeting platform."
      : "Enter the building and room.";
  if (e.mode === "Online") {
    let r;
    try {
      r = new URL(e.link);
    } catch {}
    if (
      !r ||
      r.protocol !== "https:" ||
      r.username ||
      r.password ||
      e.link.length > 2048
    )
      return "Enter an HTTPS meeting link without embedded credentials.";
  } else if (e.link) return "Remove the meeting link for an in-person session.";
  return { startsAt: n, endsAt: i };
}
function p(e) {
  const n = e.startsAt + 54e5;
  return Math.min(e.openedAt ?? n, n);
}
function A(e, n) {
  return y(e, n) === "Scheduled" && m(n) === m(e.endsAt);
}
function h(e) {
  return e.toUpperCase().replace(/[\s\p{Pd}\u2212\u200B\uFEFF]/gu, "");
}
function C(e) {
  return (
    h(e)
      .match(/.{1,4}/g)
      ?.join("-") ?? ""
  );
}
function m(e) {
  const { year: n, month: i, day: r } = u(e),
    s = new Date(Date.UTC(Number(n), Number(i) - 1, Number(r) + 1));
  return o(s.toISOString().slice(0, 10), "00:00") ?? e;
}
function y(e, n) {
  return e.closed || n >= m(e.endsAt)
    ? "Closed"
    : n < p(e)
      ? "Scheduled"
      : "Open";
}
export {
  S as a,
  g as b,
  h as c,
  C as d,
  A as e,
  m as f,
  p as g,
  c as h,
  v as i,
  f as m,
  y as s,
};
