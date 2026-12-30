import { c as E } from "./transfer.js";
import { a as s } from "./errors.js";
import { r as M, o as z, v as L, a as j, h as P } from "./intake.js";
const C = (e = "") =>
  e
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’‘.\p{Pd}]/gu, "")
    .trim()
    .replace(/\s+/g, " ");
function T(e) {
  const t = (a, o) => JSON.stringify([C(a), C(o)]),
    r = new Set([
      t(e.firstName, e.lastName),
      t(e.preferredFirstName, e.lastName),
    ]),
    i = [];
  return (
    e.otherNames?.forEach(({ firstName: a, lastName: o }, c) => {
      const p = t(a, o);
      (r.has(p) && i.push(c), r.add(p));
    }),
    i
  );
}
const F = s.object({
  program: s.string(),
  key: s.string(),
  release: s.string(),
  source: s.optional(
    s.object({
      collegeId: s.string(),
      fileKey: s.optional(s.string()),
      uploadedAt: s.number(),
      index: s.number(),
    }),
  ),
});
function ee(e, t) {
  return e.flatMap((r) => {
    const i = t.find((c) => c.id === r.id);
    if (!i) return [];
    const a = i.criteria.find((c) => c.sourceKey === "points-science")?.policy,
      o =
        a?.kind === "gpa" && a.scope === "science"
          ? a.included.split(/[,;\n]/).map((c) => c.trim().toUpperCase())
          : [];
    return i.requirements.flatMap((c, p) => {
      if (
        c.kind !== "course" ||
        c.due !== "application" ||
        c.conditional ||
        !(
          c.sourceKey?.startsWith("science-") ||
          c.courses?.split(",").some((n) => o.includes(n.trim().toUpperCase()))
        )
      )
        return [];
      const u = c.sourceKey || "course-" + p;
      return [
        {
          program: r.id,
          key: u,
          title: c.title,
          codes: c.courses,
          college: r.college,
          programName: r.name,
          target: "science:" + r.id + ":" + u,
          release: JSON.stringify([i.cohort ?? "", i.revision, i.digest ?? ""]),
        },
      ];
    });
  });
}
function K(e, t) {
  if (!t || !Number.isSafeInteger(t.index) || t.index < 0) return;
  const r = e.find(
    (a) =>
      a.target.kind === "school" &&
      a.collegeId === t.collegeId &&
      a.target.fileKey === t.fileKey &&
      a.file?.uploadedAt === t.uploadedAt,
  );
  if (
    !r?.file ||
    r.file.checkedKind !== "school" ||
    r.file.nameMatch === "different" ||
    r.file.reading?.record?.kind === "schedule"
  )
    return;
  const i = r.file.reading?.record?.courses[t.index];
  if (i)
    return {
      row: r,
      course: i,
      school: E(i.campus) || r.target.school || i.campus,
    };
}
function te(e = [], t, r) {
  const i = new Set();
  return t.flatMap((a) => {
    const o = e.find(
      (n) =>
        n.program === a.program && n.key === a.key && n.release === a.release,
    );
    if (!o) return [];
    const { source: c, ...p } = o,
      u = JSON.stringify([
        a.program,
        c?.collegeId,
        c?.fileKey,
        c?.uploadedAt,
        c?.index,
      ]);
    return !c || !K(r, c) || i.has(u) ? [p] : (i.add(u), [o]);
  });
}
function re(e, t, r) {
  const i = e.questions
    .flatMap((n) => n.options)
    .find((n) => n.credit === "hours" && t?.choices.includes(n.id));
  if (!i) return;
  const o = r
      .filter(
        (n) =>
          n.target.kind === "supplemental" &&
          n.file?.checkedKind === "supplemental" &&
          n.file.nameMatch !== "different" &&
          (!n.requirement || n.requirement.program === e.id) &&
          (n.target.label === i.proof || n.requirement?.key === i.id),
      )
      .map((n) => [
        ...new Set(
          n.file?.reading?.clues.flatMap((l) =>
            l.kind === "hours" && l.hours !== void 0 ? [l.hours] : [],
          ) ?? [],
        ),
      ]),
    c = o.flat(),
    p = t?.hours,
    u = p
      ? !o.length || o.some((n) => !n.length)
        ? "Upload a site letter showing your completed hours."
        : o.some((n) => n.length !== 1)
          ? "A letter lists different totals. Upload a letter with one completed service total."
          : Math.abs(c.reduce((n, l) => n + l, 0) - p) > 1e-6
            ? c.length > 1
              ? "The site totals don’t match your hours. Check each letter and the total you entered."
              : "The letter and your hours don’t match. Check the total or replace the letter."
            : void 0
      : "Enter your completed volunteer hours.";
  return { option: i, stated: p, totals: c, message: u };
}
const m = (...e) => e.map((t) => t + ":adn"),
  w = "long-beach-city-college",
  v = "Cal State East Bay",
  y = "Cal State Dominguez Hills",
  U = "https://www.lbcc.edu/pod/adn-application-info",
  N = "https://www.csudh.edu/son/programs/cep/",
  A =
    "https://www.csusm.edu/el/programs/health-medical/adn-bsn-collaborative-program",
  $ = [
    {
      id: "elac-bsn",
      route: "ADN to BSN",
      programs: m("east-los-angeles-college"),
      timing:
        "Ask the nursing department which university partners are available for your term.",
      source:
        "https://www.elac.edu/sites/elac.edu/files/2026-08/Spring%202027%20Application%20Information%20Session.pdf#page=13",
    },
    {
      id: "nu-cep",
      university: "National University",
      route: "Concurrent",
      programs: m("cerritos-college"),
      timing:
        "Check concurrent enrollment requirements after admission to the nursing program.",
      source:
        "https://www.cerritos.edu/academics/divisions/health-occupations/registered-nurse/adn-bsn-partnerships.htm",
    },
    {
      id: "csulb-cep",
      university: "Cal State Long Beach",
      route: "Concurrent",
      programs: m(w),
      timing:
        "Start BSN classes in your first ADN semester. Check the additional university prerequisites.",
      source: U,
    },
    {
      id: "csudh-cep",
      university: y,
      route: "Concurrent",
      programs: m(w),
      timing:
        "Start BSN classes in your first ADN semester. Apply separately to the university.",
      source: N + "lbcc-cep",
    },
    {
      id: "csulb-lvn",
      university: "Cal State Long Beach",
      route: "Concurrent",
      programs: [w + ":lvn-rn"],
      timing:
        "Complete Cal-GETC and the prerequisites before requesting the LVN to BSN pathway.",
      source: "https://www.lbcc.edu/pod/lvn-rn-application-info",
    },
    {
      id: "csudh-summer",
      university: y,
      route: "Summer & winter",
      programs: m("la-southwest-college", "rio-hondo-college"),
      timing:
        "Start BSN courses in summer after your first or second ADN term.",
      source: N,
    },
    {
      id: "csudh-harbor",
      university: y,
      route: "Summer & winter",
      programs: m("la-harbor-college"),
      timing: "Starts in summer 2027, following the first or second ADN term.",
      source: N,
    },
    {
      id: "csudh-canyons",
      university: y,
      route: "Concurrent",
      programs: m("college-of-the-canyons"),
      timing: "Apply for the first summer after you start the ADN.",
      source: N + "college-of-the-canyons-cep",
    },
    {
      id: "sjsu-cep",
      university: "San José State",
      route: "Concurrent",
      programs: m("evergreen-valley-college"),
      timing:
        "The college selects participants for a five-semester joint program.",
      source: "https://www.sjsu.edu/nursing/programs/cep-and-rural-cep.php",
    },
    {
      id: "csueb-cep",
      university: v,
      route: "Concurrent",
      programs: m("chabot-college", "los-medanos-college"),
      timing:
        "Ask your nursing department about starting BSN courses during your ADN.",
      source:
        "https://www.csueastbay.edu/nursing/csueb-bsn-handbook-2025-2026_update-12.16.25.pdf#page=4",
    },
    {
      id: "csueb-rn",
      university: v,
      route: "RN to BSN",
      programs: m(
        "chabot-college",
        "college-of-san-mateo",
        "contra-costa-college",
        "de-anza-college",
        "los-medanos-college",
        "merritt-college",
        "ohlone-college",
      ),
      timing:
        "Plan for the RN to BSN program as you finish your ADN. Check application and licensing dates.",
      source:
        "https://www.csueastbay.edu/nursing/bsn-programs/prospective-students/rn-bsn-program.html",
    },
    {
      id: "csuf-cep",
      university: "Cal State Fullerton",
      route: "Concurrent",
      programs: m(
        "cypress-college",
        "riverside-city-college",
        "santa-ana-college",
      ),
      timing:
        "Take university courses during your ADN. Check the handbook for your college.",
      source: "https://nursing.fullerton.edu/programs/rnbsn/",
    },
    {
      id: "csusb-cep",
      university: "Cal State San Bernardino",
      route: "Concurrent",
      programs: m(
        "riverside-city-college",
        "san-bernardino-valley-college",
        "chaffey-college",
        "golden-west-college",
      ),
      timing:
        "Combine ADN and university coursework. Check with your college for upcoming intakes.",
      source: "https://www.csusb.edu/our-defining-moment/article/570652",
    },
    {
      id: "csusm-palomar",
      university: "Cal State San Marcos",
      route: "Collaborative",
      programs: m("palomar-college"),
      timing:
        "Begin BSN coursework during your ADN and continue online after graduation.",
      source: A + "/index.html",
    },
    {
      id: "csusm-saddleback",
      university: "Cal State San Marcos",
      route: "Collaborative",
      programs: m("saddleback-college"),
      timing:
        "Plan a joint pathway into the online BSN. Check program dates and eligibility.",
      source: A + "-saddleback/index.html",
    },
  ];
function x(e) {
  return $.filter((t) => t.programs.includes(e));
}
function R(e, t) {
  const r = t?.find((i) => i.program === e)?.option;
  return r ? x(e).find((i) => i.id === r) : void 0;
}
function W(e, t = []) {
  return t.filter(
    (r) => e.includes(r.program) && x(r.program).some((i) => i.id === r.option),
  );
}
function se(e, t) {
  const r = R(e, t);
  if (r)
    return [r.university, r.route.endsWith("BSN") ? r.route : r.route + " BSN"]
      .filter(Boolean)
      .join(" · ");
}
const oe = [
  "personal-information",
  "colleges",
  "pathways",
  "documents",
  "review",
];
function ne(e) {
  return e === "schools"
    ? "colleges"
    : !e || e === "personal"
      ? "personal-information"
      : e;
}
s.union(
  s.literal("personal-information"),
  s.literal("colleges"),
  s.literal("personal"),
  s.literal("schools"),
  s.literal("pathways"),
  s.literal("documents"),
  s.literal("review"),
);
const k = s.object({
    street: s.string(),
    unit: s.optional(s.string()),
    boxName: s.optional(s.string()),
    boxStreet: s.optional(s.string()),
    city: s.string(),
    state: s.string(),
    zip: s.string(),
  }),
  V = {
    contactConsent: s.boolean(),
    documentConsent: s.optional(s.boolean()),
    firstName: s.string(),
    lastName: s.string(),
    preferredFirstName: s.string(),
    otherNames: s.optional(
      s.array(s.object({ firstName: s.string(), lastName: s.string() })),
    ),
    phone: s.string(),
    dateOfBirth: s.string(),
    mailing: k,
    physical: s.union(s.null(), k),
  };
s.object({
  ...V,
  schools: s.array(s.string()),
  pathways: s.array(s.string()),
  cohorts: s.optional(
    s.array(s.object({ program: s.string(), name: s.string() })),
  ),
  bsnInterests: s.optional(
    s.array(s.object({ program: s.string(), option: s.string() })),
  ),
  responses: s.optional(s.array(M)),
  documentSteps: s.optional(s.array(s.string())),
  sciencePicks: s.optional(s.array(F)),
});
const ie = () => ({ street: "", city: "", state: "", zip: "" }),
  Z = [
    {
      id: "adn",
      name: "Generic ADN",
      description: "Associate Degree in Nursing",
    },
    {
      id: "lvn-rn",
      name: "LVN to RN",
      description: "Licensed Vocational Nurse to Registered Nurse",
    },
  ],
  ae = 5 * 1024 * 1024,
  d = (e) => e.normalize("NFC").trim().replace(/\s+/gu, " ");
function ce(e) {
  const t = d(e);
  return t !== t.toLowerCase() && t !== t.toUpperCase()
    ? t
    : t
        .toLowerCase()
        .replace(/(^|[\s'’\p{Pd}])\p{L}/gu, (r) => r.toUpperCase());
}
function le(e) {
  if (!/^[\d ().-]+$/.test(e)) return B(e);
  const t = e.replace(/\D/g, "");
  if (t.length > 10 || t.startsWith("1")) return B(e);
  if (t.length <= 3) return t;
  const r = "(" + t.slice(0, 3) + ") " + t.slice(3, 6);
  return t.length > 6 ? r + "-" + t.slice(6) : r;
}
const H = (e) => d(e).replace(/^(\d{5})[ -]?(\d{4})$/, "$1-$2");
function g(e) {
  const t = /^\s*(?:p\.?\s*o\.?|post\s+office)\s*box(?=\s|#|\d|$)\s*#?\s*/i;
  return t.test(e) ? e.replace(t, "") : null;
}
function ue(e) {
  const t = e.physical === null ? e.mailing : e.physical;
  return !t?.street.trim() ||
    g(t.street) !== null ||
    !t.city.trim() ||
    !t.state.trim() ||
    !/^\d{5}(-\d{4})?$/.test(t.zip)
    ? ""
    : t.zip.slice(0, 5);
}
const J = new Set(
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP FM MH PW".split(
    " ",
  ),
);
function D(e) {
  const t = d(e);
  if (!/^\+?[\d .()-]+$/.test(t)) return t;
  const r = t.replace(/\D/g, "");
  return t.startsWith("+")
    ? "+" + r
    : r.length === 10
      ? "+1" + r
      : r.length === 11 && r[0] === "1"
        ? "+" + r
        : t;
}
const G = (e) => /^\+(?:1\d{10}|[2-9]\d{7,14})$/.test(e);
function B(e) {
  return D(e).replace(/^\+1(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
}
function b(e) {
  return d((e.firstName ?? "") + " " + (e.lastName ?? ""));
}
function Y(e) {
  const t = [b(e)];
  e.preferredFirstName?.trim() &&
    e.lastName?.trim() &&
    t.push(b({ firstName: e.preferredFirstName, lastName: e.lastName }));
  for (const r of e.otherNames ?? [])
    r.firstName.trim() && r.lastName.trim() && t.push(b(r));
  return [...new Set(t)];
}
function de(e, t) {
  const r = S(e),
    i = g(r.street),
    a = i === null ? "" : r.boxName || b(t),
    o = i !== null && r.boxStreet ? r.boxStreet + " UNIT " + i : r.street;
  return [
    a,
    [o, r.unit].filter(Boolean).join(", "),
    [r.city, [r.state, r.zip].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);
}
function S(e) {
  const t = d(e.unit ?? ""),
    r = g(e.street),
    i = r === null ? "" : d(e.boxName ?? ""),
    a = r === null ? "" : d(e.boxStreet ?? "");
  return {
    ...(i ? { boxName: i } : {}),
    ...(a ? { boxStreet: a } : {}),
    street: d(r === null ? e.street : "PO Box " + r),
    ...(t ? { unit: t } : {}),
    city: d(e.city),
    state: d(e.state).toUpperCase(),
    zip: H(e.zip),
  };
}
function I(e) {
  return {
    ...e,
    firstName: d(e.firstName),
    lastName: d(e.lastName),
    preferredFirstName: d(e.preferredFirstName),
    ...(e.otherNames !== void 0
      ? {
          otherNames: e.otherNames
            .map((t) => ({
              firstName: d(t.firstName),
              lastName: d(t.lastName),
            }))
            .filter((t) => t.firstName || t.lastName),
        }
      : {}),
    phone: D(e.phone),
    dateOfBirth: e.dateOfBirth.trim(),
    mailing: S(e.mailing),
    physical: e.physical ? S(e.physical) : null,
  };
}
function pe(e, t, r, i = t, a) {
  const o = I(e),
    c = (u, n) =>
      u.length <= n.length &&
      new Set(u).size === u.length &&
      u.every((l) => n.some((f) => f.id === l));
  if (
    !c(o.schools, P) ||
    (o.responses === void 0
      ? !c(o.pathways, Z)
      : !c(o.pathways, z(o.schools)) || !L(j(o, a), o.responses))
  )
    return "Check your school and pathway choices.";
  if (
    o.cohorts &&
    (!c(
      o.cohorts.map((u) => u.program),
      o.pathways.map((u) => ({ id: u })),
    ) ||
      o.cohorts.some(
        (u) => !u.name.trim() || u.name.length > 80 || !u.program.includes(":"),
      ))
  )
    return "Choose one cohort for each selected pathway.";
  if (
    o.bsnInterests &&
    (!c(
      o.bsnInterests.map((u) => u.program),
      o.pathways.map((u) => ({ id: u })),
    ) ||
      W(o.pathways, o.bsnInterests).length !== o.bsnInterests.length)
  )
    return "Choose an available BSN option for each selected pathway.";
  const p = X(e, r, i, t);
  return Object.values(p)[0] ?? null;
}
function X(e, t, r = !0, i = !0) {
  const a = {},
    o = I(e),
    c = (n, l, f = 160) => {
      l.length > f && (a[n] = "Use " + f + " characters or fewer.");
    };
  for (const n of ["firstName", "lastName", "preferredFirstName"]) c(n, o[n]);
  (i && !o.firstName && (a.firstName = "Enter your legal first name."),
    i && !o.lastName && (a.lastName = "Enter your legal last name."));
  const p = new Set(T(e));
  (e.otherNames?.forEach((n, l) => {
    const f = d(n.firstName),
      h = d(n.lastName);
    (c("other-first-" + l, f),
      c("other-last-" + l, h),
      !(!i || (!f && !h)) &&
        (!f || !h
          ? (a[(f ? "other-last-" : "other-first-") + l] =
              "Enter both parts of this name or remove the row.")
          : p.has(l) &&
            (a["other-first-" + l] =
              "List each name once. This name is already included.")));
  }),
    c("phone", o.phone, 32),
    i &&
      !G(o.phone) &&
      (a.phone = o.phone
        ? "Use 10 digits or include an international country code."
        : "Enter your phone number."),
    c("dateOfBirth", o.dateOfBirth, 10));
  const u = new Date(o.dateOfBirth + "T00:00:00Z");
  i &&
    (!Number.isFinite(u.valueOf()) ||
      u.toISOString().slice(0, 10) !== o.dateOfBirth ||
      o.dateOfBirth >= t) &&
    (a.dateOfBirth = o.dateOfBirth
      ? "Enter a valid date of birth before today."
      : "Enter your date of birth.");
  for (const n of ["mailing", "physical"]) {
    const l = o[n];
    if (!l) continue;
    for (const [h, O] of Object.entries(l))
      c(n + "-" + h, O, h === "boxName" ? 321 : 160);
    if (!i) continue;
    const f = g(l.street);
    (l.street ||
      (a[n + "-street"] =
        n === "mailing"
          ? "Enter your street address or PO Box."
          : "Enter your street address."),
      f !== null &&
        (/^(?=.*[0-9])[a-z0-9-]+$/i.test(f) ||
          (a[n + "-street"] =
            "Enter the PO Box number for your " + n + " address."),
        l.boxName &&
          !Y(o).includes(l.boxName) &&
          (a[n + "-boxName"] = "Choose a name listed on your profile."),
        l.boxStreet &&
          g(l.boxStreet) !== null &&
          (a[n + "-boxStreet"] =
            "Enter the post office street address without the box number.")),
      l.city || (a[n + "-city"] = "Enter the city."),
      J.has(l.state) ||
        (a[n + "-state"] = l.state
          ? "Use a two-letter state or territory code."
          : "Enter the state."),
      /^\d{5}(-\d{4})?$/.test(l.zip) ||
        (a[n + "-zip"] = l.zip
          ? "Enter a five-digit ZIP code or ZIP+4."
          : "Enter the ZIP code."));
  }
  return (
    i &&
      r &&
      (o.contactConsent ||
        (a.contactConsent = "Confirm contact permission to continue."),
      o.documentConsent ||
        (a.documentConsent =
          "Confirm document processing permission to continue.")),
    a
  );
}
export {
  d as a,
  ie as b,
  W as c,
  x as d,
  R as e,
  B as f,
  de as g,
  H as h,
  se as i,
  ee as j,
  te as k,
  ue as l,
  ae as m,
  b as n,
  oe as o,
  g as p,
  ne as q,
  Y as r,
  K as s,
  X as t,
  pe as u,
  re as v,
  le as w,
  ce as x,
};
