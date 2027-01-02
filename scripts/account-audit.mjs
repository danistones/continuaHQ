// A one-off Convex CLI read-only query, usable before the new indexes exist.
// Join pages in memory with per-run digests. Never export rows, handles or filenames.
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const relationships = {
  users: [],
  students: ["userId"],
  studentEmails: ["studentId"],
  transcripts: ["studentId"],
  teasTranscripts: ["studentId"],
  supplementalDocuments: ["studentId"],
  courseSyllabi: ["studentId"],
  recordCourses: ["studentId"],
  recordHistory: ["studentId", "actorId"],
  recordShares: ["studentId", "programId"],
  revokedGrants: ["studentId"],
  collegeInterests: ["studentId"],
  applicationProgress: ["studentId", "programId", "enrollmentBy"],
  applicationPackets: ["progressId", "studentId", "programId", "cohortId"],
  applicationFiles: ["progressId"],
  applicationAcademics: ["progressId"],
  courseEquivalencies: ["programId","member"],
  applicantReviews: ["share", "member"],
  applicantDownloads: ["shareId", "progressId", "member", "programId"],
  programAttendance: [
    "studentId",
    "programId",
    "sessionId",
    "interestProgramId",
    "interestCohortId",
  ],
  pendingAttendance: ["sessionId", "programId"],
  attendanceChallenges: [],
  infoSessions: ["programId", "testCohortId", "pathwayIds"],
  staffInvitations: ["member", "programId", "institutionId", "pathwayIds"],
  programMemberships: ["programId", "userId", "groupProgramId"],
  collegeBrands: ["institutionId"],
  sessionExports: ["programId", "sessionId", "actor"],
  staffEvents: ["actor", "member", "programId"],
  programChecks: ["owner", "programId"],
  programs: ["institutionId"],
  institutions: [],
  programCohorts: ["editor", "programId"],
  programRuleVersions: ["actor", "programId"],
  rubricDrafts: ["editor", "programId"],
  readerUsage: [],
  deletionRequests: ["userId"],
  deletionTasks: [],
  _storage: [],
};
// Config, public reference data and aggregate import settings have no account links.
export const independent = [
  "testerEvents",
  "readerImport",
  "readerPricing",
  "ownerAccess",
  "pdfUploadStatus",
  "collegeDirectory",
  "programGuides",
  "guideCatalogs",
];

// Self-contained because the CLI evaluates this in a sandbox. One pagination per query.
export async function auditPage(ctx, { table, fields, salt, cursor, asOf }) {
  const query =
    table === "_storage" ? ctx.db.system.query(table) : ctx.db.query(table);
  const result = await query
    .filter((q) => q.lte(q.field("_creationTime"), asOf))
    .paginate({ cursor, numItems: 150, maximumBytesRead: 3500000 });
  const tag = async (id) => {
    if (!id) return null;
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(salt + ":" + id),
    );
    return btoa(String.fromCharCode(...new Uint8Array(hash)));
  };
  const rows = [];
  for (const row of result.page) {
    const refs = [];
    for (const key of fields) {
      for (const value of [row[key]].flat()) {
        if (
          value &&
          value !== "owner" &&
          !(table === "sessionExports" && key === "actor" && value === "admin")
        )
          refs.push([key, await tag(value)]);
      }
    }
    const flags = [];
    if (table === "users") {
      if (row.status === "pending_deletion") flags.push("accessClosed");
      if (row.role === "student" && row.status === "active")
        flags.push("expectsProfile");
    }
    if (["students", "programMemberships"].includes(table) && !row.userId)
      flags.push(row.retiredAt ? "retained" : "missingOwner");
    if (table === "applicantDownloads" && !row.shareId && !row.progressId)
      flags.push("missingSource");
    if (
      table === "applicationProgress" &&
      (row.status !== "Draft" || row.submittedAt != null)
    )
      flags.push("expectsPacket");
    if (table === "readerUsage" && row.cleanupFailed)
      flags.push("cleanupFailureRecorded");
    if (table === "deletionTasks" && row.state === "review")
      flags.push("providerReview");
    if (table === "deletionRequests" && row.state === "review")
      flags.push("requiresReview");
    if (table === "attendanceChallenges" && row.createdAt + 600000 < asOf)
      flags.push("expired");
    const files = [
      ...new Set(
        (table === "collegeBrands"
          ? [
              row.photo,
              row.logo,
              ...(row.photos ?? []).map((photo) => photo.file),
            ]
          : [row.file?.storageId, row.storageId]
        ).filter(Boolean),
      ),
    ];
    if (files.length > 1 && table !== "collegeBrands")
      flags.push("conflictingFileIds");
    rows.push({
      id: await tag(row._id),
      refs,
      flags,
      age: Math.max(0, Math.floor((asOf - row._creationTime) / 86400000)),
      bytes: table === "_storage" ? row.size : 0,
      files: await Promise.all(files.map(tag)),
      former: table === "revokedGrants" ? await tag(row.shareId) : null,
    });
  }
  return { rows, cursor: result.isDone ? null : result.continueCursor };
}

export function summarize(pages) {
  const ids = new Map(),
    shared = new Set(),
    byFile = new Map(),
    profiles = new Map(),
    packets = new Set();
  const totals = {},
    issues = {},
    inventory = {
      objects: 0,
      bytes: 0,
      unreferenced: 0,
      unreferencedBytes: 0,
      recentUnreferenced: 0,
      oldestUnreferencedDays: 0,
      detachedOnly: 0,
      detachedOnlyBytes: 0,
      missingFiles: 0,
      sharedObjects: 0,
      retainedAnchors: 0,
    };
  const issue = (name, age) => {
    const item = (issues[name] ??= { count: 0, oldestDays: 0 });
    item.count++;
    item.oldestDays = Math.max(age, item.oldestDays);
  };
  for (const [table, rows] of Object.entries(pages)) {
    totals[table] = rows.length;
    for (const row of rows) {
      ids.set(row.id, row);
      if (row.former) shared.add(row.former);
      for (const file of row.files)
        byFile.set(file, (byFile.get(file) ?? 0) + 1);
      for (const [key, ref] of row.refs) {
        if (table === "students" && key === "userId")
          profiles.set(ref, (profiles.get(ref) ?? 0) + 1);
        if (table === "applicationPackets" && key === "progressId")
          packets.add(ref);
      }
    }
  }
  const protectedFiles = new Set();
  const parent = (row, key) =>
    ids.get(row?.refs.find(([field]) => field === key)?.[1]);
  for (const [table, rows] of Object.entries(pages))
    for (const row of rows) {
      if (!row.files.length) continue;
      // A submitted file always requires review, even when its links are broken.
      const student = parent(row, "studentId");
      if (
        table === "collegeBrands" ||
        table === "applicationFiles" ||
        parent(student, "userId") ||
        student?.flags.includes("retained")
      )
        for (const id of row.files) protectedFiles.add(id);
    }
  for (const [table, rows] of Object.entries(pages)) {
    for (const { id, refs, files, age, bytes, flags } of rows) {
      for (const [key, ref] of refs) {
        if (
          ids.has(ref) ||
          (["share", "shareId"].includes(key) && shared.has(ref))
        )
          continue;
        issue(table + "." + key, age);
      }
      for (const flag of flags) {
        if (flag === "retained") inventory.retainedAnchors++;
        else if (flag === "expectsProfile") {
          if (profiles.get(id) !== 1) issue("users.profileCount", age);
        } else if (flag === "expectsPacket") {
          if (!packets.has(id)) issue("applicationProgress.noPacket", age);
        } else issue(table + "." + flag, age);
      }
      if (table === "applicationPackets") {
        const progress = ids.get(refs.find(([k]) => k === "progressId")?.[1]);
        if (
          progress &&
          refs.some(
            ([k, v]) =>
              ["studentId", "programId"].includes(k) &&
              !progress.refs.some(([key, value]) => key === k && value === v),
          )
        )
          issue("applicationPackets.wrongParent", age);
      }
      for (const file of files)
        if (!ids.has(file)) issue(table + ".missingFile", age);
      if (table !== "_storage") continue;
      inventory.objects++;
      inventory.bytes += bytes;
      if (!byFile.has(id)) {
        inventory.unreferenced++;
        inventory.unreferencedBytes += bytes;
        if (!age) inventory.recentUnreferenced++;
        inventory.oldestUnreferencedDays = Math.max(
          age,
          inventory.oldestUnreferencedDays,
        );
      } else {
        if (byFile.get(id) > 1) inventory.sharedObjects++;
        if (!protectedFiles.has(id)) {
          inventory.detachedOnly++;
          inventory.detachedOnlyBytes += bytes;
        }
      }
    }
  }
  for (const key of byFile.keys()) if (!ids.has(key)) inventory.missingFiles++;
  return { totals, inventory, issues };
}
export async function audit(run) {
  const salt = randomUUID(),
    asOf = Date.now(),
    pages = {};
  for (const [table, fields] of Object.entries(relationships)) {
    pages[table] = [];
    let cursor = null;
    do {
      const result = await run({ table, fields, salt, asOf, cursor });
      if (
        !Array.isArray(result.rows) ||
        (result.cursor && cursor === result.cursor)
      )
        throw Error("Incomplete scan.");
      pages[table].push(...result.rows);
      cursor = result.cursor;
    } while (cursor);
  }
  return { asOf: new Date(asOf).toISOString(), ...summarize(pages) };
}

const targets = {
  development: [
    "dev",
    "abundant-crocodile-963",
    "https://known-platypus-9562.clerk.accounts.dev",
  ],
  production: ["prod", "kindred-shark-107", "https://clerk.continua.sh"],
};
function operator(target) {
  const [type, name, issuer] = targets[target];
  function cli(...args) {
    const reply = spawnSync(
      process.execPath,
      ["node_modules/convex/bin/main.js", ...args, "--deployment", name],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          CI: "1",
          VERCEL: "0",
          CONVEX_DEPLOYMENT: type + ":" + name,
        },
        timeout: 90000,
        maxBuffer: 12 * 1024 * 1024,
      },
    );
    if (reply.status !== 0)
      throw Error(
        target + " read failed. Check Convex login and deployment access.",
      );
    return reply.stdout.trim();
  }
  const scope =
    "process.env.CONVEX_CLOUD_URL === " +
    JSON.stringify("https://" + name + ".convex.cloud") +
    " && process.env.CLERK_JWT_ISSUER_DOMAIN === " +
    JSON.stringify(issuer);
  if (cli("run", "--inline-query", scope) !== "true")
    throw Error("Deployment mismatch.");
  return (input) => {
    const source =
      "if (!(" +
      scope +
      ")) throw Error();\nreturn await (" +
      auditPage.toString() +
      ")(ctx," +
      JSON.stringify(input) +
      ");";
    try {
      return JSON.parse(cli("run", "--inline-query", source));
    } catch {
      throw Error("Read failed for " + input.table + ". No partial report.");
    }
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.chdir(fileURLToPath(new URL("../", import.meta.url)));
  if (
    process.argv.length !== 3 ||
    !["both", ...Object.keys(targets)].includes(process.argv[2])
  )
    throw Error("Choose development, production or both.");
  if (
    [".env", ".env.local"].some(existsSync) ||
    Object.keys(process.env).some(
      (k) => k.startsWith("CONVEX_") && process.env[k],
    )
  )
    throw Error("Run from a clean checkout without Convex overrides.");
  for (const target of process.argv[2] === "both"
    ? Object.keys(targets)
    : [process.argv[2]]) {
    try {
      console.log(
        JSON.stringify({ target, ...(await audit(operator(target))) }, null, 2),
      );
    } catch (error) {
      console.error(
        target,
        error.message.startsWith("Read failed for ")
          ? error.message
          : "Unable to verify access or complete scan. Check Convex login and target.",
      );
      process.exitCode = 1;
    }
  }
}
