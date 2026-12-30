import { o as ce, t as ye, s as Be, f as _e } from "./model.js";
import {
  t as et,
  c as Le,
  g as Ce,
  l as Me,
  s as Ve,
  b as tt,
  d as Pe,
  n as Se,
} from "./transfer.js";
import { n as He, ay as Fe } from "./grading.js";
import { k as nt, m as st, n as it, g as ot, e as at } from "./intake.js";
import { m as rt, f as Ge, r as ct } from "./programPolicy.js";
import { i as qe } from "./transferOrigins.js";
function lt(t = "") {
  const n = t.trim().replace(/\s+/g, " "),
    r = Le(n.toUpperCase());
  return r === n.toUpperCase() ? n : r;
}
function dt(t = "") {
  const n = t.trim().replace(/\s+/g, " "),
    r = /^(winter|spring|summer|fall) (\d{4})$/i.exec(n);
  return r
    ? r[1][0].toUpperCase() + r[1].slice(1).toLowerCase() + " " + r[2]
    : n;
}
function ut(t) {
  const n = lt(t.campus).toLowerCase(),
    r = (t.code ?? "")
      .toUpperCase()
      .replace(/\s+/g, "")
      .replace(/^([A-Z]+)-?0*(\d+)([A-Z]*)$/, "$1$2$3");
  if (!(
    !n ||
    /^(unknown( college)?|schedule|n\/?a|unspecified|not reported)$/.test(n) ||
    !r ||
    /^(UNKNOWN|N\/?A|NONE|UNSPECIFIED|[-—]+)$/.test(r)
  ))
    return JSON.stringify([n, r]);
}
function Ne(t) {
  const n = ut(t),
    r = et(dt(t.term));
  return n && r !== null ? n + ":" + r : void 0;
}
function Ue(t) {
  const n = t?.trim().toUpperCase();
  return n && !["IP", "IN PROGRESS", "I", "RD"].includes(n) ? n : void 0;
}
function pt(t) {
  const n = new Map(),
    r = new Set();
  for (const s of t) {
    if (s.kind === "schedule") continue;
    if (s.kind === "teas") {
      const g = n.get(s.kind);
      if (g) {
        const u = [...(g.exams ?? [])],
          v = u.length;
        for (const i of s.exams ?? []) {
          const y = u.find((C) => C.date === i.date);
          if (y && y.score !== i.score) return null;
          y || u.push(i);
        }
        if (v === u.length && v === (s.exams ?? []).length) return null;
        n.set(s.kind, { ...g, exams: u });
      } else {
        const u = s.exams ?? [];
        if (
          u.some((v, i) =>
            u.slice(0, i).some((y) => y.date === v.date && y.score !== v.score),
          )
        )
          return null;
        n.set(s.kind, s);
      }
      continue;
    }
    const a = n.get(s.kind);
    if (a) {
      if (
        !s.courses.length ||
        !a.courses.length ||
        a.unitSystem !== s.unitSystem ||
        a.total?.points !== s.total?.points ||
        a.total?.units !== s.total?.units ||
        (a.noAwardPage && s.awards?.length) ||
        (s.noAwardPage && a.awards?.length)
      )
        return null;
      const g = [...a.courses, ...s.courses];
      if (g.some((u) => !Ne(u))) return null;
      n.set(s.kind, {
        ...a,
        courses: g,
        awards: [...(a.awards ?? []), ...(s.awards ?? [])],
        transfers: [...(a.transfers ?? []), ...(s.transfers ?? [])],
        campuses: [
          ...new Set([
            ...(a.campuses ?? []),
            ...(s.campuses ?? []),
            ...g.map((u) => u.campus),
          ]),
        ],
        repeatPage: a.repeatPage ?? s.repeatPage,
      });
      continue;
    }
    n.set(s.kind, s);
  }
  const d = [];
  for (const s of n.values()) {
    if (s.kind === "teas") {
      d.push(s);
      continue;
    }
    const a = [],
      g = new Map();
    for (const u of s.courses) {
      const v = Ne(u);
      if (!v) {
        a.push(u);
        continue;
      }
      const i = g.get(v);
      if (i === void 0) {
        if (r.has(v)) return null;
        (r.add(v), g.set(v, a.length), a.push(u));
        continue;
      }
      const y = a[i],
        C = Ue(y.grade),
        m = Ue(u.grade);
      if (
        y.units !== u.units ||
        (C && m && C !== m) ||
        (y.inPersonLab != null &&
          u.inPersonLab != null &&
          y.inPersonLab !== u.inPersonLab) ||
        (y.rankingCategory &&
          u.rankingCategory &&
          y.rankingCategory !== u.rankingCategory)
      )
        return null;
      !C && m && (a[i] = u);
    }
    d.push({ ...s, courses: a });
  }
  const o = t.filter((s) => s.kind === "schedule");
  if (o.length) {
    const s = o
      .flatMap((a) => a.courses)
      .filter((a) => {
        const g = Ne(a);
        return g ? (r.has(g) ? !1 : (r.add(g), !0)) : !0;
      });
    d.push({ ...o[0], courses: s });
  }
  return d;
}
function mt(t) {
  if (t.catalogYear) return t.catalogYear;
  const n = /^(Winter|Spring|Fall) (20\d\d)$/.exec(t.term);
  if (!n) return;
  const r = Number(n[2]) - (n[1] === "Fall" ? 0 : 1);
  return r + "-" + (r + 1);
}
const We = (t) => t.toUpperCase().trim().replace(/\s+/g, " ");
function $e(t, n, r, d) {
  return t.filter(
    (o) =>
      n &&
      o.revision === n &&
      o.requirement === r &&
      o.institution === d.campus &&
      o.fromCodes.some((s) => We(s) === We(d.code)),
  );
}
function gt(t, n, r) {
  const d = t.filter(
    (s) =>
      s.catalogYear === mt(n) &&
      (!s.validThrough ||
        (r &&
          /^\d{4}-\d{2}-\d{2}$/.test(s.validThrough) &&
          Number.isFinite(Date.parse(s.validThrough)) &&
          new Date(s.validThrough).toISOString().startsWith(s.validThrough) &&
          s.validThrough >= r)),
  );
  if (!d.length) return { state: t.length ? "outsideCatalog" : "unknown" };
  const o = [...new Set(d.flatMap((s) => s.evidence))];
  return d.some(
    (s) =>
      s.fromCodes.length !== 1 ||
      !s.evidence.length ||
      s.evidence.some((a) => !a.trim()) ||
      s.decision === "review",
  ) || new Set(d.map((s) => s.decision)).size !== 1
    ? { state: "conflict", evidence: o }
    : { state: d[0].decision, evidence: o };
}
function ge(t, n, r) {
  const d =
      n.code + " at " + n.campus + " (" + n.term + ", " + n.units + " units)",
    o = t.value.area ?? t.value.options.map((g) => g.code).join(" or "),
    s = t.value.lab === "inPerson" && n.inPersonLab === void 0;
  return [
    r
      ? ""
      : "Does " + d + " satisfy " + t.title + " (" + o + ") for Generic ADN?",
    s
      ? "What documentation do you need to confirm the in-person lab for " +
        (r ? d : "this course") +
        "?"
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
const ft = {
    language: "language",
    literature: "literature",
    accounting: "accounting",
    advancedStatistics: "advanced statistics",
  },
  ht = (t, n) =>
    t.code === n.code &&
    t.campus === n.campus &&
    t.term === n.term &&
    t.units === n.units;
function fe(t, n, r) {
  return t?.matches.find((d) => d.requirement === n && ht(d, r));
}
function bt(t) {
  return t?.rankingExclusions.length
    ? "Your ranking notes exclude " +
        new Intl.ListFormat("en").format(
          t.rankingExclusions.map((n) => ft[n]),
        ) +
        ". These exclusions do not change the cumulative minimum. "
    : "";
}
function Mt(t, n = "") {
  const r = [],
    d = [];
  for (const u of t.matches)
    if (u.question)
      if (u.labOnly && u.attempt) {
        const v = u.attempt,
          i = {
            LACC: "Los Angeles City College",
            ELAC: "East Los Angeles College",
          };
        d.push(
          v.code + " at " + (i[v.campus] ?? v.campus) + " (" + v.term + ")",
        );
      } else r.push(u.question);
  d.length &&
    r.push(
      "What documentation, if any, should I provide to verify in-person lab attendance for " +
        new Intl.ListFormat("en").format(d) +
        "?",
    );
  for (const u of t.results) u.question && r.push(u.question);
  const o = [...new Set(r)],
    s = t.cohort ? t.cohort + " " : "",
    a =
      "Subject: " +
      s +
      t.pathName +
      " — " +
      (d.length &&
      o.length === 2 &&
      t.results.some((u) => u.question && u.row.key === "points-overall")
        ? "lab documentation and GPA calculation"
        : "application requirements"),
    g = [
      "Dear " + t.shortName + " Nursing Admissions Team,",
      "I’m preparing my application for the " +
        s +
        t.pathName +
        " program at " +
        t.college +
        ". Could you please clarify the following?",
      ...o.map((u, v) => v + 1 + ". " + u),
      "Thank you for your time and guidance.",
      "Best regards,",
    ].join(`

`);
  return {
    count: o.length,
    subject: a,
    body: g,
    text: o.length
      ? a +
        `

` +
        g +
        `
` +
        (n.trim().replace(/\s+/g, " ") || "[Your name]")
      : "",
  };
}
const _ = (t) => ({ state: "Review", note: t }),
  Te = (t) =>
    /^\d{4}-\d\d-\d\d$/.test(t) &&
    Number.isFinite(Date.parse(t)) &&
    new Date(t).toISOString().slice(0, 10) === t;
function Ye(t, n, r, d = Fe()) {
  const o = t.value;
  if (t.issue) return _("The college needs to clarify this rule.");
  if (!n)
    return {
      state: "Missing",
      note:
        "Check for an unlisted transfer course before planning " +
        t.title.toLowerCase() +
        ".",
    };
  if (n.origin === "transfer") return _(o.transfer);
  const s = o.options.find((g) => g.code === n.code);
  if (o.rule === "area") {
    if (!o.area || n.confirmedArea !== o.area)
      return _(
        "Verify the general education area for the year you took this course.",
      );
  } else if (
    !s ||
    !["listed", "approvedAlternative"].includes(s.relation) ||
    (o.rule === "all" && o.options.length > 1)
  )
    return _(o.transfer);
  if (s?.minUnits !== void 0 || o.restrictions.length > 0)
    return _("Confirm the unit and course restrictions.");
  const a = He(n.grade);
  if (!o.grade || !Object.hasOwn(d, o.grade) || !Object.hasOwn(d, a))
    return _("Confirm the final grade.");
  if (d[a] < d[o.grade])
    return _(
      "Below the minimum grade of " +
        o.grade +
        ". Discuss repeat rules with a counselor.",
    );
  if (
    o.lab === "unknown" ||
    (o.lab === "inPerson" && !n.inPersonLab) ||
    (o.lab === "any" && n.inPersonLab === void 0)
  )
    return _("Verify that the lab format meets this requirement.");
  if (
    !n.completed &&
    (o.rule === "area" || o.years !== void 0) &&
    n.completionYear &&
    r &&
    Te(r) &&
    n.completionYear < Number(r.slice(0, 4)) &&
    (o.years === void 0 || n.completionYear > Number(r.slice(0, 4)) - o.years)
  )
    return {
      state: "Looks aligned",
      note: "Course and grade match. The completed term is within the window.",
    };
  if (!r || !Te(r) || !Te(n.completed) || n.completed > r)
    return _("Check the completion date against the application window.");
  if (o.years !== void 0) {
    const g = new Date(r);
    if (
      (g.setUTCFullYear(g.getUTCFullYear() - o.years),
      new Date(n.completed) <= g)
    )
      return _(
        "At or beyond the recency boundary. Confirm the exact cutoff with the program.",
      );
  }
  return {
    state: "Looks aligned",
    note:
      o.rule === "area"
        ? "The college course number maps to this general education requirement."
        : o.lab === "inPerson"
          ? "In-person lab and timing match the listed rules."
          : "Course and grade match the listing.",
  };
}
function Ke(t) {
  return t.campuses ?? [...new Set(t.courses.map((n) => n.campus))];
}
const vt = {
    lbcc: "LBCC transcript",
    ucla: "UCLA transcript",
    district: "LACCD transcript",
    schedule: "In-progress courses",
    teas: "ATI TEAS report",
  },
  ae = (t, n) =>
    (t.startsWith("college:") ? t.slice(8) + " transcript" : vt[t]) +
    " · p. " +
    n,
  ze = (t) => ae(t.source, t.page);
function Ze(t, n, r, d, o, s, a) {
  const g = Ce(a),
    u = (g.courseMappings ?? []).filter((f) => f.requirement === t.key),
    v = (f) =>
      u.some(
        (h) =>
          !!h.estimateCampus &&
          Le(h.estimateCampus) === Le(f.campus) &&
          Se(h.code) === Se(f.code),
      ),
    i = t.value,
    y = new Map(
      n.flatMap((f) =>
        a && f.campus !== g.shortName
          ? [[f, tt(a, f.campus, a.school ?? Me, f.code, f.term, t.key)]]
          : [],
      ),
    ),
    C = n.filter(
      (f) =>
        ["shared", "note", "sequence", "term"].includes(y.get(f)?.kind ?? "") ||
        !!fe(s, t.key, f) ||
        $e(d, r, t.key, f).length > 0 ||
        i.options.some((h) => h.code === f.code) ||
        u.some((h) => h.code === f.code) ||
        v(f),
    ),
    m = C.find((f) => f.grade) ?? C[0],
    S = y.get(m),
    F = { row: t, attempt: m };
  if (!m) {
    const f = n.find((h) => y.get(h)?.kind === "excluded");
    if (f)
      return {
        row: t,
        attempt: f,
        status: "unmet",
        reason: "Combined A&P",
        detail: y.get(f).message,
        mapping: [Pe()],
      };
  }
  if (S?.kind === "excluded" && C.length === 1)
    return {
      ...F,
      status: "unmet",
      reason: "Combined A&P",
      detail: S.message,
      mapping: [Pe()],
    };
  if (!m)
    return {
      ...F,
      status: "missing",
      reason: "No course found",
      detail:
        "The available records do not show this requirement. Check for an omitted transcript or a differently numbered course before enrolling.",
    };
  if (C.length > 1)
    return {
      ...F,
      status: "review",
      reason: "Multiple attempts",
      detail:
        "Check which attempt counts before assigning credit or calculating the science GPA.",
    };
  if (t.issue)
    return { ...F, status: "review", reason: "Policy review", detail: t.issue };
  if (!m.grade)
    return {
      ...F,
      status: "planned",
      reason: "Final grade needed",
      detail:
        "Supply the final transcript before applying. A schedule does not establish completion." +
        (m.campus === g.shortName
          ? ""
          : i.lab === "inPerson"
            ? " The college also needs to review the outside course and lab."
            : " The college also needs to review the outside course."),
    };
  const I = Fe(a?.guidance?.scoring?.gradeScale);
  if (
    !Object.hasOwn(I, m.grade) ||
    (i.grade && !Object.hasOwn(I, i.grade)) ||
    m.units <= 0
  )
    return {
      ...F,
      status: "review",
      reason: "Check credit",
      detail:
        "Confirm the grade notation, credit and any repeat policy before counting this course.",
    };
  const j = m.campus !== g.shortName,
    T = gt($e(d, r, t.key, m), m, o);
  if (i.grade && I[m.grade] < I[i.grade])
    return {
      ...F,
      status: "unmet",
      reason: "Grade below " + i.grade,
      lowGradeMatch:
        !j ||
        T.state === "equivalent" ||
        (T.state === "unknown" &&
          (S?.kind === "shared" || S?.kind === "note" || !!fe(s, t.key, m))),
      detail: "Confirm repeat and replacement options with the program.",
    };
  if (i.lab === "inPerson" && m.inPersonLab === !1)
    return {
      ...F,
      status: "unmet",
      reason: "Lab format",
      detail: "The recorded lab does not meet the in-person lab rule.",
    };
  if (j && T.state === "notEquivalent")
    return {
      ...F,
      status: "unmet",
      reason: "Not equivalent",
      detail:
        "The documented decision excludes this course for this requirement and catalog year.",
      mapping: T.evidence,
    };
  const D = Number(m.term.slice(-4)),
    x = Number(o?.slice(0, 4)),
    P = o ? new Date(o) : void 0;
  P && i.years !== void 0 && P.setUTCFullYear(P.getUTCFullYear() - i.years);
  const N =
      !!o &&
      (m.completed
        ? Number.isFinite(Date.parse(m.completed)) &&
          new Date(m.completed).toISOString().startsWith(m.completed) &&
          m.completed <= o &&
          (i.years === void 0 || (!!P && new Date(m.completed) > P))
        : D > 0 && D < x && (i.years === void 0 || D > x - i.years)),
    O =
      !!m.grade &&
      Object.hasOwn(I, i.grade ?? "") &&
      N &&
      !t.issue &&
      !i.restrictions.length &&
      i.options.every((f) => f.minUnits === void 0) &&
      !!i.grade &&
      i.lab !== "unknown" &&
      !(i.rule === "all" && i.options.length > 1);
  if (j && T.state !== "equivalent") {
    const f = T.state === "conflict" || T.state === "outsideCatalog";
    if (!f && S && (S.kind === "shared" || S.kind === "note")) {
      const E = S.kind === "shared",
        G = i.lab === "inPerson" && m.inPersonLab === void 0,
        ne = E && O && !G;
      return {
        ...F,
        status: ne ? "met" : "review",
        reason: N
          ? G
            ? "Lab evidence"
            : ne
              ? "C-ID match"
              : "Program note"
          : "Check date",
        basis: E ? S.id : "Program note",
        detail:
          (E
            ? "The sending and receiving courses share a C-ID designation."
            : S.message) +
          (G ? " Verify in-person attendance for this section." : "") +
          (N ? "" : " Confirm the completion date.") +
          (i.lab === "inPerson"
            ? " " + g.shortName + " reviews outside science coursework."
            : ""),
        mapping: [E ? S.message : (S.origin ?? Pe())],
        courseMatched: O,
        labOnly: G,
        question: G ? ge(t, m, !0) : void 0,
        usableForEstimate: O,
      };
    }
    if (!f && (S?.kind === "sequence" || S?.kind === "term"))
      return {
        ...F,
        status: "review",
        reason: S.kind === "term" ? "Catalog term" : "Full sequence",
        detail: S.message,
        question: ge(t, m, !1),
      };
    if (!f && fe(s, t.key, m)) {
      const E = i.lab === "inPerson" && m.inPersonLab === void 0;
      return {
        ...F,
        status: "review",
        reason: N ? (E ? "Lab evidence" : "Reported match") : "Check date",
        detail:
          "You confirmed the course match for this application. " +
          g.shortName +
          " has the final say." +
          (E ? " The transcript does not show how the lab was taught." : "") +
          (N
            ? ""
            : " Confirm the completion date against the application window."),
        usableForEstimate: O,
        basis: "Your course match",
        courseMatched: O,
        labOnly: E,
        question: E ? ge(t, m, !0) : void 0,
      };
    }
    const h = !f && (!S || S.kind === "unknown") && v(m) && O;
    return {
      ...F,
      status: "review",
      reason: f
        ? "Check catalog"
        : i.lab === "inPerson" && m.inPersonLab === void 0
          ? "Transfer & lab"
          : "Transfer credit",
      usableForEstimate: h,
      ...(h ? { basis: "Program estimate" } : {}),
      detail:
        (f
          ? "The recorded decisions do not establish a single match for this term."
          : h
            ? "Included in the GPA estimate. The college still needs to confirm transfer credit."
            : "The transcript suggests a match. No program decision is on file for this college, course and term.") +
        (i.lab === "inPerson" && m.inPersonLab === void 0
          ? " Verify the in-person lab with the term’s course description."
          : ""),
      question: ge(t, m, !1),
    };
  }
  if (j && T.state === "equivalent") {
    const f = i.options[0]?.code,
      h = Ye(
        t,
        {
          code: f,
          origin: "home",
          grade: m.grade,
          inPersonLab: m.inPersonLab,
          confirmedArea: i.area,
          completed: m.completed ?? "",
          completionYear: D,
        },
        o,
        I,
      ),
      E = h.state === "Looks aligned",
      G = i.lab === "inPerson" && m.inPersonLab === void 0;
    return {
      ...F,
      status: E ? "met" : "review",
      reason: E ? "Approved transfer" : G ? "Lab evidence" : "Check course",
      detail: "Program equivalency on file. " + h.note,
      mapping: T.evidence,
      question: G ? ge(t, m, !0) : void 0,
      courseMatched: O && G,
      labOnly: G,
      usableForEstimate: E || (G && O),
    };
  }
  const $ = u.find(
      (f) => f.renamed && (f.code === m.code || f.renamed === m.code),
    )?.renamed,
    B = $ && i.options.some((f) => f.code === $) ? i.area : void 0,
    Q = Ye(
      t,
      {
        code: m.code,
        origin: "home",
        completed: m.completed ?? "",
        completionYear: Number(m.term.slice(-4)),
        grade: m.grade,
        inPersonLab: m.inPersonLab,
        confirmedArea: B,
      },
      o,
      I,
    );
  if (Q.state !== "Looks aligned") {
    const f =
      O &&
      i.lab === "inPerson" &&
      m.inPersonLab === void 0 &&
      i.options.some(
        (h) =>
          h.code === m.code &&
          ["listed", "approvedAlternative"].includes(h.relation),
      );
    return {
      ...F,
      status: "review",
      reason: "Check course",
      usableForEstimate: !!a && f,
      courseMatched: f,
      labOnly: f,
      detail: Q.note,
    };
  }
  return {
    ...F,
    status: "met",
    reason: B ?? "Listed course",
    detail:
      B && $ !== m.code
        ? g.shortName +
          " lists " +
          m.code +
          " under the current number " +
          $ +
          ". The posted grade meets the minimum."
        : Q.note,
    crosswalk: B && $ !== m.code ? g.numberingUrl : void 0,
  };
}
function Oe(t) {
  const n = t.reduce((d, o) => d + o.units, 0),
    r = t.reduce((d, o) => d + o.points, 0);
  return n > 0 && Number.isFinite(r) && r >= 0 && r <= n * 4
    ? { units: n, points: r, value: r / n }
    : null;
}
function wt(t) {
  const n = [];
  for (const r of t.filter((d) => d.kind !== "schedule"))
    for (const d of r.courses)
      n.push({ ...d, ...(d.grade && { grade: He(d.grade) }), source: r.kind });
  for (const r of t.filter((d) => d.kind === "schedule"))
    for (const d of r.courses)
      n.filter(
        (s) =>
          (s.campus === d.campus ||
            (s.source === "district" &&
              ["LACCD", "Schedule"].includes(d.campus))) &&
          s.code === d.code &&
          s.term === d.term &&
          s.units === d.units,
      ).length !== 1 && n.push({ ...d, grade: void 0, source: r.kind });
  return n;
}
function R(t) {
  return Number(t.toFixed(2)) === t ? t.toFixed(2) : t.toFixed(4);
}
function kt(t, n, r = [], d = [], o) {
  !o?.guidance && t.code !== "adn" && (o = void 0);
  const s = Ce(o),
    a = o?.guidance?.scoring,
    g =
      s.calculation ??
      (t.code === "adn" && (!o?.school || o.school === Me) ? nt : st),
    u = Fe(a?.gradeScale),
    v = n.docs.filter((e) => !r.includes(e.kind));
  if (new Set(v.map((e) => e.kind)).size !== v.length)
    throw Error("Duplicate sources need reconciliation.");
  const i = n.expected.filter((e) => !v.some((l) => l.kind === e)),
    y = (e) =>
      e === "lbcc" ||
      e === "district" ||
      e === "ucla" ||
      e.startsWith("college:"),
    C = v.filter((e) => y(e.kind)),
    m = C.flatMap((e) =>
      (e.transfers ?? []).map((l) => ({ ...l, source: e.kind })),
    ),
    S = new Set(C.flatMap(Ke).map(qe));
  C.some((e) => e.kind === "district" && Ke(e).length) && S.add("LACCD");
  const F = [
      ...new Set([...(n.attended ?? []), ...m.map((e) => e.campus)]),
    ].filter((e) => !S.has(qe(e))),
    I = F.length > 0 || i.some(y) || C.some((e) => !e.total),
    j = ce(t, "window")[0]?.value,
    T = wt(v),
    D = t.digest && n.notes?.revision === t.digest ? n.notes : void 0,
    x = ce(t, "course").map((e) => Ze(e, T, t.digest, d, j?.closesOn, D, o));
  for (const e of x)
    e.status !== "unmet" &&
      e.attempt &&
      e.attempt.grade &&
      x.some((l) => l !== e && l.attempt === e.attempt) &&
      ((e.status = "review"),
      (e.courseMatched = !1),
      (e.reason = "Shared course"),
      (e.usableForEstimate = !1),
      (e.detail =
        "This attempt appears under multiple requirements. Check whether the program accepts the combination."));
  const P = x
      .filter((e) => e.row.value.due === "application")
      .map((e) => ({
        ...e,
        courseStatus:
          e.courseMatched && e.status === "review" ? "met" : e.status,
      })),
    N = P.filter((e) =>
      a ? a.scienceKeys.includes(e.row.key) : e.row.key.startsWith("science-"),
    ),
    O = (e, l) =>
      e.unitSystem === "quarter" ? l * (a?.quarterRatio ?? 2 / 3) : l,
    $ = Oe(
      C.flatMap((e) =>
        e.total
          ? [{ units: O(e, e.total.units), points: O(e, e.total.points) }]
          : [],
      ),
    ),
    B = (e) => e.status === "met" || e.usableForEstimate,
    Q = (e, l = !1) => {
      const L = e.filter(B).flatMap((M) => (M.attempt ? [M.attempt] : []));
      return new Set(L).size !== L.length
        ? null
        : Oe(
            L.flatMap((M) => {
              const ee = C.find((re) => re.kind === M.source);
              if (!ee || !M.grade || !Object.hasOwn(u, M.grade) || M.units <= 0)
                return [];
              const H = l ? 1 : O(ee, M.units);
              return [{ units: H, points: u[M.grade] * H }];
            }),
          );
    },
    f = N.filter(
      (e) =>
        B(e) &&
        e.attempt?.grade &&
        Object.hasOwn(u, e.attempt.grade) &&
        e.attempt.units > 0,
    ),
    h = Q(N),
    E =
      N.length === (a?.scienceKeys.length ?? 3) &&
      f.length === N.length &&
      N.every((e) => e.status === "met") &&
      !!h,
    G = (e) => {
      switch (e?.gpaScope) {
        case "lifeScience":
          return e.weighting === "equal" ? Q(N, !0) : h;
        case "programRelevant":
        case "explicit": {
          const l = e.gpaCourseKeys;
          if (!l?.length || new Set(l).size !== l.length || I) return null;
          const L = x.filter((M) => l.includes(M.row.key));
          return e.gpaScope === "programRelevant" &&
            L.some(
              (M) =>
                M.attempt?.rankingCategory &&
                D?.rankingExclusions.includes(M.attempt.rankingCategory),
            )
            ? null
            : L.length === l.length && L.every((M) => M.status === "met")
              ? Q(L, e.weighting === "equal")
              : null;
        }
        case "allCollege":
          return I ? null : $;
        default:
          return null;
      }
    },
    ne = ce(t, "condition"),
    le = ne.find((e) => e.key === "gpa-cumulative")?.value,
    W = G(le),
    de = le?.gpaScope === "allCollege",
    se = (e) => ne.find((l) => l.key === e)?.value.minimum,
    J = se("teas"),
    ie = v
      .filter((e) => e.kind === "teas")
      .flatMap((e) => e.exams ?? [])
      .filter(
        (e) =>
          e.score >= 0 &&
          e.score <= 100 &&
          /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
          Number.isFinite(Date.parse(e.date)) &&
          new Date(e.date).toISOString().startsWith(e.date) &&
          !!j &&
          e.date <= j.closesOn,
      )
      .sort((e, l) => e.date.localeCompare(l.date)),
    V = j && a ? new Date(j.closesOn + "T00:00:00Z") : null;
  if (V && a) {
    const e = V.getUTCDate();
    (V.setUTCMonth(V.getUTCMonth() - a.teasMonths, 1),
      V.setUTCDate(
        Math.min(
          e,
          new Date(
            Date.UTC(V.getUTCFullYear(), V.getUTCMonth() + 1, 0),
          ).getUTCDate(),
        ),
      ));
  }
  const ue = ie.filter((e) => !V || e.date >= V.toISOString().slice(0, 10)),
    Ie = !!ie.length && !ue.length,
    pe = ue.filter((e) => J !== void 0 && e.score >= J),
    me =
      a?.teasAttempt === "first"
        ? pe.includes(ue[0])
          ? ue[0]
          : void 0
        : a?.teasAttempt === "highest"
          ? [...pe].sort((e, l) => l.score - e.score)[0]
          : a?.teasAttempt === "latest"
            ? ue.at(-1) === pe.at(-1)
              ? pe.at(-1)
              : void 0
            : pe[0],
    De = !!(
      me &&
      a?.remediationReview &&
      ie.some((e) => e.date < me.date && J !== void 0 && e.score < J)
    ),
    oe = De || Ie ? void 0 : me,
    he = ce(t, "selection")[0]?.value,
    be = ce(t, "factor"),
    Ee =
      (o?.guidance !== void 0 || t.code === "adn") &&
      !!he?.maxPoints &&
      he.method !== "lottery" &&
      he.maxPoints === be.reduce((e, l) => e + l.value.max, 0),
    ve = new Map(T.map((e) => [e, Ve(e, s, o)])),
    we = (e) =>
      e.source === "schedule"
        ? void 0
        : (fe(D, "points-courses", e)?.supplement ?? ve.get(e)?.title),
    Re = T.filter(
      (e) =>
        we(e) &&
        be.some(
          (l) =>
            l.key === "points-courses" &&
            l.value.bands.some((L) => L.label === we(e)),
        ),
    );
  function Qe(e) {
    if (!o) return null;
    const l = P.flatMap((w) =>
        w.attempt && (B(w) || w.lowGradeMatch) ? [w.attempt] : [],
      ),
      L = Re.filter((w) => !!w.grade).map(we);
    if (new Set(L).size !== L.length) return null;
    const M = [...new Set([...l, ...Re])].filter(
        (w) =>
          w.source !== "schedule" &&
          !!w.grade &&
          w.units > 0 &&
          !(
            w.rankingCategory &&
            (s.ranking.exclude.some((te) => te === w.rankingCategory) ||
              D?.rankingExclusions.includes(w.rankingCategory))
          ),
      ),
      ee = new Set(),
      H = [];
    for (const w of M) {
      const te = w.campus + "|" + w.code;
      if (ee.has(te) || !w.grade || !Object.hasOwn(u, w.grade)) return null;
      ee.add(te);
      const c = C.find((A) => A.kind === w.source);
      if (!c) return null;
      const k = e ? 1 : O(c, w.units);
      H.push({
        units: k,
        points: k * u[w.grade],
        attempt: w,
        ref:
          w.code +
          " · " +
          w.campus +
          " · " +
          w.grade +
          " · " +
          R(k) +
          " units · p. " +
          w.page,
      });
    }
    if (
      P.some((w) =>
        ["Multiple attempts", "Shared course", "Check credit"].includes(
          w.reason,
        ),
      )
    )
      return null;
    const re = Oe(H);
    return re && { ...re, items: H };
  }
  const je = be.map((e) => {
      const l = e.value,
        L = [];
      let M;
      function ee(c) {
        M =
          R(c.points) +
          " grade points ÷ " +
          R(c.units) +
          (l.weighting === "equal" ? " courses = " : " units = ") +
          R(c.value) +
          " GPA";
      }
      function H(c, k, A = !0) {
        const q = x.find((p) => p.attempt === c && p.status === "review"),
          U = A && q?.usableForEstimate && q,
          Y = C.find((p) => p.kind === c.source),
          Z = l.weighting === "equal" ? 1 : Y ? O(Y, c.units) : c.units,
          K = c.grade && Object.hasOwn(u, c.grade) ? u[c.grade] : void 0;
        L.push({
          ...(q ? { reviewKey: q.row.key } : {}),
          fileIndex: c.fileIndex,
          page: c.page,
          search: c.code,
          label: c.code + " · " + c.campus,
          ...(K !== void 0 && A && !k
            ? {
                calculation:
                  c.code +
                  " · " +
                  c.grade +
                  " (" +
                  R(K) +
                  ") × " +
                  Number(R(Z)) +
                  (l.weighting === "equal"
                    ? " course = "
                    : " semester units = ") +
                  Number(R(Z * K)) +
                  " grade points",
              }
            : {}),
          detail: [
            c.term,
            c.grade ? "Grade " + c.grade : "Awaiting grade",
            k ??
              (K !== void 0 && A
                ? R(Z) +
                  (l.weighting === "equal" ? " course × " : " units × ") +
                  K +
                  " = " +
                  R(Z * K) +
                  " grade points"
                : "Excluded"),
            ...(U
              ? [
                  U.reason === "Transfer & lab"
                    ? "Transfer and lab pending"
                    : U.reason === "Transfer credit"
                      ? "Transfer pending"
                      : U.labOnly
                        ? "Lab pending"
                        : "College review pending",
                ]
              : []),
          ].join(" · "),
          usage: A ? "basis" : "excluded",
        });
      }
      function re() {
        if (l.gpaScope === "allCollege")
          for (const c of C)
            c.total &&
              L.push({
                fileIndex: c.fileIndex,
                page: c.total.page,
                label: "Posted college total",
                detail:
                  R(O(c, c.total.points)) +
                  " points / " +
                  R(O(c, c.total.units)) +
                  " units",
                usage: "basis",
              });
        else
          for (const c of l.gpaScope === "lifeScience"
            ? N
            : x.filter((k) => l.gpaCourseKeys?.includes(k.row.key)))
            if (c.attempt) {
              const k =
                B(c) &&
                !!c.attempt.grade &&
                Object.hasOwn(u, c.attempt.grade) &&
                c.attempt.units > 0;
              H(c.attempt, k ? void 0 : c.reason, !!k);
            } else
              L.push({
                label: c.row.title,
                detail: "No matching course",
                usage: "review",
              });
      }
      const w = (c, k, A, q = []) => ({
          row: e,
          points: c,
          summary: k,
          why: A,
          references: q,
          ...(M ? { formula: M } : {}),
          ...(L.length ? { trace: L } : {}),
        }),
        te = (c, k, A, q) => {
          const U = l.gpaScope ? ct(c, l.precision) : c,
            Y = Be(l, String(c));
          return (
            U !== c &&
              (A +=
                " The published GPA rule uses " +
                U.toFixed(2) +
                " to select the point range."),
            {
              ...w(Y.points, k, [Y.note, A].filter(Boolean).join(" "), q),
              numericValue: U,
              ...(Y.band ? { band: Y.band } : {}),
            }
          );
        };
      if (!Ee)
        return w(
          null,
          "Rubric under review",
          "The current criteria do not reconcile to a published total.",
        );
      switch (e.key) {
        case "points-overall": {
          const c = C.flatMap((A) =>
              A.total ? [ae(A.kind, A.total.page)] : [],
            ),
            k = G(l);
          if (!k) {
            const A = l.gpaScope === "programRelevant",
              q =
                A && !l.gpaCourseKeys?.length
                  ? Qe(l.weighting === "equal")
                  : null;
            if (q) {
              const { value: U, units: Y, points: Z, items: K } = q;
              ee(q);
              for (const p of K) H(p.attempt);
              for (const p of T)
                p.source !== "schedule" &&
                  !K.some((z) => z.attempt === p) &&
                  H(
                    p,
                    p.grade ? "Outside matched coursework" : "No final grade",
                    !1,
                  );
              return {
                ...te(
                  U,
                  R(U) + " GPA · " + K.length + " courses",
                  R(Z) +
                    " grade points ÷ " +
                    R(Y) +
                    (l.weighting === "equal" ? " courses. " : " units. ") +
                    s.ranking.basis +
                    ". " +
                    (s.ranking.exclude.length
                      ? "Excluded categories include " +
                        s.ranking.exclude
                          .map((p) =>
                            p.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase(),
                          )
                          .join(", ") +
                        ". "
                      : "") +
                    (I ? "An original transcript is missing. " : "") +
                    s.shortName +
                    " has not published the full course list. This estimate does not change your cumulative GPA.",
                  K.map((p) => p.ref),
                ),
                provisional: !0,
                question:
                  "Which prerequisites, supplemental classes and electives count toward the relevant coursework GPA? How does " +
                  s.shortName +
                  " handle repeats and quarter units?",
              };
            }
            return {
              ...w(
                null,
                A
                  ? "Course list pending"
                  : I
                    ? "Transcript needed"
                    : "Scope needs review",
                A
                  ? bt(D) +
                      (D?.rankingExclusions.length
                        ? "The eligible course list, repeat policy and quarter-unit rules still need confirmation."
                        : s.shortName +
                          " scores relevant coursework separately from the all-college minimum. Its worksheet does not list the exact courses. Electives need a confirmed policy before they can affect ranking.") +
                      (I ? " Reconcile the missing records first." : "")
                  : "Confirm the program’s course list and all required transcripts before estimating these points.",
                c,
              ),
              question: A
                ? D?.rankingExclusions.length
                  ? "Is there a list of electives that count toward the relevant coursework GPA for selection points? How does " +
                    s.shortName +
                    " handle repeated courses and convert quarter units for that calculation?"
                  : "Which courses count toward the Generic ADN relevant-coursework GPA for points? How do you treat electives, repeated courses and quarter units?"
                : void 0,
            };
          }
          return (
            re(),
            ee(k),
            te(
              k.value,
              R(k.value) + " GPA",
              R(k.points) +
                " grade points ÷ " +
                R(k.units) +
                (l.weighting === "equal"
                  ? " courses under the ranking rule."
                  : " semester-equivalent units under the ranking rule."),
              c,
            )
          );
        }
        case "points-science": {
          const c = f.map(
            (q) =>
              q.attempt.code +
              " · " +
              q.attempt.grade +
              " · " +
              q.attempt.units +
              " units · " +
              ze(q.attempt),
          );
          re();
          const k = G(l);
          if (l.gpaScope === "lifeScience" && !E && a?.partialScience === !1)
            return w(
              null,
              "Final science grades needed",
              "All science courses must qualify before this program awards points.",
              c,
            );
          if (!k)
            return w(
              null,
              "No usable grades",
              "Waiting for a graded science course that matches a listed requirement.",
              c,
            );
          ee(k);
          const A = l.gpaScope === "lifeScience" && !E;
          return {
            ...te(
              k.value,
              R(k.value) +
                " · " +
                (l.gpaScope === "lifeScience"
                  ? f.length + " of " + N.length + " sciences"
                  : "Selected coursework"),
              R(k.points) +
                " grade points ÷ " +
                R(k.units) +
                " units. " +
                (l.gpaScope !== "lifeScience"
                  ? "Program GPA policy."
                  : A
                    ? "Provisional points include likely matches. Final grades and required transfer and lab checks can change this score."
                    : "All required courses match the program requirements."),
              c,
            ),
            provisional: A,
          };
        }
        case "points-teas": {
          for (const c of v.flatMap((k) =>
            k.kind === "teas" ? (k.exams ?? []) : [],
          ))
            L.push({
              fileIndex: c.fileIndex,
              page: c.page,
              search: String(c.score),
              label: c.score + "% · " + c.date,
              detail:
                c === oe
                  ? "Selected attempt"
                  : c === me
                    ? "Eligibility unresolved"
                    : ue.includes(c)
                      ? pe.includes(c)
                        ? "Not the selected attempt"
                        : "Below minimum"
                      : "Outside application dates",
              usage: c === oe ? "basis" : c === me ? "review" : "excluded",
            });
          return Ie
            ? w(
                null,
                "Result outside date range",
                "Reports predate " +
                  V.toISOString().slice(0, 10) +
                  ". Confirm eligibility with the program.",
              )
            : De
              ? w(
                  null,
                  "Remediation review needed",
                  "An earlier score was below the minimum. The program must confirm remediation approval before this retake can count.",
                )
              : j
                ? oe
                  ? te(
                      oe.score,
                      oe.score + "% · " + oe.date,
                      (a?.teasAttempt === "highest"
                        ? "Highest passing"
                        : a?.teasAttempt === "first"
                          ? "First"
                          : a?.teasAttempt === "latest"
                            ? "Latest passing"
                            : "Earliest passing") +
                        " TEAS 7 result in the supplied reports. Confirm that your attempt history is complete. Practice scores are excluded.",
                      [ae("teas", oe.page)],
                    )
                  : w(
                      null,
                      ie.length ? "Passing result needed" : "Report needed",
                      J === void 0
                        ? "The exam rule needs confirmation."
                        : "A qualifying TEAS 7 attempt is required. Practice tests do not count.",
                    )
                : w(
                    null,
                    "Check application dates",
                    "The program deadline is needed to check exam dates.",
                  );
        }
        case "points-courses": {
          const c = we,
            k = (b) =>
              b.source === "schedule" ? void 0 : fe(D, e.key, b)?.supplement,
            A = T.filter(
              (b) =>
                c(b) && b.grade && rt(b.grade, l.minimumGrade) && b.units > 0,
            ),
            q = [
              ...new Set(
                [...A.map(c), ...(n.externalCourses ?? [])]
                  .map((b) => l.bands.findIndex((X) => X.label === b))
                  .filter((b) => b >= 0),
              ),
            ],
            U = T.filter((b) => !b.grade && c(b))
              .map((b) => l.bands.find((X) => X.label === c(b)))
              .filter((b) => b && !q.includes(l.bands.indexOf(b))),
            Y = new Set();
          for (const b of T) {
            const X = c(b);
            if (!X || !l.bands.some((Xe) => Xe.label === X)) continue;
            const Ae = A.includes(b) && !Y.has(X);
            (H(
              b,
              X +
                (Ae
                  ? ""
                  : Y.has(X)
                    ? " · Already counted"
                    : " · Requires " + Ge(l.minimumGrade) + " or better"),
              Ae,
            ),
              Ae && Y.add(X));
          }
          const Z = T.filter((b) => k(b)),
            K = [
              ...new Set(
                U.map((b) => b.label + " · " + b.points + " pts pending grade"),
              ),
            ].join(", "),
            p = A.some((b) => ve.get(b)?.descriptor)
              ? " Shared C-ID matches are estimates pending program review."
              : "",
            z = q
              .map((b) => l.bands[b].label + " +" + l.bands[b].points)
              .join(", "),
            ke = q.map(
              (b) => l.bands[b].label + " · " + l.bands[b].points + " pts",
            );
          return {
            countedBands: q,
            ...w(
              q.length ? ye(l, q) : null,
              [z, K].filter(Boolean).join(" · ") || "No confirmed courses",
              (l.bands.length &&
              l.bands.every((b) => b.points === l.bands[0].points)
                ? l.bands[0].points + " points per distinct course, up to "
                : "Each course counts once, up to ") +
                l.max +
                " points. " +
                (Z.length || U.length
                  ? "Only a posted grade of " +
                    Ge(l.minimumGrade) +
                    " or better counts toward this estimate."
                  : n.externalCourses?.length
                    ? "Approved certificate matches are included."
                    : "Outside coursework needs confirmation.") +
                p,
              [
                ...ke,
                ...[
                  ...new Set([
                    ...A,
                    ...Z,
                    ...T.filter((b) => !b.grade && c(b)),
                  ]),
                ].map(
                  (b) =>
                    b.code +
                    (ve.get(b)?.descriptor
                      ? " · " + ve.get(b)?.descriptor
                      : "") +
                    " · " +
                    ze(b),
                ),
              ],
            ),
          };
        }
        case "points-degree": {
          const c = C.flatMap((p) =>
              (p.awards ?? []).map((z) => ({ ...z, source: p.kind })),
            ),
            k = c.filter(
              (p) =>
                j &&
                /^\d{4}-\d{2}(-\d{2})?$/.test(p.date) &&
                p.date <= j.closesOn &&
                (l.awardScope === "anyField" ||
                  (l.awardScope === "healthcare" && p.field === "healthcare")),
            ),
            A = (p) => l.bands.findIndex((z) => z.label === it(g, p)),
            q = k.map((p) => A(p.level)).filter((p) => p >= 0);
          for (const p of c) {
            const z = A(p.level) >= 0,
              ke = k.includes(p) && z;
            L.push({
              fileIndex: p.fileIndex,
              page: p.page,
              label: p.title,
              search: p.title,
              section: "awards",
              detail:
                p.date +
                " · " +
                (ke
                  ? "Qualifying award"
                  : z
                    ? l.awardScope === "healthcare" && p.field !== "healthcare"
                      ? "Healthcare field not established"
                      : "Award date needs review"
                    : "Degree level outside the rubric"),
              usage: ke ? "basis" : "excluded",
            });
          }
          for (const p of C)
            p.awards?.length ||
              L.push({
                fileIndex: p.fileIndex,
                page: p.noAwardPage ?? p.checkAwardPage,
                label: p.noAwardPage
                  ? "No award posted"
                  : "No conferred award identified",
                detail: "Program history alone cannot establish a degree.",
                usage: "review",
              });
          const U = c.filter((p) => p.level !== "certificate").length,
            Y = [
              ["degree", U],
              ["certificate", c.length - U],
            ]
              .flatMap(([p, z]) =>
                z ? [z + " " + p + (z === 1 ? "" : "s")] : [],
              )
              .join(" · "),
            Z = [
              ...c.map(
                (p) =>
                  (p.level === "certificate"
                    ? "Certificate posted · "
                    : "Degree conferred · ") +
                  p.title +
                  " · " +
                  p.date +
                  " · " +
                  ae(p.source, p.page),
              ),
              ...C.flatMap((p) =>
                p.noAwardPage
                  ? ["No award posted · " + ae(p.kind, p.noAwardPage)]
                  : p.checkAwardPage
                    ? ["Check award details · " + ae(p.kind, p.checkAwardPage)]
                    : [],
              ),
            ],
            K =
              l.awardScope === "healthcare"
                ? "Only a health care degree or health care certification can score. "
                : "";
          return w(
            q.length
              ? ye(l, q)
              : o &&
                  l.awardScope === "healthcare" &&
                  c.length > 0 &&
                  c.every((p) => p.field === "other") &&
                  !C.some((p) => p.checkAwardPage)
                ? 0
                : null,
            q.length
              ? "Qualifying award · check proof"
              : c.length
                ? Y +
                  " posted · " +
                  (l.awardScope === "healthcare" &&
                  c.every((p) => p.field === "other")
                    ? "Outside health care"
                    : "Eligibility unconfirmed")
                : C.some((p) => p.checkAwardPage)
                  ? "Check award details"
                  : "No qualifying award shown",
            K +
              (c.length
                ? "One qualifying degree or certification earns up to " +
                  l.max +
                  " points. Additional credentials can change this estimate."
                : "We look for a conferred degree on your transcript. A declared major or expected graduation cannot earn points. " +
                  l.proof),
            Z,
          );
        }
      }
      return w(null, "No evidence", l.proof);
    }),
    xe = je.filter((e) => e.points !== null),
    Je = xe.length ? xe.reduce((e, l) => e + l.points, 0) : null;
  return {
    calculation: g,
    college: o?.school ?? Me,
    shortName: s.shortName,
    pathName: o?.pathName ?? t.name ?? "Generic ADN",
    revision: t.digest,
    cohort: t.cohort,
    included: v.length,
    absent: i,
    uncovered: F,
    incomplete: I,
    matches: P,
    overall: W,
    knownOverall: de ? $ : null,
    scienceReady: E,
    transferGaps: m
      .filter((e) => !S.has(qe(e.campus)))
      .map((e) => ({ campus: e.campus, ref: ae(e.source, e.page) })),
    transcriptLines: C.flatMap((e) =>
      e.total
        ? [
            ae(e.kind, e.total.page) +
              " · " +
              e.total.points +
              " grade points / " +
              e.total.units +
              (e.unitSystem === "quarter"
                ? " quarter units"
                : " semester units"),
          ]
        : [],
    ),
    hasQuarter: C.some((e) => e.unitSystem === "quarter"),
    hasRepeat: C.some((e) => e.repeatPage),
    scienceGPA: h,
    showRankingGpa: be.some((e) => e.value.gpaScope === "programRelevant"),
    graded: f.length,
    scienceCount: N.length,
    exam: oe,
    exams: ie,
    minimum: {
      teas: J,
      overall: se("gpa-cumulative"),
      science: se("gpa-life"),
    },
    results: je,
    subtotal: Je,
    possible: Ee ? he?.maxPoints : void 0,
    scored: xe.length,
  };
}
function Ft(t, n, r) {
  const d = ce(t, "window")[0]?.value.closesOn,
    o = ce(t, "course").flatMap((a) => {
      const g =
          r.campus === Ce(n).shortName
            ? (a.value.options.find((i) => Se(i.code) === Se(r.code))?.code ??
              r.code)
            : r.code,
        u = Ze(
          a,
          [{ ...r, code: g, source: `college:${r.campus}` }],
          t.digest,
          [],
          d,
          void 0,
          n,
        );
      if (!u.attempt) return [];
      const v =
        u.status === "unmet"
          ? u.reason
          : u.status === "review" && !u.courseMatched
            ? "Check fit"
            : "";
      return [
        { kind: "Prerequisite", title: a.title, caution: v, detail: u.detail },
      ];
    }),
    s = Ve(r, Ce(n), n);
  return (
    s &&
      o.push({
        kind: "Supplemental",
        title: s.title,
        caution: "",
        detail:
          s.descriptor ??
          "Potential supplemental credit. Final grade and program approval required.",
      }),
    o
  );
}
function yt({ row: t, countedBands: n }, r, d) {
  const o = t.value,
    s = d.groups
      .flatMap((i) => i.options)
      .filter((i) => i.factor === t.key && r.has(i.id)),
    a = d.awards.filter((i) => i.level !== "certificate").map((i) => i.band),
    g = o.bands.filter((i) => a.includes(i.label)),
    u = new Set(g.map((i) => i.points)).size === 1,
    v = o.bands.flatMap((i, y) =>
      s.some((C) => {
        switch (C.projection) {
          case "band":
            return C.band === i.label;
          case "degree":
            return u && a.includes(i.label);
          case "single":
            return o.bands.length === 1;
          default:
            return !1;
        }
      })
        ? [y]
        : [],
    );
  return {
    points: v.length ? ye(o, [...(n ?? []), ...v]) : 0,
    labels: s.map((i) => i.label),
  };
}
function It(t, n) {
  if (!t.possible) return null;
  const r = new Set(n),
    d = t.results.map((a) => {
      const g = a.points ?? 0,
        u = yt(a, r, t.calculation),
        v = Math.max(g, u.points);
      return {
        key: a.row.key,
        labels: u.labels,
        title: _e(a.row),
        documented: g,
        projected: v,
        summary: a.summary,
        scored: a.points !== null,
      };
    }),
    o = t.subtotal ?? 0,
    s = d.reduce((a, g) => a + g.projected, 0);
  return {
    rows: d,
    documented: o,
    projected: s,
    maximum: t.possible,
    coverage: s ? Math.round((100 * o) / s) : null,
    needsHours: t.calculation.groups
      .flatMap((a) => a.options)
      .some(
        (a) =>
          a.credit === "hours" &&
          r.has(a.id) &&
          !d.find((g) => g.key === a.factor)?.scored,
      ),
  };
}
function Ct(t) {
  const n = [];
  for (const [r, { reading: d }] of t.entries()) {
    const o = d.record;
    if (!o) continue;
    const s = {
      ...o,
      fileIndex: r,
      courses: o.courses.map((a) => ({ ...a, fileIndex: r })),
      exams: o.exams?.map((a) => ({ ...a, fileIndex: r })),
      awards: o.awards?.map((a) => ({ ...a, fileIndex: r })),
    };
    s.kind === "college"
      ? d.issuer && n.push({ ...s, kind: `college:${d.issuer}` })
      : n.push({ ...s, kind: s.kind });
  }
  return pt(n);
}
const St = {
  financial: "FAFSA",
  veteran: "honorable",
  language: "fluent",
  certificate: "certified",
  disability: "DSPS",
  foster: "foster",
  repeat: "application receipt",
  dependent: "Cal Vet",
};
function xt(t) {
  return t
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\.(?=\D|$)/g, " ")
    .replace(/[^\p{L}\p{N}.]+/gu, " ")
    .trim();
}
function Dt(t) {
  const n = xt(t);
  if (!n) return;
  const r = n.replaceAll(".", "\\.").replaceAll(" ", "\\s*");
  return new RegExp(
    "(?:^| )" + r + (/^\d+$/.test(n) ? "(?:\\.0+)?" : "") + "(?: |$)",
  );
}
const At = {
  first:
    "A financial aid form alone does not establish first-generation status",
  income: "The program must check income eligibility",
  language:
    "Check healthcare fluency, accepted language, letterhead and contact details",
  repeat: "Check the prior application date and program",
  dependent: "Check the relationship and benefit eligibility",
};
function Et(t, n, r, d, o, s = ot) {
  const a = n.filter((i) => i.uploadedAt || i.confirmedAt),
    g = Ct(a);
  if (!g) return null;
  const u = kt(
    t,
    {
      docs: g,
      expected: t.entries.some(
        (i) =>
          i.key === "teas" &&
          i.value.kind === "condition" &&
          i.value.applicability === "required",
      )
        ? ["teas"]
        : [],
      notes: o,
      externalCourses: a.flatMap((i) => i.externalCourses ?? []),
    },
    [],
    [],
    d,
  );
  for (const i of u.results) {
    const { row: y, points: C } = i,
      m = y.value,
      S = i.trace ?? [],
      F = u.calculation.groups
        .flatMap((x) => x.options)
        .filter((x) => x.factor === y.key),
      I = new Set(),
      j = [],
      T = [];
    for (const [x, P] of a.entries()) {
      const N = P.reading.record;
      if (N) {
        (([
          "points-overall",
          "points-science",
          "points-degree",
          "points-courses",
        ].includes(y.key) &&
          !["teas", "schedule"].includes(N.kind)) ||
          (y.key === "points-teas" && N.kind === "teas")) &&
          !S.some((h) => h.fileIndex === x) &&
          S.push({
            fileIndex: x,
            label:
              P.reading.issuer ||
              P.label ||
              (N.kind === "teas" ? "TEAS report" : "College transcript"),
            detail: {
              "points-science":
                "No grades from this transcript counted toward the science GPA.",
              "points-overall":
                "No grades from this transcript counted toward this GPA.",
              "points-degree":
                "No eligible award was identified on this transcript.",
              "points-courses": "No supplemental course matched this program.",
              "points-teas": "No eligible test attempt was identified.",
            }[y.key],
            usage: "review",
          });
        continue;
      }
      if (P.requirement && P.requirement.program !== s) continue;
      const O = F.filter(
          (h) =>
            (h.proof && P.label === h.proof) ||
            (h.id.startsWith("course-") && P.label === at(h.id, h.label)) ||
            (P.requirement?.program === s && P.requirement.key === h.id),
        ),
        $ = P.requirement?.program === s ? P.requirement.key : void 0,
        B = y.key === "points-teas" && $ === "teas-remediation",
        Q =
          !!$ &&
          u.matches.some(
            (h) =>
              h.row.key === $ &&
              (y.key === "points-overall" ||
                (y.key === "points-science" &&
                  (d?.guidance?.scoring?.scienceKeys.includes($) ??
                    $.startsWith("science-")))),
          ),
        f = $ === y.key || B || Q;
      if (!(!O.length && !f)) {
        O.length ||
          S.push({
            fileIndex: x,
            label: B
              ? "Remediation document"
              : Q
                ? "Course evidence"
                : "Linked file",
            detail: B
              ? "The program must verify approval"
              : "Eligibility needs program review",
            usage: "review",
          });
        for (const h of O) {
          const E = h.clue ?? h.id,
            G = P.reading.clues.filter((W) => W.kind === E),
            ne = P.externalCourses?.includes(h.label),
            le = r.includes(h.id);
          if (h.id.startsWith("course-")) {
            const W = P.reading.certificates?.find(
                (se) => se.course === h.label,
              ),
              de = P.reading.completion;
            S.push({
              fileIndex: x,
              page: W?.page ?? de?.page,
              label: h.label,
              detail: ne
                ? "Accepted course certificate"
                : W
                  ? "Course found. Confirm the provider and program acceptance."
                  : "No eligible course certificate identified",
              usage: ne ? "basis" : "review",
              search: W?.course ?? de?.title,
            });
            continue;
          }
          if (!G.length) {
            S.push({
              fileIndex: x,
              label: h.label,
              detail:
                h.id === "hours"
                  ? "No verified volunteer total. Check the site letter for completed hours."
                  : h.id === "language"
                    ? "The letter needs review for fluency in a healthcare setting."
                    : "Required evidence not identified",
              usage: "review",
            });
            continue;
          }
          for (const W of G) {
            const de = h.credit === "matched" ? h.band : void 0,
              se = m.bands.findIndex((V) => V.label === de),
              J = le && se >= 0;
            J && I.add(se);
            const ie = {
              fileIndex: x,
              page: W.page,
              label:
                W.hours !== void 0 ? W.hours + " volunteer hours" : h.label,
              search: W.hours !== void 0 ? String(W.hours) : St[E],
              detail: le
                ? J
                  ? "Document match · eligibility pending"
                  : (At[h.id] ?? "Eligibility needs review")
                : "Not selected in Documents",
              usage: J ? "basis" : "review",
            };
            (S.push(ie),
              le &&
                h.credit === "hours" &&
                W.kind === "hours" &&
                W.hours !== void 0 &&
                (j.push(ie), T.push(W.hours)));
          }
        }
      }
    }
    if (
      (S.length && (i.trace = S),
      C !== null && !(y.key === "points-degree" && C === 0))
    )
      continue;
    let D = null;
    if (I.size)
      ((i.countedBands = [...I]),
        (D = ye(m, [...I])),
        (i.summary = "Document matched · eligibility pending"),
        (i.why =
          "The uploaded evidence matches " +
          [...I].map((x) => m.bands[x].label).join(", ") +
          ". The program must confirm eligibility."));
    else if (j.length)
      if (
        j.length > 1 &&
        d?.guidance?.scoring?.volunteerAggregate !== "largest"
      ) {
        ((i.summary = "Check service dates"),
          (i.why =
            "Multiple totals were found. The program needs to rule out overlapping service periods before adding hours."));
        for (const x of j) x.detail = "Check for overlapping dates";
      } else {
        const x = Math.max(...T),
          P = Be(m, String(x));
        ((D = P.points),
          (i.band = P.band),
          (i.summary = x + " hours documented"),
          (i.why =
            P.note ||
            "The letter reports " +
              x +
              " hours. The program must confirm site eligibility, dates and letterhead."),
          j.forEach((N, O) => {
            O === T.indexOf(x)
              ? ((N.usage = D === null ? "review" : "basis"),
                (N.detail =
                  D === null
                    ? "Check the scoring band"
                    : "Reported service total"))
              : ((N.usage = "excluded"),
                (N.detail = "Only the largest total is used"));
          }));
      }
    else
      S.length &&
        i.summary === "No evidence" &&
        ((i.summary = "Check supporting files"),
        (i.why = Array.from(new Set(S.map((x) => x.detail))).join(". ") + "."));
    D !== null && ((i.points = D), (i.provisional = !0), delete i.question);
  }
  const v = u.results.filter((i) => i.points !== null);
  return (
    (u.scored = v.length),
    (u.subtotal = v.length ? v.reduce((i, y) => i + y.points, 0) : null),
    u
  );
}
export {
  Et as a,
  Ne as b,
  Ct as c,
  dt as d,
  Ft as e,
  Dt as f,
  vt as g,
  Mt as h,
  ze as i,
  xt as n,
  Ue as p,
  It as r,
  ut as s,
  lt as t,
};
