import { a } from "./errors.js";
const q = [
    { id: "allan-hancock-college", name: "Allan Hancock College" },
    { id: "american-career-college", name: "American Career College" },
    {
      id: "american-river-college",
      name: "American River College",
      alias: "ARC",
    },
    {
      id: "antelope-valley-college",
      name: "Antelope Valley College",
      alias: "AVC",
    },
    { id: "bakersfield-college", name: "Bakersfield College" },
    { id: "butte-college", name: "Butte College" },
    { id: "cabrillo-college", name: "Cabrillo College" },
    { id: "california-career-college", name: "California Career College" },
    { id: "career-care-institute", name: "Career Care Institute" },
    {
      id: "carrington-college-sacramento",
      name: "Carrington College - Sacramento",
    },
    { id: "carrington-college-visalia", name: "Carrington College - Visalia" },
    { id: "cerritos-college", name: "Cerritos College" },
    { id: "chabot-college", name: "Chabot College" },
    { id: "chaffey-college", name: "Chaffey College" },
    { id: "citrus-college", name: "Citrus College" },
    {
      id: "city-college-of-san-francisco",
      name: "City College of San Francisco",
      alias: "CCSF",
    },
    { id: "college-of-marin", name: "College of Marin" },
    { id: "college-of-san-mateo", name: "College of San Mateo" },
    {
      id: "college-of-the-canyons",
      name: "College of the Canyons",
      alias: "COC",
    },
    { id: "college-of-the-desert", name: "College of the Desert" },
    { id: "college-of-the-redwoods", name: "College of the Redwoods" },
    {
      id: "college-of-the-sequoias",
      name: "College of the Sequoias",
      alias: "COS",
    },
    { id: "college-of-the-siskiyous", name: "College of the Siskiyous" },
    { id: "compton-college", name: "Compton College" },
    { id: "contra-costa-college", name: "Contra Costa College" },
    { id: "copper-mountain-college", name: "Copper Mountain College" },
    { id: "cuesta-college", name: "Cuesta College" },
    { id: "cypress-college", name: "Cypress College" },
    { id: "de-anza-college", name: "De Anza College" },
    {
      id: "east-los-angeles-college",
      name: "East Los Angeles College",
      alias: "ELAC",
    },
    { id: "el-camino-college", name: "El Camino College", alias: "ECC" },
    { id: "evergreen-valley-college", name: "Evergreen Valley College" },
    { id: "fresno-city-college", name: "Fresno City College", alias: "FCC" },
    { id: "gavilan-college", name: "Gavilan College" },
    {
      id: "glendale-community-college",
      name: "Glendale Community College",
      alias: "GCC",
    },
    { id: "golden-west-college", name: "Golden West College", alias: "GWC" },
    { id: "grossmont-college", name: "Grossmont College" },
    {
      id: "gurnick-academy-of-medical-arts-fresno",
      name: "Gurnick Academy of Medical Arts, Fresno",
    },
    { id: "hartnell-college", name: "Hartnell College" },
    {
      id: "high-desert-medical-college-lancaster",
      name: "High Desert Medical College - Lancaster",
    },
    { id: "imperial-valley-college", name: "Imperial Valley College" },
    { id: "lassen-community-college", name: "Lassen Community College" },
    { id: "lemoore-college", name: "Lemoore College" },
    {
      id: "long-beach-city-college",
      name: "Long Beach City College",
      alias: "LBCC",
    },
    { id: "la-city-college", name: "LA City College", alias: "LACC" },
    {
      id: "la-county-college-of-nursing-and-allied-health",
      name: "LA County College of Nursing & Allied Health",
      alias: "LACCONAH",
    },
    { id: "la-harbor-college", name: "LA Harbor College", alias: "LAHC" },
    { id: "la-pierce-college", name: "LA Pierce College", alias: "LAPC" },
    { id: "la-southwest-college", name: "LA Southwest College", alias: "LASC" },
    {
      id: "la-trade-tech-college",
      name: "LA Trade-Tech College",
      alias: "LATTC Los Angeles Trade Technical College",
    },
    { id: "la-valley-college", name: "LA Valley College", alias: "LAVC" },
    { id: "los-medanos-college", name: "Los Medanos College" },
    { id: "madera-college", name: "Madera College" },
    {
      id: "marsha-fuerst-school-of-nursing-at-glendale-career-college",
      name: "Marsha Fuerst School of Nursing at Glendale Career College",
    },
    { id: "mendocino-college", name: "Mendocino College" },
    { id: "merced-college", name: "Merced College" },
    { id: "merritt-college", name: "Merritt College" },
    {
      id: "mira-costa-college",
      name: "Mira Costa College",
      alias: "MiraCosta College",
    },
    { id: "mission-college", name: "Mission College" },
    { id: "modesto-junior-college", name: "Modesto Junior College" },
    {
      id: "monterey-peninsula-college",
      name: "Monterey Peninsula College",
      alias: "MPC",
    },
    { id: "moorpark-college", name: "Moorpark College" },
    {
      id: "mt-san-antonio-college",
      name: "Mt. San Antonio College",
      alias: "Mt SAC",
    },
    {
      id: "mt-san-jacinto-college",
      name: "Mt. San Jacinto College",
      alias: "MSJC",
    },
    { id: "napa-valley-college", name: "Napa Valley College" },
    { id: "ohlone-college", name: "Ohlone College" },
    { id: "pacific-college", name: "Pacific College" },
    { id: "pacific-union-college", name: "Pacific Union College" },
    { id: "palo-verde-college", name: "Palo Verde College" },
    { id: "palomar-college", name: "Palomar College" },
    {
      id: "pasadena-city-college",
      name: "Pasadena City College",
      alias: "PCC",
    },
    { id: "porterville-college", name: "Porterville College" },
    { id: "rio-hondo-college", name: "Rio Hondo College" },
    {
      id: "riverside-city-college",
      name: "Riverside City College",
      alias: "RCC",
    },
    {
      id: "sacramento-city-college",
      name: "Sacramento City College",
      alias: "SCC",
    },
    { id: "saddleback-college", name: "Saddleback College" },
    {
      id: "san-bernardino-valley-college",
      name: "San Bernardino Valley College",
      alias: "SBVC",
    },
    {
      id: "san-diego-city-college",
      name: "San Diego City College",
      alias: "SDCC",
    },
    { id: "san-joaquin-delta-college", name: "San Joaquin Delta College" },
    { id: "santa-ana-college", name: "Santa Ana College" },
    {
      id: "santa-barbara-city-college",
      name: "Santa Barbara City College",
      alias: "SBCC",
    },
    { id: "santa-monica-college", name: "Santa Monica College", alias: "SMC" },
    {
      id: "santa-rosa-junior-college",
      name: "Santa Rosa Junior College",
      alias: "SRJC",
    },
    { id: "shasta-college", name: "Shasta College" },
    { id: "sierra-college", name: "Sierra College" },
    { id: "smith-chason-college", name: "Smith Chason College" },
    { id: "solano-community-college", name: "Solano Community College" },
    { id: "southwestern-college", name: "Southwestern College" },
    { id: "sri-sai-krish-institute", name: "Sri Sai Krish Institute" },
    { id: "united-nursing-college", name: "United Nursing College" },
    { id: "unitek-college", name: "Unitek College" },
    { id: "ventura-college", name: "Ventura College" },
    {
      id: "victor-valley-college",
      name: "Victor Valley College",
      alias: "VVC",
    },
    { id: "weimar-university", name: "Weimar University" },
    { id: "xavier-college", name: "Xavier College" },
    { id: "yuba-college", name: "Yuba College" },
  ],
  P = new Map(q.map((o) => [o.id, o]));
function F(o) {
  return o.flatMap((l) => P.get(l) ?? []);
}
const H = new Set([
  "pacific-grove",
  "canyon-hills",
  "juniper-valley",
  "bayview",
  "mesa-verde",
  "redwood-coast",
]);
function K(o) {
  return o.filter((l) => !H.has(l));
}
const B = [
    {
      title: "Which supplemental courses have you completed?",
      note: "Choose where you took each course.",
      options: [
        {
          id: "course-0",
          label: "Introduction to nursing",
          factor: "points-courses",
          band: "Introduction to nursing",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-1",
          label: "READ 84",
          factor: "points-courses",
          band: "READ 84",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-2",
          label: "Pharmacology",
          factor: "points-courses",
          band: "Pharmacology",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-3",
          label: "Developmental psychology",
          factor: "points-courses",
          band: "Developmental psychology",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-4",
          label: "Medical math",
          factor: "points-courses",
          band: "Medical math",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-5",
          label: "Pathophysiology",
          factor: "points-courses",
          band: "Pathophysiology",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-6",
          label: "Medical terminology",
          factor: "points-courses",
          band: "Medical terminology",
          credit: "review",
          projection: "band",
        },
        {
          id: "course-7",
          label: "Medical Spanish",
          factor: "points-courses",
          band: "Medical Spanish",
          credit: "review",
          projection: "band",
        },
      ],
    },
    {
      title: "Do you have a healthcare credential?",
      note: "A posted degree or certificate on a transcript can count.",
      options: [
        {
          id: "degree",
          label: "Healthcare degree (AS, BS or MS)",
          factor: "points-degree",
          credit: "review",
          projection: "degree",
        },
        {
          id: "certificate",
          label: "Healthcare certification",
          proof: "Healthcare certificate",
          factor: "points-degree",
          band: "Healthcare certification",
          clue: "certificate",
          credit: "matched",
          projection: "band",
        },
      ],
    },
    {
      title: "Are you a veteran or eligible dependent?",
      note: "Choose the evidence you have.",
      options: [
        {
          id: "veteran",
          label: "Veteran with an honorable discharge",
          proof: "DD-214",
          factor: "points-veteran",
          band: "Honorable discharge",
          clue: "veteran",
          credit: "matched",
          projection: "band",
        },
        {
          id: "dependent",
          label: "Eligible spouse or dependent",
          proof: "DVA eligibility form",
          factor: "points-veteran",
          band: "Eligible spouse or dependent",
          clue: "dependent",
          credit: "review",
          projection: "band",
        },
        {
          id: "calvet",
          label: "Cal Vet approval",
          proof: "Cal Vet approval letter",
          factor: "points-veteran",
          band: "Cal Vet approval",
          clue: "dependent",
          credit: "review",
          projection: "band",
        },
      ],
    },
    {
      title: "Which life experiences apply to you?",
      note: "Optional and private.",
      options: [
        {
          id: "income",
          label: "Low income",
          proof: "Financial aid record (FAFSA)",
          factor: "points-life",
          band: "Low income",
          clue: "financial",
          credit: "review",
          projection: "band",
        },
        {
          id: "first",
          label: "First-generation college student",
          proof: "Financial aid record (FAFSA)",
          factor: "points-life",
          band: "First-generation student",
          clue: "financial",
          credit: "review",
          projection: "band",
        },
        {
          id: "foster",
          label: "Foster care",
          proof: "Foster care verification or court record",
          factor: "points-life",
          band: "Foster care",
          clue: "foster",
          credit: "matched",
          projection: "band",
        },
        {
          id: "disability",
          label: "Disability",
          proof: "DSPS or physician letter",
          factor: "points-life",
          band: "Disability",
          clue: "disability",
          credit: "review",
          projection: "band",
        },
      ],
    },
    {
      title: "Do you have volunteer hours?",
      note: "Upload a letter on each site’s letterhead showing dates, location and total hours. Include each period once.",
      options: [
        {
          id: "hours",
          label: "Volunteer service in an underserved area",
          proof: "Volunteer site letter with hours on letterhead",
          factor: "points-hours",
          clue: "hours",
          credit: "hours",
          projection: "none",
        },
      ],
    },
    {
      title: "Do any other criteria apply?",
      note: "LBCC checks eligibility and the supporting documents.",
      options: [
        {
          id: "language",
          label: "Fluent in another language in healthcare",
          proof: "Teacher or employer letter with contact details",
          factor: "points-language",
          clue: "language",
          credit: "review",
          projection: "single",
        },
        {
          id: "repeat",
          label: "Applied to LBCC ADN in the last two years",
          proof: "Prior LBCC application receipt",
          factor: "points-repeat",
          clue: "repeat",
          credit: "review",
          projection: "single",
        },
        {
          id: "location",
          label: "Qualifying LA or Long Beach address · uses your home ZIP",
          factor: "points-location",
          credit: "review",
          projection: "single",
        },
      ],
    },
  ],
  N = [
    { level: "AS", band: "Health-related AS" },
    { level: "BS", band: "Health-related BS" },
    { level: "MS", band: "Health-related MS" },
    { level: "certificate", band: "Healthcare certification" },
  ],
  W = { groups: B, awards: N },
  u = a.string(),
  I = a.object({
    id: u,
    label: u,
    proof: a.optional(u),
    factor: u,
    band: a.optional(u),
    clue: a.optional(u),
    credit: a.union(
      a.literal("review"),
      a.literal("matched"),
      a.literal("hours"),
    ),
    projection: a.union(
      a.literal("degree"),
      a.literal("single"),
      a.literal("band"),
      a.literal("none"),
    ),
  });
a.object({
  groups: a.array(a.object({ title: u, note: u, options: a.array(I) })),
  awards: a.array(a.object({ level: u, band: u })),
});
const w = W,
  T = { groups: [], awards: [] };
function O(o, l) {
  return o.awards.find((e) => e.level === l)?.band;
}
const A = "long-beach-city-college",
  E = A + ":adn";
a.union(a.literal("complete"), a.literal("partial"));
const b = "High school transcript, diploma or GED";
a.object({ program: a.string(), key: a.string() });
const z = a.object({
  program: a.string(),
  choices: a.array(a.string()),
  hours: a.optional(a.number()),
  sources: a.optional(
    a.array(
      a.object({
        choice: a.string(),
        via: a.union(a.literal("external"), a.literal("college")),
        collegeId: a.optional(a.string()),
      }),
    ),
  ),
});
a.object({ program: a.string(), label: a.string() });
const M = w.groups,
  G = M.flatMap((o) => o.options)
    .filter((o) => o.id.startsWith("course-"))
    .map((o) => o.label);
function j(o) {
  return F(o).flatMap((l) => {
    const e = {
      college: l.name,
      id: l.id + ":adn",
      name: "ADN",
      description: "Associate Degree in Nursing",
      required: [],
      teas: !1,
      questions: [],
    };
    return l.id !== A
      ? [{ ...e, method: "unconfirmed" }]
      : [
          {
            ...e,
            name: "Generic ADN",
            description: "Entry into registered nursing",
            method: "points",
            teas: !0,
            required: [b],
            degreeWaiver: !0,
            questions: M,
          },
          {
            ...e,
            id: l.id + ":lvn-rn",
            name: "LVN to RN",
            description: "Bridge for licensed vocational nurses",
            method: "gpa",
            required: [b, "Current LVN license"],
          },
        ];
  });
}
function R(o, l) {
  return o.flatMap((e) => {
    const i = l.find((t) => t.id === e.id);
    return e.questions.map((t, g) => ({
      plan: e,
      group: t,
      key: JSON.stringify([e.id, i?.cohort ?? "", i?.revision ?? 0, g]),
    }));
  });
}
function U(o, l, e) {
  const i = new Set(["teas", "school", ...R(l, e).map((t) => t.key)]);
  return [...new Set(o)].filter((t) => i.has(t));
}
function $(o, l, e) {
  const i = [...l];
  for (const t of e)
    o.includes(t.id) &&
      t.cohorts?.length === 1 &&
      !i.some((g) => g.program === t.id) &&
      i.push({ program: t.id, name: t.cohorts[0].name });
  return i;
}
function Q(o) {
  return o.cohort ? o.name + " · " + o.cohort : o.name;
}
function X(o, l) {
  return j(o.schools)
    .filter((e) => !e.unavailable && o.pathways.includes(e.id))
    .map((e) => {
      const i = l?.find((n) => n.id === e.id);
      if (!i)
        return l
          ? {
              ...e,
              method: "unconfirmed",
              teas: !1,
              questions: [],
              required: [],
              degreeWaiver: !1,
            }
          : e;
      const t = i.requirements.filter((n) => n.due === "application"),
        g = t.find((n) => n.sourceKey === "school"),
        r = t
          .filter(
            (n) =>
              n.kind === "document" &&
              !n.conditional &&
              (!n.sourceKey ||
                n.sourceKey === "license" ||
                n.sourceKey.startsWith("custom-")),
          )
          .map((n) => n.title);
      g && r.push(b);
      const c = new Map(i.criteria.map((n) => [n.sourceKey, n])),
        p = i.calculation ?? (e.id === E ? w : void 0),
        s = (p?.groups ?? []).flatMap((n) => {
          const y = c.get("points-degree")?.policy,
            D =
              y?.kind === "degree" &&
              y.fields.trim().toLowerCase() === "any field",
            f = n.options.flatMap((d) => {
              const m = c.get(d.factor);
              if (!m) return [];
              const v = d.band;
              if (d.id === "degree") {
                const C = m.bands.flatMap(
                  (k) =>
                    p?.awards
                      .filter(
                        (h) => h.band === k.label && h.level !== "certificate",
                      )
                      .map((h) => h.level) ?? [],
                );
                return C.length
                  ? [{ ...d, label: "Degree (" + C.join(", ") + ")" }]
                  : [];
              }
              if (!v)
                return m.bands.length === 1
                  ? [
                      {
                        ...d,
                        label: m.bands[0].label,
                        points: m.bands[0].points,
                      },
                    ]
                  : [d];
              const S = m.bands.find((C) => C.label === v);
              return S ? [{ ...d, points: S.points }] : [];
            });
          if (!f.length) return [];
          const V = [...new Set(f.map((d) => d.factor))].map((d) => c.get(d));
          return [
            {
              ...n,
              ...(D && f.some((d) => d.id === "degree")
                ? { title: "Do you have a degree or certification?" }
                : {}),
              options: f,
              note: V.map(
                (d) =>
                  d.title +
                  " · up to " +
                  d.maximum +
                  (d.maximum === 1 ? " point" : " points"),
              ).join(" · "),
            },
          ];
        });
      return {
        ...e,
        name: i.name,
        method: i.method,
        guideSlug: i.guideSlug,
        digest: i.digest,
        window: i.window,
        cohort: i.cohort,
        cohorts: i.cohorts,
        questions: s,
        required: [...new Set(r)],
        degreeWaiver: !!g?.conditional,
        teas: t.some(
          (n) => n.kind === "exam" && !n.conditional && n.sourceKey === "teas",
        ),
      };
    });
}
function L(o, l) {
  return j(o)
    .filter(
      (e) =>
        !e.unavailable && (l.includes(e.id) || l.includes(e.id.split(":")[1])),
    )
    .map((e) => e.id);
}
function Y(o, l) {
  return l.length > o.length ||
    new Set(l.map((e) => e.program)).size !== l.length
    ? !1
    : l.every((e) => {
        const i = o.find((r) => r.id === e.program);
        if (
          !i ||
          !i.questions.length ||
          (e.hours !== void 0 &&
            (!Number.isFinite(e.hours) ||
              e.hours <= 0 ||
              !i.questions.some((r) =>
                r.options.some(
                  (c) => c.credit === "hours" && e.choices.includes(c.id),
                ),
              )))
        )
          return !1;
        const t = i.questions.flatMap((r) => r.options.map((c) => c.id)),
          g = e.sources ?? [];
        return (
          new Set(g.map((r) => r.choice)).size === g.length &&
          g.every(
            (r) =>
              e.choices.includes(r.choice) &&
              r.choice.startsWith("course-") &&
              (r.collegeId === void 0 ||
                (r.via === "college" && /^\d{6}$/.test(r.collegeId))),
          ) &&
          new Set(e.choices).size === e.choices.length &&
          e.choices.every((r) => t.includes(r))
        );
      });
}
function Z(o, l, e, i = !1, t = !1) {
  const g = new Set(),
    r = new Set();
  for (const c of o) {
    c.required.forEach((s) => {
      (s === b && c.degreeWaiver && t) || g.add(s);
    });
    for (const s of l.find((n) => n.program === c.id)?.sources ?? [])
      s.via === "external" &&
        g.add(
          x(
            s.choice,
            c.questions.flatMap((n) => n.options).find((n) => n.id === s.choice)
              ?.label,
          ),
        );
    const p = l.find((s) => s.program === c.id)?.choices ?? [];
    for (const s of c.questions.flatMap((n) => n.options))
      s.proof &&
        p.includes(s.id) &&
        !(i && s.id === "certificate") &&
        g.add(s.proof);
    for (const s of e) s.program === c.id && r.add(s.label);
  }
  return {
    teas: o.some((c) => c.teas),
    labels: [...g].filter((c) => !r.has(c)),
    assigned: [...r],
  };
}
function x(o, l) {
  return (l ?? G[Number(o.slice(7))]) + " · Certificate of completion";
}
function _(o, l) {
  const e = L(o, l);
  return o.filter((i) => e.filter((t) => t.startsWith(i + ":")).length > 1);
}
function ee(o, l) {
  const e = L(o, l);
  return (
    !o.length ||
    o.some((i) => e.filter((t) => t.startsWith(i + ":")).length !== 1)
  );
}
export {
  X as a,
  b,
  U as c,
  R as d,
  x as e,
  Z as f,
  E as g,
  q as h,
  _ as i,
  ee as j,
  w as k,
  A as l,
  T as m,
  O as n,
  j as o,
  Q as p,
  K as q,
  z as r,
  F as s,
  Y as v,
  $ as w,
};
