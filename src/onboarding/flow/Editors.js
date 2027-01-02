import { GridPending } from "../../auth/SessionPending";
import { j as e, r as d } from "./BrandMark.js";
import { a as b } from "./paginated_query_client.js";
import {
  z as G,
  D as V,
  E as R,
  F as W,
  G as $,
  B as H,
  C as K,
  H as J,
  w as z,
  v as X,
} from "./DocumentReading.js";
import { B as L, a as j, I as Z } from "./ui.js";
import { k as B } from "./SchoolPicker.js";
import { m as ee } from "./setup.js";
import { e as O, d as F, u as P } from "./use_queries.js";
import { C as q } from "./errors.js";
import { D as M, I as w, S as se } from "./grading.js";
function T(s) {
  return s instanceof q
    ? String(s.data)
    : "Couldn’t access this syllabus. Try again.";
}
function te({ file: s }) {
  const r = O(b.syllabi.download),
    n = F(b.syllabi.remove),
    [a, i] = d.useState(!1),
    [c, t] = d.useState(""),
    [l, g] = d.useState(!1);
  async function h(C = !1) {
    (i(!0), t(""));
    try {
      const v = { id: s.id, uploadedAt: s.uploadedAt };
      if (C) {
        await n(v);
        return;
      }
      const y = await r(v),
        m = URL.createObjectURL(new Blob([y], { type: "application/pdf" })),
        x = document.createElement("a");
      ((x.href = m),
        (x.download = (s.code + " - " + s.term + " - Syllabus.pdf").replace(
          /[^a-z0-9 ._-]/gi,
          "",
        )),
        x.click(),
        window.setTimeout(() => URL.revokeObjectURL(m), 3e4));
    } catch (v) {
      t(T(v));
    } finally {
      (i(!1), g(!1));
    }
  }
  return e.jsxs("div", {
    children: [
      e.jsxs("div", {
        className: "sr-code",
        children: [
          e.jsx(j, {
            type: "button",
            variant: "secondary",
            size: "sm",
            disabled: a,
            onClick: () => {
              h();
            },
            children: "Download PDF",
          }),
          e.jsx(j, {
            type: "button",
            variant: l ? "danger" : "ghost",
            size: "sm",
            disabled: a,
            onClick: () => (l ? void h(!0) : g(!0)),
            children: l ? "Confirm removal" : "Remove",
          }),
          l &&
            e.jsx(j, {
              type: "button",
              size: "sm",
              variant: "ghost",
              disabled: a,
              onClick: () => g(!1),
              children: "Cancel",
            }),
        ],
      }),
      c && e.jsx("p", { role: "alert", className: "sr-message", children: c }),
    ],
  });
}
function fe({ files: s, owner: r }) {
  return s.length
    ? e.jsxs("div", {
        className: "sr-change",
        children: [
          e.jsx("b", { children: "Course syllabi" }),
          s.map((n) =>
            e.jsxs(
              "div",
              {
                className: "sr-split sr-entry",
                children: [
                  e.jsxs("div", {
                    children: [
                      e.jsx("b", { children: n.code }),
                      " · ",
                      n.term,
                      e.jsxs("div", {
                        className: "sr-desc",
                        children: [
                          n.school,
                          " · Uploaded",
                          " ",
                          new Date(n.uploadedAt).toLocaleDateString(),
                        ],
                      }),
                    ],
                  }),
                  r
                    ? e.jsx(te, { file: n })
                    : e.jsx(L, { tone: "neutral", children: "On file" }),
                ],
              },
              n.id,
            ),
          ),
        ],
      })
    : null;
}
function Y({ course: s, setBusy: r }) {
  const n = P(b.records.mine, {}),
    a = n?.syllabi.find((m) => m.anchor === G(s)),
    i = O(b.syllabi.upload),
    c = d.useRef(null),
    [t, l] = d.useState(!1),
    [g, h] = d.useState(""),
    [C, v] = d.useState(!1);
  async function y(m) {
    if ((h(""), v(!1), !/\.pdf$/i.test(m.name) || m.size > ee || !m.size)) {
      h("Choose a PDF up to 5 MB.");
      return;
    }
    (l(!0), r(!0));
    try {
      (await i({
        course: s,
        bytes: await m.arrayBuffer(),
        previous: a?.uploadedAt ?? null,
      }),
        v(!0));
    } catch (x) {
      h(T(x));
    } finally {
      (l(!1), r(!1));
    }
  }
  return e.jsxs("div", {
    className: "sr-wide sr-syllabus",
    children: [
      e.jsxs("div", {
        className: "sr-split",
        children: [
          e.jsxs("div", {
            children: [
              e.jsx("b", { children: "Course syllabus" }),
              e.jsx("p", {
                className: "sr-desc",
                role: "status",
                children: t
                  ? "Checking PDF…"
                  : C
                    ? "Saved in Documents"
                    : a
                      ? "On file · " +
                        new Date(a.uploadedAt).toLocaleDateString()
                      : "Optional PDF · Up to 5 MB",
              }),
            ],
          }),
          e.jsx("input", {
            ref: c,
            type: "file",
            hidden: !0,
            "aria-label": "Syllabus PDF",
            accept: ".pdf,application/pdf",
            onChange: (m) => {
              const x = m.target.files?.[0];
              ((m.target.value = ""), x && y(x));
            },
          }),
          e.jsx(j, {
            type: "button",
            size: "sm",
            leading: e.jsx(Z, { name: "FileUpload", size: 16 }),
            disabled: !n || t,
            variant: "secondary",
            onClick: () => c.current?.click(),
            children: a ? "Replace syllabus" : "Upload syllabus",
          }),
        ],
      }),
      e.jsx("p", {
        className: "sr-desc",
        children:
          "Reducto checks the PDF. It saves separately from your edits.",
      }),
      g && e.jsx("p", { role: "alert", className: "sr-message", children: g }),
    ],
  });
}
function U(s) {
  const [r, n] = d.useState(""),
    [a, i] = d.useState(!1);
  async function c(t) {
    if (!a) {
      (i(!0), n(""));
      try {
        (await t(), s?.(!0));
      } catch (l) {
        n(
          l instanceof q
            ? String(l.data)
            : "Unable to save. Check your connection and try again.",
        );
      } finally {
        i(!1);
      }
    }
  }
  return {
    run: c,
    busy: a,
    error:
      r && e.jsx("p", { className: "sr-message", role: "alert", children: r }),
  };
}
function N({ label: s, choices: r, value: n, change: a }) {
  return e.jsxs("div", {
    className: "sr-pick",
    children: [
      e.jsx("span", { children: s }),
      e.jsx(se, {
        ariaLabel: s,
        value: n,
        options: [...new Set([...r, n])].map((i) => ({
          label: i || "Not listed",
          value: i,
        })),
        onValueChange: a,
      }),
    ],
  });
}
function _({
  title: s,
  detail: r,
  children: n,
  save: a,
  submit: i,
  close: c,
  other: t,
  busy: l,
  error: g,
}) {
  return e.jsx(M, {
    className: "sr-dialog",
    open: !0,
    onOpenChange: (h) => {
      !h && !l && c();
    },
    title: s,
    description: r,
    children: e.jsxs("form", {
      onSubmit: (h) => {
        (h.preventDefault(), a());
      },
      children: [
        e.jsx("fieldset", { disabled: l, children: n }),
        g,
        e.jsxs("div", {
          className: "sr-form-end",
          children: [
            t,
            e.jsx(j, {
              disabled: l,
              type: "button",
              variant: "ghost",
              onClick: () => c(),
              children: "Cancel",
            }),
            e.jsx(j, {
              type: "submit",
              disabled: l,
              children: l ? "Saving…" : i,
            }),
          ],
        }),
      ],
    }),
  });
}
function ae({ plan: s, close: r }) {
  const n = F(b.records.saveCourse),
    a = F(b.records.removeCourse),
    { run: i, busy: c, error: t } = U(r),
    [l, g] = d.useState(!1),
    [h, C] = d.useState(""),
    v = P(b.collegeDirectory.search, { text: h }),
    [y, m] = d.useState(s?.school ?? ""),
    [x, I] = d.useState(!1),
    [p, A] = d.useState(
      s?.course ?? {
        collegeId: "",
        code: "",
        title: "",
        term: V(),
        units: 0,
        grade: "",
        unitSystem: "semester",
        lab: "Unknown",
        status: "In progress",
      },
    ),
    [u, S] = p.term.split(" "),
    f = (o) => {
      (A({ ...p, ...o }), g(!1));
    },
    [k, D] = d.useState(s ? String(s.course.units) : ""),
    E = s ? { id: s.id, updatedAt: s.updatedAt } : {};
  return e.jsxs(_, {
    title: s ? "Edit course" : "Add course",
    detail:
      "Student-reported coursework stays separate from transcript grades and points.",
    close: r,
    busy: c || x,
    error: t,
    save: () => i(() => n({ ...E, course: { ...p, units: Number(k) } })),
    submit: s ? "Save changes" : "Save course",
    other:
      s &&
      e.jsx(j, {
        type: "button",
        variant: l ? "danger" : "ghost",
        disabled: c || x,
        onClick: () =>
          l ? i(() => a({ id: s.id, updatedAt: s.updatedAt })) : g(!0),
        children: l ? "Confirm removal" : "Remove",
      }),
    children: [
      e.jsxs("div", {
        className: "sr-wide sr-college",
        children: [
          e.jsx("span", { children: "College" }),
          y
            ? e.jsxs("div", {
                className: "sr-split",
                children: [
                  e.jsx("b", { children: y }),
                  e.jsx(j, {
                    variant: "ghost",
                    type: "button",
                    size: "sm",
                    onClick: () => {
                      (m(""), f({ collegeId: "" }));
                    },
                    children: "Change",
                  }),
                ],
              })
            : e.jsx(B, {
                label: "Search colleges",
                remote: !0,
                items: v,
                chosen: [],
                query: h,
                setQuery: C,
                onSelect: (o) => {
                  (m(o.name), f({ collegeId: o.id }));
                },
              }),
        ],
      }),
      e.jsx(N, {
        label: "Status",
        value: p.status,
        choices: ["In progress", "Planned", "Completed"],
        change: (o) => f({ status: o, grade: "" }),
      }),
      e.jsx(w, {
        label: "Course code",
        placeholder: "e.g. ENGL C1000",
        required: !0,
        maxLength: 40,
        value: p.code,
        onChange: (o) => f({ code: o.target.value }),
      }),
      e.jsx(w, {
        className: "sr-wide",
        label: "Course title",
        required: !0,
        maxLength: 150,
        value: p.title,
        onChange: (o) => f({ title: o.target.value }),
      }),
      e.jsx(N, {
        label: "Term",
        value: u,
        choices: ["Winter", "Spring", "Summer", "Fall"],
        change: (o) => f({ term: o + " " + S }),
      }),
      e.jsx(w, {
        label: "Year",
        type: "number",
        required: !0,
        min: 1900,
        max: 2099,
        value: S,
        onChange: (o) => f({ term: u + " " + o.target.value }),
      }),
      p.status === "In progress" &&
        R(p.term) !== "current" &&
        e.jsx("p", {
          className: "sr-wide sr-caution",
          role: "status",
          children:
            R(p.term) === "future"
              ? "Choose Planned for a future term."
              : "In progress is for classes you’re taking now. Check the term.",
        }),
      e.jsx(w, {
        label: "Units",
        type: "number",
        min: 0.001,
        max: 60,
        step: "any",
        required: !0,
        value: k,
        onChange: (o) => D(o.target.value),
      }),
      e.jsx(N, {
        label: "Unit system",
        choices: ["semester", "quarter"],
        value: p.unitSystem,
        change: (o) => f({ unitSystem: o }),
      }),
      e.jsx(N, {
        label: "Lab format",
        choices: W,
        value: p.lab,
        change: (o) => f({ lab: o }),
      }),
      p.status === "Completed" &&
        e.jsx(N, {
          label: "Final grade",
          choices: ["", ...$.filter((o) => o !== "I" && o !== "IP")],
          value: p.grade,
          change: (o) => f({ grade: o }),
        }),
      s && e.jsx(Y, { course: H(s), setBusy: I }),
    ],
  });
}
function re({ value: s, change: r }) {
  const [n, a] = d.useState(""),
    [i, c] = d.useState(!1),
    t = P(b.collegeDirectory.search, i ? { text: n } : "skip");
  return e.jsxs("div", {
    className: "sr-wide sr-college",
    children: [
      e.jsx("span", { children: z.campus }),
      i
        ? e.jsxs(e.Fragment, {
            children: [
              e.jsx(B, {
                label: "Search colleges",
                remote: !0,
                items: t,
                chosen: [],
                query: n,
                setQuery: a,
                onSelect: (l) => {
                  (r(l.name), c(!1));
                },
              }),
              e.jsx(j, {
                size: "sm",
                type: "button",
                variant: "ghost",
                onClick: () => c(!1),
                children: "Keep current college",
              }),
            ],
          })
        : e.jsxs("div", {
            className: "sr-split",
            children: [
              e.jsx("b", { children: s }),
              e.jsx(j, {
                variant: "ghost",
                type: "button",
                size: "sm",
                onClick: () => c(!0),
                children: "Change",
              }),
            ],
          }),
    ],
  });
}
function ne({ row: s, close: r }) {
  const { doc: n, item: a } = s,
    [i, c] = d.useState(a.values),
    [t, l] = d.useState(a.change?.note ?? ""),
    [g, h] = d.useState(!1),
    [C, v] = d.useState(!1),
    y = K(s),
    m = F(b.records.correct),
    { run: x, busy: I, error: p } = U(r),
    A = (u = !1) =>
      x(() =>
        m({
          target: n.target,
          uploadedAt: n.uploadedAt,
          key: a.key,
          previous: a.change?.at ?? null,
          values: i,
          note: t,
          reset: u,
        }),
      );
  return e.jsxs(_, {
    title: "Correct " + a.label.toLowerCase(),
    detail: X(s),
    close: r,
    busy: I || C,
    error: p,
    save: () => A(),
    submit: "Save correction",
    other:
      a.change &&
      e.jsx(j, {
        variant: "ghost",
        type: "button",
        disabled: I || C,
        onClick: () => (g ? A(!0) : h(!0)),
        children: g ? "Confirm restore" : "Restore original",
      }),
    children: [
      e.jsx("p", {
        className: "sr-wide sr-hint",
        children:
          "Changes appear as student corrections. The uploaded file and admissions estimate stay unchanged.",
      }),
      Object.keys(a.original).map((u) => {
        const S = i[u] ?? "",
          f = J[u],
          k = z[u],
          D = (o) => {
            (c({ ...i, [u]: o }), h(!1));
          },
          E = a.original[u] ?? "";
        return e.jsxs(
          "div",
          {
            className: ["title", "holder", "issuer", "campus"].includes(u)
              ? "sr-wide"
              : "",
            children: [
              u === "campus"
                ? e.jsx(re, { value: S, change: D })
                : f
                  ? e.jsx(N, {
                      label: k,
                      choices: u === "grade" ? ["", ...f] : f,
                      value: S,
                      change: D,
                    })
                  : e.jsx(w, {
                      label: k,
                      maxLength: 200,
                      placeholder:
                        u === "term"
                          ? "Fall 2027"
                          : u === "date"
                            ? "YYYY-MM-DD"
                            : void 0,
                      value: S,
                      onChange: (o) => D(o.target.value),
                    }),
              S !== E &&
                e.jsxs("small", { children: ["Original · ", E || "Blank"] }),
            ],
          },
          u,
        );
      }),
      y && e.jsx(Y, { course: y, setBusy: v }),
      e.jsx(w, {
        className: "sr-wide",
        label: "Correction note (optional)",
        value: t,
        maxLength: 400,
        onChange: (u) => l(u.target.value),
      }),
    ],
  });
}
function Q({ close: s }) {
  const r = P(b.records.sharing, {}),
    n = F(b.records.acknowledgeAccess),
    { run: a, busy: i, error: c } = U();
  return e.jsxs(M, {
    title: "Record access",
    className: "sr-dialog",
    open: !0,
    onOpenChange: (t) => {
      !t && !i && s();
    },
    children: [
      e.jsx("p", {
        className: "sr-hint",
        children:
          "Program staff can read your coursework, corrections, provisional points and supporting evidence. With full access, admissions staff can also view your contact information and mailing address, and open and download original PDFs for that program, including replacements and future uploads. Removing a pathway ends live access.",
      }),
      r
        ? r.length
          ? r.map((t) =>
              e.jsxs(
                "section",
                {
                  className: "sr-grant",
                  children: [
                    e.jsxs("div", {
                      className: "sr-split",
                      children: [
                        e.jsxs("div", {
                          children: [
                            e.jsxs("b", {
                              children: [t.label, t.cohort && " · " + t.cohort],
                            }),
                            " ",
                            t.active !== !1 &&
                              !t.shared &&
                              e.jsx(L, { children: "Private" }),
                          ],
                        }),
                        t.active === !1
                          ? e.jsx(L, { children: "Inactive" })
                          : t.shared
                            ? e.jsx(L, {
                                tone: t.needsNotice ? "neutral" : "positive",
                                children: t.needsNotice
                                  ? "Limited access"
                                  : t.needsContact
                                    ? "Files shared"
                                    : "Full access",
                              })
                            : null,
                      ],
                    }),
                    t.shared &&
                      t.needsContact &&
                      e.jsx("p", {
                        className: "sr-hint",
                        children:
                          "Review contact permission in Personal information to share contact details.",
                      }),
                    t.needsNotice &&
                      e.jsxs(e.Fragment, {
                        children: [
                          e.jsx("p", {
                            className: "sr-hint",
                            children:
                              "Your earlier permissions still apply. Confirm the updated notice once to share your contact information and all supporting PDFs with this program. Access remains on while the pathway is selected.",
                          }),
                          e.jsx(j, {
                            size: "sm",
                            disabled: i,
                            onClick: () =>
                              a(() =>
                                n({ programId: t.programId, recordNotice: 2 }),
                              ),
                            children: "Confirm full access",
                          }),
                        ],
                      }),
                  ],
                },
                t.programId,
              ),
            )
          : e.jsx("p", {
              className: "sr-grant",
              children: "No programs currently have access to your record.",
            })
        : e.jsx(GridPending, { label: "Loading programs" }),
      c,
    ],
  });
}
function oe({ action: s, close: r }) {
  return s.kind === "plan"
    ? e.jsx(ae, { plan: s.plan, close: r })
    : s.kind === "correction"
      ? e.jsx(ne, { row: s.row, close: r })
      : e.jsx(Q, { close: r });
}
const xe = Object.freeze(
  Object.defineProperty(
    { __proto__: null, Editors: oe, Sharing: Q },
    Symbol.toStringTag,
    { value: "Module" },
  ),
);
export { oe as E, fe as S, xe as a };
