// Only the planning view uses these estimates. Admission decisions, eligibility
// checks and the signed submission keep the published evaluator.
export const sameAttempt = (course, attempt, index) =>
  !!attempt &&
  index === attempt.fileIndex &&
  ["term", "page", "campus", "grade", "units", "code"].every(
    (k) => course[k] === attempt[k],
  );
export function eligibleSelection(record, match, sourceIndex) {
  const course = record.course;
  if (
    !course.grade ||
    course.inProgress ||
    course.units <= 0 ||
    !sameAttempt(course, match?.attempt, sourceIndex)
  )
    return false;
  return (
    !match.lowGradeMatch &&
    (match.status === "met" || match.courseMatched || match.labOnly)
  );
}
const add = (values) =>
  values.reduce((total, value) => total + (value ?? 0), 0);
const unique = (values) => [...new Set(values.filter(Boolean))];
const bounded = (v, max) =>
  Number.isFinite(v) && v >= 0 && v <= max ? v : null;
export function sciencePoints({ policy, rule, requirements, selected, band }) {
  const scale = new Map(
    policy.gradeScale?.map(({ grade, points }) => [grade, points]),
  );
  const keys = policy.scienceKeys ?? requirements.map((r) => r.key);
  const picked = keys.map((key) => selected.find((p) => p.key === key));
  const weighted = rule.weighting !== "equal";
  const posted = picked.filter(
    (p) =>
      p &&
      p.course.units > 0 &&
      !p.course.inProgress &&
      scale.has(p.course.grade),
  );
  const verified = posted.filter((p) => p.verified);
  const weight = (p) =>
    weighted
      ? p.course.units * (p.quarter ? (policy.quarterRatio ?? 2 / 3) : 1)
      : 1;
  const credit = (p) => weight(p) * scale.get(p.course.grade);
  const actualUnits = add(verified.map(weight));
  const complete = keys.length > 0 && verified.length === keys.length;
  const allow = complete || policy.partialScience === true;
  const gpa = actualUnits > 0 ? add(verified.map(credit)) / actualUnits : null;
  const score = (n) =>
    n == null
      ? null
      : bounded(band(rule, String(Math.min(n, 4))).points, rule.max);
  const documented = allow ? score(gpa) : null;
  const missing = keys.length - posted.length;
  // Use the same unit convention as the published guide. Unselected
  // requirements without a unit value get the mean observed science load.
  const units = add(posted.map(weight));
  const assumed = units
    ? add(
        picked.map((p, index) => {
          if (p && posted.includes(p)) return 0;
          if (!weighted) return 1;
          if (p?.course.units > 0) return weight(p);
          return (
            requirements.find((r) => r.key === keys[index])?.units ||
            units / posted.length
          );
        }),
      )
    : 0;
  const projectedGpa =
    units && (!missing || scale.has("A"))
      ? (add(posted.map(credit)) + (missing ? assumed * scale.get("A") : 0)) /
        (units + assumed)
      : null;
  const projected = allow ? score(projectedGpa) : null;
  const needsBandReview =
    allow &&
    ((gpa !== null && documented === null) ||
      (projectedGpa !== null && projected === null));
  const lines = posted.map(
    (p) =>
      p.course.code +
      " · " +
      p.course.grade +
      " · " +
      p.id +
      " p. " +
      p.course.page +
      (p.verified ? "" : " · Review"),
  );
  const note =
    missing && posted.length && allow && scale.has("A")
      ? "Projection assumes A grades for remaining sciences" +
        (weighted ? " using selected or average units" : "") +
        ". Points may change."
      : "";
  return {
    documented,
    projected:
      projected === null ? documented : Math.max(documented ?? 0, projected),
    summary:
      verified.length +
      " of " +
      keys.length +
      " science grades matched" +
      (gpa === null ? "" : " · " + gpa.toFixed(2) + " GPA"),
    explanation: [
      note,
      posted.length > verified.length
        ? "The projection includes student selections awaiting review."
        : "",
      !allow
        ? "The program requires all qualifying sciences before points can be estimated."
        : "",
      needsBandReview
        ? "The college must confirm the point range for this GPA."
        : "",
    ]
      .filter(Boolean)
      .join(" "),
    basis: lines,
    partial: !!note,
    missing,
    needsBandReview,
  };
}
function evidenceTrace(factor, files) {
  return unique(
    (factor?.trace ?? []).flatMap((line) => {
      const source = files[line.fileIndex];
      if (line.usage !== "basis" || !source) return [];
      const label = line.label || line.search;
      const grade = line.detail?.match(
        /(?:^| · )Grade ([A-F][+-]?)(?= · |$)/,
      )?.[1];
      return [
        [label, grade, source.id + (line.page ? " p. " + line.page : "")]
          .filter(Boolean)
          .join(" · "),
      ];
    }),
  );
}
function supplementalBands(factor, files, allowed, external, tally) {
  const bands = factor.row.value.bands;
  const found = new Set();
  for (const trace of factor.trace ?? []) {
    if (
      trace.usage !== "basis" ||
      files[trace.fileIndex]?.row.target.kind !== "school"
    )
      continue;
    const ix = bands.findIndex((b) =>
      trace.detail.split(" · ").includes(b.label),
    );
    if (ix >= 0 && !external.has(bands[ix].label) && allowed(trace))
      found.add(ix);
  }
  return {
    points: found.size ? tally(factor.row.value, [...found]) : 0,
    labels: [...found].map((i) => bands[i].label),
  };
}
export function estimatePackage({
  assessment,
  guide,
  selected,
  requirements,
  items,
  answer,
  files,
  options,
  volunteer,
  estimates,
  band,
  tally,
}) {
  if (!assessment || !estimates?.maximum) return { score: null, scores: [] };
  const policy = guide.catalog.guidance.scoring;
  const external = new Set(
    (answer?.sources ?? [])
      .filter((s) => s.via === "external")
      .map((s) => options.find((o) => o.id === s.choice)?.band),
  );
  const scores = estimates.rows.map((estimate, index) => {
    const factor = assessment.results[index],
      key = factor.row.key,
      rule = factor.row.value;
    const max = rule.max;
    let documented =
      factor.provisional || !estimate.scored
        ? null
        : bounded(estimate.documented, max);
    let projected =
      estimate.scored || estimate.projected
        ? bounded(estimate.projected, max)
        : null;
    let summary = estimate.summary,
      explanation = factor.why,
      basis = evidenceTrace(factor, files);
    const base = { key, title: estimate.title, maximum: max };
    if (
      key === "points-science" &&
      rule.gpaScope === "lifeScience" &&
      requirements.length
    ) {
      return {
        ...base,
        ...sciencePoints({ policy, rule, requirements, selected, band }),
      };
    }
    if (key === "points-overall" && rule.gpaScope === "programRelevant") {
      const counted =
        factor.trace?.filter(
          (line) =>
            line.usage === "basis" && line.search && files[line.fileIndex],
        ) ?? [];
      const waiting = counted.some(
        (line) =>
          line.reviewKey &&
          !assessment.matches.some(
            (m) =>
              m.row.key === line.reviewKey && (m.courseMatched || m.labOnly),
          ),
      );
      if (counted.length && !waiting) documented = bounded(factor.points, max);
      if (waiting) documented = null;
      if (factor.provisional)
        explanation =
          "Based on matched relevant courses. The college must confirm its final course list, repeats and transfer policy.";
    } else if (key === "points-courses") {
      const verified = supplementalBands(
        factor,
        files,
        (line) => {
          const option = options.find(
            (o) =>
              o.factor === key && line.detail.split(" · ").includes(o.band),
          );
          const item = option && items.find((i) => i.option === option.id);
          return (
            !line.reviewKey &&
            (!item ||
              (item.status === "Satisfied" && item.source === line.fileIndex))
          );
        },
        external,
        tally,
      );
      documented = verified.points;
      summary = verified.labels.length
        ? verified.labels.join(", ")
        : "No matching transcript courses";
      explanation =
        "Each eligible transcript course counts once. External certificates require college review.";
      basis = unique(
        (factor.trace ?? [])
          .filter(
            (t) =>
              t.usage === "basis" &&
              verified.labels.some((label) =>
                t.detail.split(" · ").includes(label),
              ) &&
              files[t.fileIndex],
          )
          .map(
            (t) =>
              t.label +
              " · " +
              files[t.fileIndex].id +
              (t.page ? " p. " + t.page : ""),
          ),
      );
    } else if (key === "points-degree") {
      if (
        !factor.trace?.some(
          (t) =>
            t.usage === "basis" &&
            files[t.fileIndex]?.row.target.kind === "school" &&
            t.section === "awards",
        )
      ) {
        documented = null;
        basis = [];
        summary = projected
          ? "Award verification pending"
          : "No qualifying award identified";
      }
    } else if (key === "points-teas") {
      if (
        !assessment.exam ||
        !items.some((i) => i.target === "teas" && i.status === "Satisfied")
      )
        documented = projected = null;
    } else if (key === "points-hours") {
      documented = null;
      const hours = answer?.hours;
      projected =
        volunteer && Number.isFinite(hours) && hours > 0 && !volunteer.message
          ? bounded(band(rule, String(hours)).points, max)
          : null;
      summary =
        volunteer?.message ??
        (hours ? hours + " hours reported" : "No hours reported");
      explanation =
        "The college verifies service dates, sites and total hours.";
    } else if (
      options.some(
        (o) =>
          o.factor === key &&
          items.some(
            (item) => item.option === o.id && item.status !== "Satisfied",
          ),
      )
    ) {
      documented = null;
    }
    if (
      !["points-science", "points-overall", "points-teas"].includes(key) &&
      !options.some((o) => o.factor === key) &&
      !documented &&
      !projected
    ) {
      return {
        ...base,
        documented: 0,
        projected: 0,
        summary: "No credit claimed",
        basis: [],
      };
    }
    if (documented !== null) projected = Math.max(projected ?? 0, documented);
    return { ...base, documented, projected, summary, explanation, basis };
  });
  const total = (field) =>
    Math.min(
      estimates.maximum,
      Math.round(100 * add(scores.map((s) => s[field]))) / 100,
    );
  return {
    scores,
    score: {
      maximum: estimates.maximum,
      documented: total("documented"),
      projected: total("projected"),
      partial: scores.some((s) => s.partial),
    },
  };
}
