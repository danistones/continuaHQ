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
import {
  pilotCalculation,
  type Calculation,
  type Option,
} from "./calculation.ts";
type Group = { title: string; note: string; options: Option[] };
export type CohortChoice = { program: string; name: string };
export type ApplicationWindow = { name: string; opens: string; closes: string };
export type Plan = {
  id: string;
  college: string;
  name: string;
  description: string;
  guideSlug?: string;
  digest?: string;
  window?: ApplicationWindow;
  cohorts?: ApplicationWindow[];
  cohort?: string;
  method: "points" | "hybrid" | "lottery" | "gpa" | "unconfirmed";
  teas: boolean;
  required: string[];
  degreeWaiver?: boolean;
  unavailable?: boolean;
  questions: Group[];
};
const groups = pilotCalculation.groups;
export const supplemental = groups
  .flatMap((g) => g.options)
  .filter((o) => o.id.startsWith("course-"))
  .map((o) => o.label);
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
  Pick<
    Plan,
    "id" | "guideSlug" | "digest" | "window" | "cohort" | "cohorts"
  > & {
    calculation?: Calculation;
    revision: number;
    name: string;
    method: Plan["method"];
  })[];

// Preselect only if there is exactly one published option. Leave an
// existing choice intact when the next application window opens.
export function withSingleCohorts(
  pathways: string[],
  choices: CohortChoice[],
  rules: ProgramRules,
) {
  const result = [...choices];
  for (const rule of rules) {
    if (
      pathways.includes(rule.id) &&
      rule.cohorts?.length === 1 &&
      !result.some((c) => c.program === rule.id)
    )
      result.push({ program: rule.id, name: rule.cohorts[0].name });
  }
  return result;
}

export function pathwayLabel(plan: Pick<Plan, "name" | "cohort">) {
  return plan.cohort ? plan.name + " · " + plan.cohort : plan.name;
}

// Stable answer IDs let a published option change weight or move in the
// rubric without reinterpreting a student's saved selection.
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
      const config =
        live.calculation ??
        (plan.id === generic ? pilotCalculation : undefined);
      const questions = (config?.groups ?? []).flatMap((g) => {
        const degree = factors.get("points-degree")?.policy;
        const anyField =
          degree?.kind === "degree" &&
          degree.fields.trim().toLowerCase() === "any field";
        const options = g.options.flatMap((o) => {
          const factor = factors.get(o.factor);
          if (!factor) return [];
          const label = o.band;
          if (o.id === "degree") {
            const levels = factor.bands.flatMap(
              (b) =>
                config?.awards
                  .filter(
                    (a) => a.band === b.label && a.level !== "certificate",
                  )
                  .map((a) => a.level) ?? [],
            );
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
        const relevant = [...new Set(options.map((o) => o.factor))].map((k) =>
          factors.get(k)!,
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
        cohort: live.cohort,
        cohorts: live.cohorts,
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
      if (source.via === "external")
        labels.add(
          courseProof(
            source.choice,
            p.questions
              .flatMap((g) => g.options)
              .find((o) => o.id === source.choice)?.label,
          ),
        );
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

export function courseProof(choice: string, label?: string) {
  return (
    (label ?? supplemental[Number(choice.slice(7))]) +
    " · Certificate of completion"
  );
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
