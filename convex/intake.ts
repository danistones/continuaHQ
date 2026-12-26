import { v, type Infer } from "convex/values";
import type { Snapshot } from "./cohorts.ts";
import { selectedSchools } from "./adnSchools.ts";

// The directory confirms ADN only. Add additional tracks and evidence here
// when the college's requirements have been reviewed.
export const lbccId = "long-beach-city-college";
export const generic = lbccId + ":adn";
export const coverage = v.union(v.literal("complete"), v.literal("partial"));
export type Coverage = Infer<typeof coverage>;
export const schoolProof = "High school transcript, diploma or GED";
export const requirementLink = v.object({
  program: v.string(),
  key: v.string(),
});
export type RequirementLink = Infer<typeof requirementLink>;
export const response = v.object({
  program: v.string(),
  choices: v.array(v.string()),
  sources: v.optional(
    v.array(
      v.object({
        choice: v.string(),
        via: v.union(v.literal("external"), v.literal("college")),
        collegeId: v.optional(v.string()),
      }),
    ),
  ),
});
export const request = v.object({ program: v.string(), label: v.string() });
export type Response = Infer<typeof response>;
export type Request = Infer<typeof request>;
type Option = { id: string; label: string; proof?: string; points?: number };
type Group = { title: string; note: string; options: Option[] };
export type Plan = {
  id: string;
  college: string;
  name: string;
  description: string;
  guideSlug?: string;
  digest?: string;
  window?: { name: string; opens: string; closes: string };
  method: "points" | "hybrid" | "lottery" | "gpa" | "unconfirmed";
  teas: boolean;
  required: string[];
  degreeWaiver?: boolean;
  unavailable?: boolean;
  questions: Group[];
};
export const supplemental = [
  "Introduction to nursing",
  "READ 84",
  "Pharmacology",
  "Developmental psychology",
  "Medical math",
  "Pathophysiology",
  "Medical terminology",
  "Medical Spanish",
];
const financial = "Financial aid record (FAFSA)";
const groups: Group[] = [
  {
    title: "Which supplemental courses have you completed?",
    note: "Choose where you took each course.",
    options: supplemental.map((label, i) => ({ id: "course-" + i, label })),
  },
  {
    title: "Do you have a healthcare credential?",
    note: "A posted degree or certificate on a transcript can count.",
    options: [
      { id: "degree", label: "Healthcare degree (AS, BS or MS)" },
      {
        id: "certificate",
        label: "Healthcare certification",
        proof: "Healthcare certificate",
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
      },
      {
        id: "dependent",
        label: "Eligible spouse or dependent",
        proof: "DVA eligibility form",
      },
      {
        id: "calvet",
        label: "Cal Vet approval",
        proof: "Cal Vet approval letter",
      },
    ],
  },
  {
    title: "Which life experiences apply to you?",
    note: "Optional. Selected programs can review the supporting evidence.",
    options: [
      { id: "income", label: "Low income", proof: financial },
      {
        id: "first",
        label: "First-generation college student",
        proof: financial,
      },
      {
        id: "foster",
        label: "Foster care",
        proof: "Foster care verification or court record",
      },
      {
        id: "disability",
        label: "Disability",
        proof: "DSPS or physician letter",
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
      },
      {
        id: "repeat",
        label: "Applied to LBCC ADN in the last two years",
        proof: "Prior LBCC application receipt",
      },
      {
        id: "location",
        label: "Qualifying LA or Long Beach address · uses your home ZIP",
      },
    ],
  },
];
export function offerings(ids: string[]): Plan[] {
  return selectedSchools(ids).flatMap<Plan>((s) => {
    const base = {
      college: s.name,
      id: s.id + ":adn",
      name: "ADN",
      description: "Associate Degree in Nursing",
      required: [],
      teas: false,
      questions: [],
    };
    if (s.id !== lbccId) return [{ ...base, method: "unconfirmed" }];
    // https://www.lbcc.edu/pod/multicriteria-worksheet
    // https://www.lbcc.edu/pod/lvn-rn-application-info

    return [
      {
        ...base,
        name: "Generic ADN",
        description: "Entry into registered nursing",
        method: "points",
        teas: true,
        required: [schoolProof],
        degreeWaiver: true,
        questions: groups,
      },
      {
        ...base,
        id: s.id + ":lvn-rn",
        name: "LVN to RN",
        description: "Bridge for licensed vocational nurses",
        method: "gpa",
        required: [schoolProof, "Current LVN license"],
      },
    ];
  });
}
export type ProgramRules = (Snapshot &
  Pick<Plan, "id" | "guideSlug" | "digest" | "window"> & {
    revision: number;
    name: string;
    method: Plan["method"];
  })[];

// Stable answer IDs let a published option change weight or move in the
// rubric without reinterpreting a student's saved selection.
export const answerBands: Record<string, string> = {
  income: "Low income",
  foster: "Foster care",
  first: "First-generation student",
  disability: "Disability",
  veteran: "Honorable discharge",
  dependent: "Eligible spouse or dependent",
  calvet: "Cal Vet approval",
  certificate: "Healthcare certification",
  ...Object.fromEntries(supplemental.map((name, i) => ["course-" + i, name])),
};
export const intakeOptions = groups.flatMap((g) => g.options);

export const factorFor = (id: string) =>
  id.startsWith("course-")
    ? "points-courses"
    : ["degree", "certificate"].includes(id)
      ? "points-degree"
      : ["income", "first", "foster", "disability"].includes(id)
        ? "points-life"
        : ["veteran", "dependent", "calvet"].includes(id)
          ? "points-veteran"
          : "points-" + id;
export function selectedPlans(
  d: { schools: string[]; pathways: string[] },
  rules?: ProgramRules,
) {
  return offerings(d.schools)
    .filter((p) => !p.unavailable && d.pathways.includes(p.id))
    .map((plan): Plan => {
      const live = rules?.find((r) => r.id === plan.id);
      if (!live)
        return rules
          ? {
              ...plan,
              method: "unconfirmed",
              teas: false,
              questions: [],
              required: [],
              degreeWaiver: false,
            }
          : plan;
      const due = live.requirements.filter((r) => r.due === "application");
      const school = due.find((r) => r.sourceKey === "school");
      const required = due
        .filter(
          (r) =>
            r.kind === "document" &&
            !r.conditional &&
            (!r.sourceKey ||
              r.sourceKey === "license" ||
              r.sourceKey.startsWith("custom-")),
        )
        .map((r) => r.title);
      if (school) required.push(schoolProof);
      const factors = new Map(live.criteria.map((c) => [c.sourceKey, c]));
      const questions = groups.flatMap((g) => {
        const degree = factors.get("points-degree")?.policy;
        const anyField =
          degree?.kind === "degree" &&
          degree.fields.trim().toLowerCase() === "any field";
        const options = g.options.flatMap((o) => {
          const factor = factors.get(factorFor(o.id));
          if (!factor) return [];
          const label = answerBands[o.id];
          if (o.id === "degree") {
            const levels = factor.bands
              .filter((b) => !/certification/i.test(b.label))
              .map((b) => b.label.split(" ").at(-1));
            return levels.length
              ? [{ ...o, label: "Degree (" + levels.join(", ") + ")" }]
              : [];
          }
          if (!label)
            return factor.bands.length === 1
              ? [
                  {
                    ...o,
                    label: factor.bands[0].label,
                    points: factor.bands[0].points,
                  },
                ]
              : [o];
          const band = factor.bands.find((b) => b.label === label);
          return band ? [{ ...o, points: band.points }] : [];
        });
        if (!options.length) return [];
        const relevant = [...new Set(options.map((o) => factorFor(o.id)))].map(
          (k) => factors.get(k)!,
        );
        return [
          {
            ...g,
            ...(anyField && options.some((o) => o.id === "degree")
              ? { title: "Do you have a degree or certification?" }
              : {}),
            options,
            note: relevant
              .map(
                (c) =>
                  c.title +
                  " · up to " +
                  c.maximum +
                  (c.maximum === 1 ? " point" : " points"),
              )
              .join(" · "),
          },
        ];
      });
      return {
        ...plan,
        name: live.name,
        method: live.method,
        guideSlug: live.guideSlug,
        digest: live.digest,
        window: live.window,
        questions,
        required: [...new Set(required)],
        degreeWaiver: !!school?.conditional,
        teas: due.some(
          (r) => r.kind === "exam" && !r.conditional && r.sourceKey === "teas",
        ),
      };
    });
}
// Pre-v2 choices were global. Only map to supported combinations.
export function qualify(schools: string[], ids: string[]) {
  return offerings(schools)
    .filter(
      (p) =>
        !p.unavailable &&
        (ids.includes(p.id) || ids.includes(p.id.split(":")[1])),
    )
    .map((p) => p.id);
}
export function validResponses(plans: Plan[], responses: Response[]) {
  if (
    responses.length > plans.length ||
    new Set(responses.map((r) => r.program)).size !== responses.length
  )
    return false;
  return responses.every((r) => {
    const plan = plans.find((p) => p.id === r.program);
    if (!plan || !plan.questions.length) return false;
    const allowed = plan.questions.flatMap((g) => g.options.map((o) => o.id));
    const sources = r.sources ?? [];
    return (
      new Set(sources.map((s) => s.choice)).size === sources.length &&
      sources.every(
        (s) =>
          r.choices.includes(s.choice) &&
          s.choice.startsWith("course-") &&
          (s.collegeId === undefined ||
            (s.via === "college" && /^\d{6}$/.test(s.collegeId))),
      ) &&
      new Set(r.choices).size === r.choices.length &&
      r.choices.every((c) => allowed.includes(c))
    );
  });
}
export function evidence(
  plans: Plan[],
  responses: Response[],
  requests: Request[],
  hasCertificate = false,
  hasDegree = false,
) {
  const labels = new Set<string>();
  const assigned = new Set<string>();
  for (const p of plans) {
    p.required.forEach((label) => {
      if (!(label === schoolProof && p.degreeWaiver && hasDegree))
        labels.add(label);
    });
    for (const source of responses.find((r) => r.program === p.id)?.sources ??
      []) {
      if (source.via === "external") labels.add(courseProof(source.choice));
    }
    const choices = responses.find((r) => r.program === p.id)?.choices ?? [];
    for (const o of p.questions.flatMap((g) => g.options)) {
      if (
        o.proof &&
        choices.includes(o.id) &&
        !(hasCertificate && o.id === "certificate")
      )
        labels.add(o.proof);
    }
    for (const r of requests) if (r.program === p.id) assigned.add(r.label);
  }
  return {
    teas: plans.some((p) => p.teas),
    labels: [...labels].filter((l) => !assigned.has(l)),
    assigned: [...assigned],
  };
}

export function courseProof(choice: string) {
  return supplemental[Number(choice.slice(7))] + " · Certificate of completion";
}
export function currentResponses(rows: Response[] = []) {
  // Proof of graduation is now derived from the program, never an opt-in.
  return rows.map((r) => ({
    ...r,
    choices: r.choices.filter((id) => id !== "school"),
  }));
}
export function pathwayGap(schools: string[], pathways: string[]) {
  const ids = qualify(schools, pathways);
  return (
    !schools.length ||
    schools.some((s) => !ids.some((id) => id.startsWith(s + ":")))
  );
}
