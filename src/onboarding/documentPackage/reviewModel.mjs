export const reviewSteps = [
  "personal-information",
  "colleges",
  "pathways",
  "documents",
];
export const sections = [
  "Personal information",
  "Colleges & pathways",
  "Preliminary points",
];

const stable = (value) =>
  JSON.stringify(value, (_, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.keys(item)
            .sort()
            .map((k) => [k, item[k]]),
        )
      : item,
  );
const asSet = (values = []) => values.map(stable).sort();
const normalizeChoices = (values = []) =>
  asSet(
    values.map(({ choices, sources, ...rest }) => ({
      ...rest,
      choices: asSet(choices),
      sources: asSet(sources),
    })),
  );

export function applicationPeriod(plan) {
  const term = plan.cohort || plan.window?.name;
  const window =
    plan.cohorts?.find((c) => c.name === term) ??
    (plan.window?.name === term ? plan.window : undefined);
  function date(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    const d = new Date(value + "T00:00:00Z");
    if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value) return;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  const open = date(window?.opens),
    close = date(window?.closes);
  return {
    term,
    dates:
      close && open && window.opens <= window.closes
        ? open + " – " + close
        : close
          ? "Due " + close
          : undefined,
  };
}

// Revisions also change on a no-op save. Confirm exactly what the student saw.
// Keep row indices within a transcript ordered, but ignore selection/list order.
export function sectionContents(profile, plans, results) {
  const d = profile.draft;
  const personal = [
    "firstName",
    "lastName",
    "preferredFirstName",
    "dateOfBirth",
    "phone",
    "mailing",
    "physical",
    "contactConsent",
    "documentConsent",
  ].map((k) => d[k] ?? "");
  const choices = [asSet(d.schools), asSet(d.pathways), asSet(d.cohorts)];
  const programs = asSet(
    plans.map((p) => [p.id, p.college, p.name, applicationPeriod(p)]),
  );
  const versions = asSet(
    plans.map((p) => [
      p.id,
      p.cohort,
      p.digest,
      profile.programRules.find((r) => r.id === p.id)?.revision,
    ]),
  );
  const sources = asSet(
    profile.documents.map(({ collegeId, target, file, requirement }) => [
      collegeId,
      target,
      requirement,
      file?.uploadedAt,
      file?.checkedKind,
      file?.nameMatch,
    ]),
  );
  return [
    stable([profile.email, personal, asSet(d.otherNames)]),
    stable([choices, programs, asSet(d.bsnInterests)]),
    stable([
      choices,
      versions,
      sources,
      asSet(d.sciencePicks),
      normalizeChoices(d.responses),
      asSet(
        results.map(({ id, score, scores }) => [
          id,
          score,
          scores.map((row) => [
            row.key,
            row.title,
            row.documented,
            row.projected,
            row.maximum,
            row.basis,
          ]),
        ]),
      ),
    ]),
  ];
}

export async function signatures(account, sections) {
  const hash = async (value) => {
    const bytes = await globalThis.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(value),
    );
    return Array.from(new Uint8Array(bytes), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
  };
  const namespace = await hash("continua.review.v1/" + account);
  return {
    key: "continua.review." + namespace,
    values: await Promise.all(
      sections.map((section, i) => hash(namespace + "." + i + "." + section)),
    ),
  };
}
export const confirmedFor = (saved, values) =>
  values.map((v, i) => !!v && Array.isArray(saved) && saved[i] === v);

export function comparisonRows(results) {
  const groups = new Map();
  for (const { id, scores } of results)
    for (const line of scores) {
      const key = JSON.stringify([line.key, line.title]);
      if (!groups.has(key))
        groups.set(key, { key, title: line.title, byProgram: new Map() });
      groups.get(key).byProgram.set(id, line);
    }
  return Array.from(groups.values());
}

// Revisit is a server checkpoint. Advance in order, retaining every validation
// and revision check. Hold the editor until the destination has been saved.
export async function returnToReview(step, needsPathway, advance) {
  const start = reviewSteps.indexOf(step);
  if (start < 0) throw Error("Unknown edit step");
  if (step === "personal-information") {
    await advance("draft");
    return "review";
  }
  for (const current of reviewSteps.slice(start)) {
    await advance("next");
    if (current === "colleges" && needsPathway) return "pathways";
  }
  return "review";
}
