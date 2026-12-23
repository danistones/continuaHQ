// This operator tool uses an ephemeral Convex instance. No deployment credentials.
import { convexTest } from "convex-test";
import { createHash } from "node:crypto";
import schema, { catalogTables } from "./tables.ts";
import { decisions, ofKind } from "./model.ts";
export function localDatabase() {
  return convexTest(schema, {
    "../convex/_generated/server.js": () =>
      import("../convex/_generated/server.js"),
  });
}
function validDate(value) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
function validate(path) {
  new Intl.DateTimeFormat("en-US", { timeZone: path.zone });
  const keys = new Set();
  for (const e of path.entries) {
    if (!e.key.trim() || keys.has(e.key) || !e.evidence.length)
      throw Error("Missing reference or duplicate entry");
    keys.add(e.key);
    const v = e.value;
    if (
      v.kind === "window" &&
      (!path.cohort ||
        !validDate(v.opensOn) ||
        !validDate(v.closesOn) ||
        v.opensOn > v.closesOn)
    )
      throw Error("Invalid cycle");
    if (
      v.kind === "session" &&
      (!validDate(v.date) ||
        ![v.starts, v.ends].every((x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)) ||
        v.starts >= v.ends)
    )
      throw Error("Invalid session");
    if (
      v.kind === "factor" &&
      (!v.bands.length ||
        !(v.max > 0) ||
        v.bands.some(
          (b) =>
            !(b.points >= 0 && b.points <= v.max) ||
            (b.low !== undefined && b.high !== undefined && b.low > b.high),
        ))
    )
      throw Error("Invalid scoring band");
    if (
      v.kind === "course" &&
      (!v.options.length || (v.rule === "area" && !v.area))
    )
      throw Error("Missing course options");
  }
  const courseKeys = new Set(ofKind(path, "course").map((c) => c.key));
  for (const { value: v } of path.entries) {
    if (v.gpaScope || v.gpaCourseKeys) {
      const list = v.gpaCourseKeys;
      if (
        !(
          (v.kind === "condition" && v.category === "gpa") ||
          (v.kind === "factor" && v.unit === "GPA")
        ) ||
        (v.gpaScope === "explicit" && !list?.length) ||
        (list &&
          (!["explicit", "programRelevant"].includes(v.gpaScope) ||
            !list.length ||
            new Set(list).size !== list.length ||
            list.some((key) => !courseKeys.has(key))))
      )
        throw Error("Invalid GPA scope or course list");
    }
  }
  const plans = ofKind(path, "selection"),
    factors = ofKind(path, "factor");
  if (plans.length > 1) throw Error("Conflicting selection methods");
  const plan = plans[0]?.value;
  if (
    plan?.method === "lottery" &&
    (factors.length || plan.maxPoints !== undefined)
  )
    throw Error("A pure lottery cannot award points");
  if (
    plan?.method === "hybrid" &&
    new Set(plan.stages.map((s) => s.method)).size < 2
  )
    throw Error("Hybrid selection needs multiple stages");
  if (plan?.method === "points" && !plan.maxPoints)
    throw Error("Missing points maximum");
  if (
    plan?.maxPoints &&
    plan.maxPoints !== factors.reduce((n, e) => n + e.value.max, 0) &&
    !path.gaps.length
  )
    throw Error("Rubric maximum mismatch");
  if (!plan && !path.gaps.length) throw Error("Selection missing");
}
export function revisionDigest(program, p, sources) {
  const pins = [
    ...new Set(p.entries.flatMap((e) => e.evidence.map((r) => r.source))),
  ]
    .sort()
    .map((key) => {
      const s = sources.find((x) => x.key === key);
      if (!s || s.state !== "Captured" || !s.hash || !s.rawHash)
        throw Error("Unusable evidence");
      // Ignore only irrelevant raw HTML churn. The exact raw file is pinned on first insert.
      return [key, s.url, s.hash];
    });
  const { digest, ...path } = p;
  const { paths, ...identity } = program;
  return createHash("sha256")
    .update(JSON.stringify([identity, path, pins]))
    .digest("hex");
}
export async function stage(review, log = null, t = localDatabase()) {
  const { program, sources } = review;
  if (new Set(program.paths.map((p) => p.code)).size !== program.paths.length)
    throw Error("Duplicate pathway");
  if (
    new Set(sources.map((s) => s.key)).size !== sources.length ||
    new Set(sources.map((s) => s.url)).size !== sources.length
  )
    throw Error("Duplicate source");
  for (const path of program.paths) {
    validate(path);
    path.digest = revisionDigest(program, path, sources);
  }
  const reviewed = log && program.paths.find((p) => p.digest === log.digest);
  if (log && !reviewed) throw Error("Wrong or stale review packet");
  if (log) decisions(reviewed, log);
  return await t.run(async ({ db }) => {
    async function ensure(table, index, keys, values) {
      const row = await db
        .query(table)
        .withIndex(index, (q) =>
          Object.entries(keys).reduce((acc, [k, v]) => acc.eq(k, v), q),
        )
        .unique();
      return row ? row._id : db.insert(table, { ...keys, ...values });
    }
    const institutionId = await ensure(
      "institutions",
      "by_code",
      { code: program.schoolCode },
      { name: program.school, active: false },
    );
    const programId = await ensure(
      "programs",
      "by_institution_code",
      { institutionId, code: program.programCode },
      { name: program.program, active: false },
    );
    const versions = new Map();
    for (const s of sources) {
      if (s.state === "Missing" || s.state === "Changed") continue;
      const use =
        s.state === "Archived"
          ? "archive"
          : s.state === "Context"
            ? "context"
            : "candidate";
      const sourceId = await ensure(
        "programSources",
        "by_program_url",
        { programId, url: s.url },
        { title: s.title, kind: s.kind, use },
      );
      const versionId = await ensure(
        "sourceVersions",
        "by_source_hash",
        { sourceId, rawHash: s.rawHash },
        { capturedAt: Date.parse(s.capturedAt), textHash: s.hash },
      );
      if (use === "candidate") versions.set(s.key, versionId);
    }
    for (const path of program.paths) {
      const pathwayId = await ensure(
        "programPathways",
        "by_program_code",
        { programId, code: path.code },
        { name: path.name, credential: path.credential },
      );
      const cycleId = path.cohort
        ? await ensure(
            "admissionCycles",
            "by_pathway_cohort",
            { pathwayId, cohort: path.cohort },
            { timeZone: path.zone },
          )
        : undefined;
      const prior = await db
        .query("programRevisions")
        .withIndex("by_scope", (q) =>
          q.eq("pathwayId", pathwayId).eq("cycleId", cycleId),
        )
        .order("desc")
        .first();
      const revisionId = await ensure(
        "programRevisions",
        "by_pathway_digest",
        { pathwayId, digest: path.digest },
        {
          cycleId,
          capturedAt: Date.now(),
          previousId: prior?._id,
          gaps: path.gaps,
        },
      );
      for (const { evidence, ...item } of path.entries) {
        const refs = evidence.map(({ source, locator }) => {
          if (!locator.trim() || !versions.has(source))
            throw Error("Unusable evidence");
          return { versionId: versions.get(source), locator };
        });
        if (new Set(refs.map((r) => JSON.stringify(r))).size !== refs.length)
          throw Error("Duplicate reference");
        const entryId = await ensure(
          "programEntries",
          "by_revision_key",
          { revisionId, key: item.key },
          { ...item, evidence: refs },
        );
        if (path === reviewed) {
          for (const action of log.history.filter((x) => x.key === item.key)) {
            // Explicit local replay under a synthetic operator. No hosted access or school role.
            const reviewerId = await ensure(
              "users",
              "by_token",
              { tokenIdentifier: "local:review-fixture" },
              {
                clerkUserId: "local-fixture",
                role: "staff",
                status: "active",
                createdAt: Date.now(),
                updatedAt: Date.now(),
              },
            );
            const id = await ensure(
              "entryReviews",
              "by_entry_stage",
              { entryId, stage: "founder", reviewedAt: action.at },
              { decision: action.decision, note: action.note, reviewerId },
            );
            const saved = await db.get(id);
            if (
              saved.note !== action.note ||
              saved.decision !== action.decision
            )
              throw Error("Conflicting review history");
          }
        }
      }
    }
    return Object.fromEntries(
      await Promise.all(
        ["institutions", "programs", ...Object.keys(catalogTables)].map(
          async (k) => [k, (await db.query(k).collect()).length],
        ),
      ),
    );
  });
}

// Resolve Convex IDs at the catalog boundary. No student files or selections
// are read by this query. Invalid evidence or conflicting decisions stay open.
export async function readArticulations(t, program, path) {
  return t.run(async ({ db }) => {
    const home = await db
      .query("institutions")
      .withIndex("by_code", (q) => q.eq("code", program.schoolCode))
      .unique();
    if (!home) return [];
    const prog = await db
      .query("programs")
      .withIndex("by_institution_code", (q) =>
        q.eq("institutionId", home._id).eq("code", program.programCode),
      )
      .unique();
    if (!prog) return [];
    const track = await db
      .query("programPathways")
      .withIndex("by_program_code", (q) =>
        q.eq("programId", prog._id).eq("code", path.code),
      )
      .unique();
    if (!track) return [];
    const rev = await db
      .query("programRevisions")
      .withIndex("by_pathway_digest", (q) =>
        q.eq("pathwayId", track._id).eq("digest", path.digest),
      )
      .unique();
    if (!rev) return [];
    const rules = [];
    const rows = await db
      .query("programEntries")
      .withIndex("by_revision_key", (q) => q.eq("revisionId", rev._id))
      .collect();
    for (const entry of rows.filter((e) => e.value.kind === "course")) {
      const matches = await db
        .query("courseArticulations")
        .withIndex("by_requirement_school", (q) => q.eq("entryId", entry._id))
        .collect();
      for (const rule of matches) {
        const campus = await db.get(rule.fromInstitutionId);
        if (!campus) continue;
        const refs = [];
        for (const ref of rule.evidence) {
          const version = await db.get(ref.versionId);
          const source = version && (await db.get(version.sourceId));
          if (
            source?.programId === prog._id &&
            source.use === "candidate" &&
            ref.locator.trim()
          ) {
            refs.push(source.title + " · " + ref.locator);
          }
        }
        rules.push({
          revision: path.digest,
          requirement: entry.key,
          institution: campus.code,
          fromCodes: rule.fromCodes,
          catalogYear: rule.catalogYear,
          validThrough: rule.validThrough,
          decision: rule.decision,
          evidence: refs.length === rule.evidence.length ? refs : [],
        });
      }
    }
    return rules;
  });
}
