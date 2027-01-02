import type { profileFor } from "./onboarding.ts";
import type { ReviewData, Selection } from "./reviewModel.ts";
import { average, scopes } from "./reviewModel.ts";
import { courseProof } from "./intake.ts";
type Profile = Awaited<ReturnType<typeof profileFor>>["profile"];
type Academic = Pick<ReviewData, "points" | "courses" | "rules" | "baseline">;
type Document = Profile["documents"][number];

// The same physical row can appear on more than one transcript. Course codes,
// issuer names and labels alone never identify which upload was selected.
export function linkEvidence(
  data: Academic,
  profile: Profile,
  program: string,
  originals: (Document | undefined)[],
) {
  const rule = profile.programRules.find((r) => r.id === program);
  const release =
    rule &&
    JSON.stringify([rule.cohort ?? "", rule.revision, rule.digest ?? ""]);
  const picks =
    profile.draft.sciencePicks?.filter((p) => p.program === program) ?? [];
  const scienceSources: Record<string, number> = {};
  let unresolvedScience = 0;
  if (picks.length) {
    const selected = new Set<number>();
    const policy = rule?.criteria.find(
      (c) => c.sourceKey === "points-science",
    )?.policy;
    const included =
      policy?.kind === "gpa" && policy.scope === "science"
        ? policy.included.split(/[,;\n]/).map((x) => x.trim().toUpperCase())
        : [];
    const keys = new Set(
      rule?.requirements.flatMap((r, i) =>
        r.kind === "course" &&
        r.due === "application" &&
        !r.conditional &&
        (r.sourceKey?.startsWith("science-") ||
          r.courses
            ?.split(",")
            .some((x) => included.includes(x.trim().toUpperCase())))
          ? [r.sourceKey || "course-" + i]
          : [],
      ),
    );
    for (const p of picks) {
      const s = p.source;
      if (!s) continue;
      const file = originals.findIndex(
        (d) =>
          d &&
          d.target.kind === "school" &&
          "collegeId" in d &&
          d.collegeId === s.collegeId &&
          d.target.fileKey === s.fileKey &&
          d.file?.uploadedAt === s.uploadedAt &&
          d.file.checkedKind === "school" &&
          d.file.nameMatch !== "different" &&
          d.file.reading?.record?.kind !== "schedule",
      );
      const i = data.courses.findIndex((c) =>
        c.sources.some(
          (t) => t.index === file && t.itemKey === "course-" + s.index,
        ),
      );
      if (p.release !== release || !keys.has(p.key) || file < 0 || i < 0) {
        unresolvedScience++;
        continue;
      }
      if (selected.has(i)) {
        unresolvedScience++;
        continue;
      }
      selected.add(i);
      data.courses[i].selectedScienceKey = p.key;
      scienceSources[i] = file;
    }
    data.baseline.science = [...selected];
  }
  const answers = profile.draft.responses?.find((r) => r.program === program);
  const options = rule?.calculation?.groups.flatMap((g) => g.options) ?? [];
  const sources = answers?.sources ?? [];
  const expected = originals.some(
    (d) => d && "awardExpected" in d && d.awardExpected,
  );
  const sections = originals.map((d, i) => {
    const links = new Set<string>();
    if (!d) return [];
    if (d.target.kind === "teas") links.add("points-teas");
    if ("awardExpected" in d && d.awardExpected) links.add("points-degree");
    if ("requirement" in d && d.requirement?.program === program) {
      const k = d.requirement.key;
      links.add(
        options.find((o) => o.id === k)?.factor ??
          (k === "teas-remediation" ? "points-teas" : k),
      );
    }
    for (const o of options) {
      if (!answers?.choices.includes(o.id)) continue;
      const selected = sources.find((s) => s.choice === o.id);
      if (
        d.target.kind === "supplemental" &&
        (!selected || selected.via === "external") &&
        (d.target.label === o.proof ||
          (o.id.startsWith("course-") &&
            d.target.label === courseProof(o.id, o.label)))
      )
        links.add(o.factor);
      if (
        selected?.via === "college" &&
        selected.collegeId &&
        "collegeId" in d &&
        selected.collegeId === d.collegeId &&
        originals.filter(
          (x) => x && "collegeId" in x && x.collegeId === selected.collegeId,
        ).length === 1
      )
        links.add(o.factor);
    }
    for (const row of data.points?.rows ?? []) {
      if (!row.facts.some((f) => f.index === i && f.usage === "basis"))
        continue;
      if (
        d.target.kind === "school" &&
        ((row.key === "points-degree" && expected) ||
          options.some(
            (o) =>
              o.factor === row.key && sources.some((s) => s.choice === o.id),
          ))
      )
        continue;
      links.add(row.key);
    }
    return [...links];
  });
  return { sections, scienceSources, unresolvedScience };
}

export function scoreSelections(
  data: Academic,
  selection: Selection,
  sources: Record<string, number>,
  declined: Set<number>,
  requiredScience: string[] = [],
) {
  for (const k of scopes) {
    const row = data.points?.rows.find(
      (r) => r.key === (k === "science" ? "points-science" : "points-overall"),
    );
    if (!row || data.rules[k]?.calculation !== "range") continue;
    const selected = selection[k].filter((i) => !data.courses[i].manual);
    const v = average(data, k, selected);
    // A selected course can still be awaiting an equivalency check. Neither
    // choosing it on a transcript nor changing another GPA verifies it.
    const incomplete =
      k === "science" &&
      (requiredScience.some(
        (key) =>
          !selected.some(
            (i) =>
              data.courses[i].value !== null &&
              data.courses[i].requirementKeys.includes(key),
          ),
      ) ||
        (requiredScience.length > 0 && v.counted < requiredScience.length));
    const needsCheck = (i: number) => {
      const c = data.courses[i];
      return (
        k === "science" &&
        c.selectedScienceKey !== null &&
        c.value !== null &&
        (!c.requirementKeys.includes(c.selectedScienceKey) ||
          declined.has(sources[i]))
      );
    };
    const unverified = selected.some(needsCheck);
    const score = incomplete || unverified ? null : v.band?.points;
    row.documented = row.projected = score ?? 0;
    row.scored = score != null;
    row.band = score == null ? null : (v.band?.band ?? null);
    row.summary =
      v.value === null
        ? "No eligible grades"
        : v.value.toFixed(2) + " GPA · " + v.counted + " counted";
    row.why = incomplete
      ? "This program requires all qualifying science grades."
      : unverified
        ? "Verify the science course equivalency before awarding points."
        : v.band?.note || "Current program course selection";
    row.formula = null;
    row.facts = selected.flatMap((i) => {
      const c = data.courses[i];
      return c.sources
        .filter(
          (s) =>
            !declined.has(s.index) &&
            (k !== "science" ||
              sources[i] === undefined ||
              sources[i] === s.index),
        )
        .map((s) => ({
          index: s.index,
          search: c.code,
          label: c.code,
          detail: [c.school, c.term, c.grade].join(" · "),
          usage:
            c.value === null || needsCheck(i)
              ? ("review" as const)
              : ("basis" as const),
          page: Number(s.page) || null,
          calculation: null,
        }));
    });
  }
  if (data.points)
    for (const k of ["documented", "projected"] as const) {
      data.points[k] = data.points.rows.reduce((n, r) => n + r[k], 0);
    }
}
