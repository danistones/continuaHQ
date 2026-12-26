import {
  guideRequirements,
  defaults,
  requirementsError,
  type Requirement,
} from "../../convex/programPolicy.ts";
import {
  library,
  pinned,
  termKey,
  cohortError,
  holdsSeat,
} from "../../convex/cohorts.ts";
import { ruleError } from "../../convex/poolModel.ts";
import { ConvexError } from "convex/values";
// Synthetic, local-only preview. Never import this from an authenticated entry.
import type { Board, Commands } from "./model.ts";
import { assessments, states } from "../../convex/staffChecks.ts";
import info from "../../program-review/published/info.json" with { type: "json" };
import {
  guideCriteria,
  steps,
  type Applicant,
  type Criterion,
} from "../../convex/poolModel.ts";
export const programs = [
  { value: "adn", label: "Generic ADN" },
  { value: "lvn", label: "LVN to RN" },
];
const names = [
  "Amelia Brooks",
  "Eli Rivera",
  "Sam Lee",
  "Keira Wilson",
  "Ari Tran",
  "Naomi Davis",
  "Luca Park",
  "Sofia Hart",
  "Cameron Yu",
  "Isabel James",
  "Theo Allen",
  "Owen Scott",
  "Riley Vega",
  "Jamie Chen",
  "Avery Shah",
  "Quinn Fox",
  "Sasha Oh",
  "Ava Hall",
  "Ben Hill",
  "Cleo Perez",
  "Wyatt Diaz",
  "Taylor Nguyen",
  "Nina Lane",
  "Max Hart",
  "Eliana Torres",
  "Nolan Banks",
  "Milan Webb",
  "Rory Green",
  "Jules Taylor",
  "Ali Carter",
  "Mika King",
  "Kai Stone",
];
const milestones: Record<number, Applicant["status"]> = {
  0: "Submitted",
  6: "In review",
  8: "Needs information",
  11: "Reviewed",
  13: "Waitlisted",
  19: "Accepted",
  21: "Seat confirmed",
  24: "Session attended",
  26: "Rejected",
};
export const sampleRows: Applicant[] = names.map((name, i) => {
  const stage = [5, 4, 1, 3, 2, 4, 5, 4, 5, 1, 2, 5, 3][i % 13];
  const programId =
    stage === 1 && i % 2 === 0 ? null : i % 3 === 1 ? "lvn" : "adn";
  const cohort =
    stage <= 2 ? null : i % 4 === 0 || i === 21 ? "Spring 2027" : "Fall 2027";
  const status =
    stage === 1
      ? "Prospect"
      : stage === 2
        ? "Ready to apply"
        : stage < 5
          ? "Draft"
          : (milestones[i] ?? "Submitted");
  const points =
    stage === 1
      ? null
      : stage === 2 && i % 2 === 0
        ? null
        : (stage === 5 ? 72 : 42) + ((i * 7) % 17);
  return {
    name,
    id: "sample-" + (i + 1),
    stage,
    detail:
      stage === 1
        ? "Documents"
        : stage === 2
          ? "Onboarding complete"
          : stage === 3
            ? "Application started"
            : stage === 4
              ? steps[(i * 3) % 4]
              : "Submitted",
    programId,
    cohort,
    status,
    ...(status === "Needs information"
      ? {
          request:
            "Provide the missing laboratory section on the anatomy transcript.",
        }
      : {}),
    submittedAt:
      stage === 5
        ? cohort === "Spring 2027"
          ? Date.UTC(2026, 7, 10 + (i % 5), 20)
          : Date.UTC(2027, 1, 8 + (i % 5), 20)
        : null,
    score:
      points === null
        ? null
        : {
            documented: points,
            projected: points + ((i + 2) % 4) * 3,
            maximum: 100,
          },
    reason: stage === 1 ? "Pending" : points === null ? "Private" : "",
  };
});
export function seed(index: number): Board {
  const { value, label } = programs[index];
  const members: Board["members"] = (
    [
      "program_director",
      "program_coordinator",
      "counselor",
      "program_administrator",
      "program_co_director",
    ] as const
  ).map((role, i) => ({
    id: (value + "-" + i) as Board["members"][number]["id"],
    name: ["Maya Chen", "Alex Kim", "Nora Patel", "Priya Shah", "Omar Reed"][i],
    role,
  }));
  const published: Criterion[] =
    index === 0
      ? guideCriteria(info.program.paths[0].entries)
      : [
          {
            title: "Science GPA",
            proof: "Sample science grades from college transcripts.",
            maximum: 40,
            mode: "range",
            bands: [
              { label: "3.75–4.00", points: 40 },
              { label: "3.50–3.74", points: 35 },
              { label: "3.00–3.49", points: 25 },
            ],
          },
          {
            title: "Entrance exam",
            proof: "Sample test score report.",
            maximum: 30,
            mode: "range",
            bands: [
              { label: "90% and above", points: 30 },
              { label: "80–89%", points: 24 },
            ],
          },
          {
            title: "LVN experience",
            proof: "Signed hours statement.",
            maximum: 20,
            mode: "chooseOne",
            bands: [
              { label: "500 or more hours", points: 20 },
              { label: "200–499 hours", points: 10 },
            ],
          },
          {
            title: "Supplemental courses",
            proof: "Passing transcript grade for each course.",
            maximum: 10,
            mode: "add",
            bands: [
              "Pharmacology",
              "Medical terminology",
              "Medical math",
              "Developmental psychology",
              "Medical Spanish",
            ].map((label) => ({ label, points: 2 })),
          },
        ];
  if (index === 1) {
    published[0].policy = defaults("gpa", true);
    published[1].policy = defaults("exam");
    published[3].policy = defaults("courses");
    for (const [i, bands] of [
      [
        [3.75, 4],
        [3.5, 3.74],
        [3, 3.49],
      ],
      [
        [90, 100],
        [80, 89],
      ],
    ].entries()) {
      published[i].bands.forEach((b, j) => {
        b.low = bands[j][0];
        b.high = bands[j][1];
      });
    }
  }
  const requirements: Requirement[] =
    index === 0
      ? guideRequirements(info.program.paths[0].entries)
      : [
          {
            kind: "document",
            title: "LVN license",
            evidence: "Verify the active license.",
            due: "application",
            conditional: false,
          },
        ];
  const cohorts = ["Fall 2027", "Spring 2027"].map((name, i) => ({
    revision: 1,
    ruleRevision: 0,
    snapshot: pinned({ criteria: published, requirements }),
    settings: {
      name,
      opens: i ? "2026-08-10" : "2027-02-08",
      closes: i ? "2026-08-14" : "2027-02-12",
      seats: index ? 24 : 48,
      confirmBy: i ? "2026-11-10" : "2027-05-10",
      session: true,
      sessionDate: i ? "2026-11-18" : "2027-05-18",
      location: "Sample campus · Room 204",
    },
    held: sampleRows.filter(
      (r) => r.programId === value && r.cohort === name && holdsSeat(r.status),
    ).length,
  }));
  return {
    cohorts,
    activeRevision: null,
    activeRules: null,
    programId: value as Board["programId"],
    name: label,
    me: members[0].id,
    members,
    events: [],
    checks: [],
    rules: {
      requirements,
      library: [],
      criteria: published,
      published,
      revision: 0,
      updatedAt: null,
    },
  };
}
export function demoCommands(
  source: Board,
  save: (next: Board) => void,
): Commands {
  function change(action: string) {
    const d = structuredClone(source);
    d.events.unshift({
      actor: d.me,
      id: ("activity-" + Date.now()) as Board["events"][number]["id"],
      at: Date.now(),
      member: null,
      action,
    });
    d.events = d.events.slice(0, 60);
    return d;
  }
  return {
    async confirmRules(revision) {
      if (source.rules.revision !== revision)
        throw new ConvexError("Reload the latest draft.");
      const d = change(
        "Confirmed program rules for new cohorts · revision " + revision,
      );
      d.activeRevision = revision;
      d.activeRules = pinned({
        criteria: d.rules.criteria,
        requirements: d.rules.requirements,
      });
      save(d);
    },
    async updateCheck({ revision, reference, item, state }) {
      const title = assessments
        .flatMap((a) => [...a.items])
        .find((r) => r[0] === item)?.[1];
      const d = change(title + " · " + states[state]);
      d.checks = d.checks.filter((c) => c.item !== item);
      d.checks.push({
        item,
        state,
        reference,
        revision: revision + 1,
        owner: d.me,
      });
      save(d);
    },
    async saveCohort({ revision, ruleRevision, settings }) {
      const prior = source.cohorts.find(
        (c) => termKey(c.settings.name) === termKey(settings.name),
      );
      const issue = cohortError(settings);
      if (issue) throw new ConvexError(issue);
      if (prior && !revision)
        throw new ConvexError("This cohort already exists in this program.");
      if (
        (prior?.revision ?? 0) !== revision ||
        (prior?.ruleRevision ??
          source.activeRevision ??
          source.rules.revision) !== ruleRevision
      )
        throw new ConvexError("This item changed. Reopen the form.");
      if ((prior?.held ?? 0) > settings.seats)
        throw new ConvexError(
          "Capacity cannot be lower than seats already held.",
        );
      const d = change(
        (prior ? "Updated " : "Created ") +
          settings.name +
          " · " +
          settings.seats +
          " seats · rules " +
          ruleRevision,
      );
      const snapshot =
        prior?.snapshot ??
        source.activeRules ??
        pinned({
          criteria: source.rules.criteria,
          requirements: source.rules.requirements,
        });
      d.cohorts = [
        {
          settings: { ...settings, name: settings.name.trim() },
          snapshot,
          revision: revision + 1,
          ruleRevision,
          held: prior?.held ?? 0,
        },
        ...source.cohorts.filter((c) => c !== prior),
      ];
      save(d);
    },
    async saveRules({
      criteria,
      revision,
      requirements = source.rules.requirements,
    }) {
      const issue = ruleError(criteria) || requirementsError(requirements);
      if (issue) throw new ConvexError(issue);
      if (revision !== source.rules.revision)
        throw new ConvexError("Reload the latest draft.");
      const d = change("Saved scoring draft · revision " + (revision + 1));
      d.rules = {
        ...d.rules,
        revision: revision + 1,
        criteria,
        requirements,
        library: library(source.rules.library, criteria),
        updatedAt: Date.now(),
      };
      save(d);
    },
  };
}
