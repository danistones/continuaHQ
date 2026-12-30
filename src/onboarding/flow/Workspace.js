import { j as e, r as p } from "./BrandMark.js";
function gs(s) {
  return /* @__PURE__ */ new Date(s + "T12:00:00Z").toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    },
  );
}
function Vs({ receipts: s = [], showProgram: a = false }) {
  const [t] = s;
  return t
    ? e.jsxs("span", {
        className: "ct-id",
        "data-private": "",
        children: [
          e.jsx("span", { children: "Session code" }),
          " ",
          e.jsx("strong", { children: t.code }),
          e.jsxs("span", {
            children: [
              e.jsx("time", { dateTime: t.date, children: gs(t.date) }),
              a && t.program ? " \xB7 " + t.program : "",
            ],
          }),
        ],
      })
    : null;
}
function _s({ value: s }) {
  return s
    ? e.jsxs("span", {
        "data-private": "",
        className: "ct-id",
        children: [
          e.jsx("span", { children: "Continua ID" }),
          " ",
          e.jsx("strong", { children: s }),
        ],
      })
    : null;
}
const Gs = p.createContext(null);
const de = {
  program_administrator: "Program administrator",
  program_director: "Program director",
  program_co_director: "Program co-director",
  program_coordinator: "Program coordinator",
  counselor: "Counselor",
};
const ge = (s) =>
  new Date(s).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export { Gs as A, _s as C, Vs as R, ge as b, de as r };
