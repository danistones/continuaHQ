import { j as n, r as c, B as h } from "./BrandMark.js";
import { s as x, g as d, f as u, b as m } from "./sessionModel.js";
import { a as j, B as v, I as o } from "./ui.js";
const S = (e) => location.origin + "/check-in#" + e,
  T = (e) => location.origin + "/info-session#" + e,
  p = (e) =>
    new Date(e).toLocaleDateString("en-US", {
      timeZone: m,
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
  r = (e) =>
    new Date(e).toLocaleTimeString("en-US", {
      timeZone: m,
      hour: "numeric",
      minute: "2-digit",
    });
function w(e) {
  const [t, s] = c.useState(Date.now);
  return (
    c.useEffect(() => {
      let a;
      const i = () => {
        clearTimeout(a);
        const l = Date.now();
        (s(l), (a = setTimeout(i, 6e4 - (l % 6e4))));
      };
      return (
        i(),
        document.addEventListener("visibilitychange", i),
        () => {
          (clearTimeout(a),
            document.removeEventListener("visibilitychange", i));
        }
      );
    }, [e]),
    t
  );
}
function y() {
  const [e, t] = c.useState(() => location.hash.slice(1));
  return (
    c.useEffect(() => {
      const s = () => t(location.hash.slice(1));
      return (
        window.addEventListener("hashchange", s),
        () => window.removeEventListener("hashchange", s)
      );
    }, []),
    e
  );
}
function k({ children: e, tools: t, poster: s = !1 }) {
  return n.jsxs("main", {
    className: "is-frame" + (s ? " is-poster" : ""),
    children: [
      n.jsxs("div", {
        className: "is-bar",
        children: [
          n.jsxs("span", { children: [n.jsx(h, { size: 30 }), "Continua"] }),
          t,
        ],
      }),
      n.jsx("div", { className: "is-body", children: e }),
    ],
  });
}
function C({ session: e, now: t, receipt: s }) {
  const a = x(e, t);
  return n.jsxs("header", {
    className: "is-details",
    children: [
      !s &&
        n.jsx(v, {
          tone:
            a === "Open"
              ? "positive"
              : a === "Scheduled"
                ? "accent"
                : "neutral",
          children:
            a === "Open"
              ? "Form open"
              : a === "Scheduled"
                ? "Submissions scheduled"
                : "Form closed",
        }),
      n.jsxs("p", { children: [e.school, " · Information session"] }),
      n.jsx("h2", { children: e.name || e.program }),
      n.jsxs("div", {
        children: [
          n.jsx(o, { name: "CalendarCheckBulk", size: 19 }),
          p(
            s?.attendedOn
              ? Date.parse(s.attendedOn + "T12:00:00Z")
              : e.startsAt,
          ),
        ],
      }),
      !s &&
        n.jsxs("div", {
          children: [
            n.jsx(o, { name: "ClockBulk", size: 19 }),
            r(e.startsAt),
            " – ",
            r(e.endsAt),
            " PT",
          ],
        }),
      n.jsxs("div", {
        children: [
          n.jsx(o, { name: "MapPinBulk", size: 19 }),
          s ? (s.mode ?? e.mode) : e.mode + " · " + e.place,
        ],
      }),
      !s &&
        a !== "Closed" &&
        n.jsxs("div", {
          children: [
            n.jsx(o, { name: "ClockBulk", size: 19 }),
            a === "Scheduled"
              ? d(e) >= u(e.endsAt)
                ? "The presenter can open submissions until 11:59 PM PT"
                : "Submissions open at " +
                  r(d(e)) +
                  " PT or earlier with presenter approval"
              : "Submit by " + r(u(e.endsAt) - 1) + " PT",
          ],
        }),
      !s &&
        e.excluded &&
        n.jsx("small", {
          children:
            "The current program requires in-person attendance. This online attendance will still be saved.",
        }),
    ],
  });
}
function B({ failed: e = !1 }) {
  return n.jsx(k, {
    children: n.jsxs("div", {
      className: "is-unavailable",
      children: [
        n.jsx("h1", {
          children: e ? "Can’t load this session" : "Session unavailable",
        }),
        n.jsx("p", {
          children: e
            ? "Check your connection and try again."
            : "Ask the presenter for the current QR code.",
        }),
        n.jsx(j, {
          variant: "secondary",
          onClick: () => location.reload(),
          children: "Try again",
        }),
      ],
    }),
  });
}
export {
  k as F,
  C as O,
  B as U,
  y as a,
  S as b,
  r as c,
  T as d,
  p as s,
  w as u,
};
