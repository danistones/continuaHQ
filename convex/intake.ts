import { v, type Infer } from "convex/values";
import { selectedSchools } from "./adnSchools.ts";

// The directory confirms ADN only. Add additional tracks and evidence here
// when the college's requirements have been reviewed.
export const lbccId = "long-beach-city-college";
export const generic = lbccId + ":adn";
export const response = v.object({
  program: v.string(),
  choices: v.array(v.string()),
});
export const request = v.object({ program: v.string(), label: v.string() });
export type Response = Infer<typeof response>;
export type Request = Infer<typeof request>;
type Option = { id: string; label: string; proof?: string };
type Group = { title: string; note: string; options: Option[] };
export type Plan = {
  id: string;
  college: string;
  name: string;
  description: string;
  method: "points" | "hybrid" | "lottery" | "gpa" | "unconfirmed";
  teas: boolean;
  required: string[];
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
    note: "2 points each, up to 10. We’ll check your transcripts for final grades.",
    options: supplemental.map((label, i) => ({ id: "course-" + i, label })),
  },
  {
    title: "Do you have a healthcare credential?",
    note: "Up to 5 points. A posted degree or certificate on a transcript can count.",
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
    note: "Up to 2 points. Choose the evidence you have.",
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
    note: "Optional and private. 1 point each, up to 2.",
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
    title: "Do any other criteria apply?",
    note: "LBCC checks eligibility and the supporting documents.",
    options: [
      {
        id: "hours",
        label: "Volunteer service in an underserved area (up to 5)",
        proof: "Volunteer site letter with hours on letterhead",
      },
      {
        id: "language",
        label: "Fluent in another language in healthcare (1)",
        proof: "Teacher or employer letter with contact details",
      },
      {
        id: "repeat",
        label: "Applied to LBCC ADN in the last two years (2)",
        proof: "Prior LBCC application receipt",
      },
      {
        id: "location",
        label: "Qualifying LA or Long Beach address (3) · uses your home ZIP",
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
    const schoolProof = "High school transcript, diploma or GED";
    return [
      {
        ...base,
        name: "Generic ADN",
        description: "Entry into registered nursing",
        method: "points",
        teas: true,
        questions: [
          {
            title: "Do you need proof of high school completion?",
            note: "Include it if you don’t have an associate degree or higher.",
            options: [
              {
                id: "school",
                label: "I need to provide high school or GED records",
                proof: schoolProof,
              },
            ],
          },
          ...groups,
        ],
      },
      {
        ...base,
        id: s.id + ":lvn-rn",
        name: "LVN to RN",
        description: "Bridge for licensed vocational nurses",
        method: "gpa",
        required: [schoolProof],
      },
    ];
  });
}
export function selectedPlans(d: { schools: string[]; pathways: string[] }) {
  return offerings(d.schools).filter((p) => d.pathways.includes(p.id));
}
// Pre-v2 choices were global. Only map to supported combinations.
export function qualify(schools: string[], ids: string[]) {
  return offerings(schools)
    .filter((p) => ids.includes(p.id) || ids.includes(p.id.split(":")[1]))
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
    return (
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
) {
  const labels = new Set<string>();
  const assigned = new Set<string>();
  for (const p of plans) {
    p.required.forEach((label) => labels.add(label));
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
