import { build } from "esbuild";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const digest = (s) => createHash("sha256").update(s).digest("hex");
const buildSource = async (options) =>
  (
    await build({
      platform: "browser",
      target: "es2022",
      format: "esm",
      bundle: true,
      write: false,
      minify: true,
      legalComments: "inline",
      ...options,
    })
  ).outputFiles[0].text;
const annotations = [
  "highlight",
  "deleteAnnotation",
  "cancelDelete",
  "deleted",
  "redacted",
];
const indexes = ["by_determination", "by_scope", "by_document"];
const exportSet = {
  onboarding: ["currentStudent", "profileFor"],
  records: ["authorized", "recordFor", "sharedSources", "studentName"],
  portals: ["requireProgram"],
  applications: ["authorizedPacket", "receipt"],
  programRelease: ["planningProgram", "publishedProgram"],
};
export async function patchApplicant(modules) {
  const mod = (name) => {
    const result = modules.find((m) => m.path === name + ".js");
    assert(
      result && result.environment === "isolate",
      "Missing hosted " + name,
    );
    return result;
  };
  for (const [file, names] of Object.entries(exportSet)) {
    const exports = mod(file).source.split("export {").pop();
    for (const name of names)
      assert(
        new RegExp("\\b" + name + "\\b").test(exports),
        "Check installed " + file + " hooks",
      );
  }
  const staff = mod("staff"),
    review = mod("applicantReview"),
    schema = mod("schema");
  mod("pdfMonitor");
  // Validate the existing hosted draft before its normalizer can discard duplicate selections.
  const draft = mod("_deps/L47RL2YI");
  if (!draft.source.includes("Check the selected science courses.")) {
    assert.equal(
      digest(draft.source),
      "4f869721754c5268a1edc7b87f489ef122a6825d34c0677a4705ce0bdd898c33",
      "Review the current onboarding draft validator",
    );
    const anchor = "    let c = a.completedAt !== void 0;";
    assert.equal(draft.source.split(anchor).length, 2);
    draft.source = draft.source.replace(
      anchor,
      `    if(e.sciencePicks && (e.sciencePicks.length>128 || new Set(e.sciencePicks.map(p=>JSON.stringify([p.program,p.key]))).size!==e.sciencePicks.length || e.sciencePicks.some(p=>p.key.length>180 || p.program.length>180 || p.release.length>512 || (p.source&&(!Number.isSafeInteger(p.source.index)||p.source.index<0||!Number.isSafeInteger(p.source.uploadedAt)))))) throw new w("Check the selected science courses.");
` + anchor,
    );
    delete draft.sourceMap;
  }
  assert(
    schema.source.includes("sciencePicks:") &&
      schema.source.includes("pdfUploadStatus:"),
    "Check installed onboarding and PDF health",
  );
  const compiled = await buildSource({
    entryPoints: ["convex/applicantReview.ts"],
    plugins: [
      {
        name: "installed-services",
        setup(b) {
          b.onResolve(
            {
              filter:
                /^\.\/(onboarding|records|portals|applications|programRelease)\.ts$/,
            },
            (args) =>
              args.importer.endsWith("/convex/applicantReview.ts")
                ? { external: true, path: args.path.replace(/\.ts$/, ".js") }
                : null,
          );
        },
      },
    ],
  });
  if (review.source !== compiled) {
    assert(
      [
        "aa80bb539132c04fa5eda28c9433bbd223ffd1dd274d14262be8daf532c22469",
        "aa88965e6072797a5b84278779633958e418437c7bdd4db555aa087c086fdcfa",
        "a54ed97d109b8043749ee047560111dbaec3999c8c5446dce84b68d01a50107e",
        "293e771cbb3a576a215413b9e45668d19dde3269b2eb46c6fc0dd53beaefb023",
        "728f4ca9a9b68f0f57c8b817fe3531f321297c6d4897b26e3dd7c6642b851c0a",
      ].includes(digest(review.source)),
      "Review the current applicant module before publishing",
    );
    review.source = compiled;
    delete review.sourceMap;
  }
  // Keep all hosted roster guards, queries, and enrollment actions. Only replace
  // the unsigned estimate with the program evaluation used by the profile.
  if (!staff.source.includes("continuaApplicantEvaluation")) {
    assert(
      [
        "0aa35c41926217069ce9752f40d85ff56f410c63aee02c0aa969e413d60c5806",
        "a368c3c9eff0a7de8a308f9180a21b23184560992d26f48cda9d6c91c5ed43c4",
      ].includes(digest(staff.source)),
      "Review the current staff module before publishing",
    );
    const a = staff.source.indexOf("async function Ye(e, t, o)"),
      b = staff.source.indexOf('I(Ye, "estimate");');
    const old = "await g(G.pathway, l, _)";
    assert(
      a > 0 && b > a && staff.source.split(old).length === 2,
      "Unexpected staff lookup",
    );
    staff.source =
      staff.source.slice(0, a) +
      `import {sharedEvaluation as continuaApplicantEvaluation} from "./applicantReview.js";
async function Ye(ctx,student,grant,cohort,planning,canReview,release){
 if(!release?.guide?.guidance.scoring)return {score:null,reason:"No rubric"};
 const {points,files}=await continuaApplicantEvaluation(ctx,student,grant,cohort??"",planning,canReview?"counts":false,release);
 const outstandingNotes=files.reduce((total,f)=>total+(f.notes?.filter(n=>!n.resolved).length??0),0);
 if(!points)return {outstandingNotes,score:null,reason:files.length?"Check evidence":"No evidence"};
 const {documented,projected,maximum}=points;
 return {outstandingNotes,score:{documented,projected,maximum},reason:""};
}
` +
      staff.source.slice(b).replace(old, "G,l,_,ae," + old);
    delete staff.sourceMap;
  }
  if (!schema.source.includes("courseEquivalencies:")) {
    const additions = await buildSource({
      stdin: {
        contents:
          'export {equivalencyTable,determination} from "./convex/courseDeterminations.ts"; export {filePurpose,documentEvent} from "./convex/profileEvent.ts";',
        resolveDir: process.cwd(),
      },
      format: "iife",
      globalName: "continuaReviewFields",
    });
    function replace(a, b) {
      assert.equal(
        schema.source.split(a).length,
        2,
        "Unexpected hosted review schema",
      );
      schema.source = schema.source.replace(a, () => b);
    }
    replace(
      "  applicantReviews: a({",
      "  courseEquivalencies: continuaReviewFields.equivalencyTable,\n  applicantReviews: a({\n    determination: e.optional(continuaReviewFields.determination),\n    document: e.optional(continuaReviewFields.documentEvent),",
    );
    replace(
      '}).index("by_record", ["share", "row", "cohort", "revision"])',
      '}).index("by_determination",["share","cohort","version","determination.index","revision"]).index("by_scope",["share","cohort","revision"]).index("by_document",["share","cohort","document.key","revision"]).index("by_record", ["share", "row", "cohort", "revision"])',
    );
    replace(
      "  applicantDownloads: a({",
      "  applicantDownloads: a({\n    purpose: e.optional(continuaReviewFields.filePurpose),",
    );
    schema.source = additions + schema.source;
    delete schema.sourceMap;
  }
  // An installed review schema already contains the other private note events.
  // Extend just its existing action union without recompiling unrelated tables.
  if (!schema.source.includes('"removeHighlight"')) {
    const previous =
      /([\w$]+)\.literal\("reopenNote"\),\1\.literal\("approve"\)/g;
    assert.equal(
      schema.source.match(previous)?.length,
      1,
      "Unexpected note action validator",
    );
    schema.source = schema.source.replace(previous, (_, v) =>
      ["reopenNote", "removeHighlight", "restoreHighlight", "approve"]
        .map((a) => v + '.literal("' + a + '")')
        .join(","),
    );
    delete schema.sourceMap;
  }
  if (!schema.source.includes('"resizeHighlight"')) {
    const anchor =
      /([\w$]+)\.literal\("restoreHighlight"\),\1\.literal\("approve"\)/g;
    assert.equal(
      schema.source.match(anchor)?.length,
      1,
      "Unexpected highlight validator",
    );
    schema.source = schema.source.replace(anchor, (_, v) =>
      ["restoreHighlight", "resizeHighlight", "approve"]
        .map((a) => v + '.literal("' + a + '")')
        .join(","),
    );
    delete schema.sourceMap;
  }
  if (!schema.source.includes('"deleteAnnotation"')) {
    const anchor =
      /([\w$]+)\.literal\("resizeHighlight"\),\1\.literal\("approve"\)/g;
    assert.equal(
      schema.source.match(anchor)?.length,
      1,
      "Unexpected highlight validator",
    );
    schema.source = schema.source.replace(anchor, (_, v) =>
      ["resizeHighlight", ...annotations, "approve"]
        .map((a) => v + '.literal("' + a + '")')
        .join(","),
    );
    delete schema.sourceMap;
  }
  assert(
    schema.source.includes('"restoreHighlight"') &&
      schema.source.includes("continuaReviewFields") &&
      staff.source.includes("continuaApplicantEvaluation"),
  );
}
export function checkIndexes(change) {
  assert(
    !change.removed_indexes.length && !change.disabled_indexes?.length,
    "Refusing to remove or disable indexes",
  );
  for (const entry of [
    ...change.added_indexes,
    ...(change.enabled_indexes ?? []),
  ]) {
    assert(
      entry.type === "database" &&
        [...indexes, "by_match"].includes(entry.name.split(".").pop()),
      "Unexpected index",
    );
  }
}
export function checkSchema(previous, next) {
  const old = JSON.parse(previous),
    installed = JSON.parse(next);
  if (old.tables.some((t) => t.tableName === "courseEquivalencies")) {
    const actions = (schema) =>
      schema.tables.find((t) => t.tableName === "applicantReviews")
        ?.documentType.value.document?.fieldType.value.action.fieldType;
    const before = actions(old),
      after = actions(installed);
    assert(
      before?.type === "union" && after?.type === "union",
      "Missing review actions",
    );
    const additions = [
      "removeHighlight",
      "restoreHighlight",
      "resizeHighlight",
      ...annotations,
    ].filter((name) => !before.value.some((x) => x.value === name));
    for (const name of additions) {
      assert(!before.value.some((x) => x.value === name));
      assert.equal(
        after.value.filter((x) => x.type === "literal" && x.value === name)
          .length,
        1,
      );
    }
    after.value = after.value.filter((x) => !additions.includes(x.value));
    const byName = (a, b) => a.tableName.localeCompare(b.tableName);
    old.tables.sort(byName);
    installed.tables.sort(byName);
    assert(
      isDeepStrictEqual(old, installed),
      "Unexpected schema changes beyond private highlight actions",
    );
    return;
  }
  const added = installed.tables.filter(
    (t) => t.tableName === "courseEquivalencies",
  );
  assert.equal(added.length, 1, "Missing institutional equivalency table");
  assert(
    added[0].indexes.some((i) => i.indexDescriptor === "by_match"),
    "Missing match index",
  );
  installed.tables = installed.tables.filter(
    (t) => t.tableName !== "courseEquivalencies",
  );
  for (const [table, keys] of [
    ["applicantReviews", ["document", "determination"]],
    ["applicantDownloads", ["purpose"]],
  ]) {
    const t = installed.tables.find((x) => x.tableName === table);
    for (const key of keys) {
      assert(t.documentType.value[key]?.optional, "Expected optional fields");
      delete t.documentType.value[key];
    }
    if (table === "applicantReviews") {
      for (const key of indexes)
        assert(
          t.indexes.some((i) => i.indexDescriptor === key),
          "Missing review index",
        );
      t.indexes = t.indexes.filter((i) => !indexes.includes(i.indexDescriptor));
    }
  }
  const byName = (a, b) => a.tableName.localeCompare(b.tableName);
  old.tables.sort(byName);
  installed.tables.sort(byName);
  assert(
    JSON.stringify(old) === JSON.stringify(installed) ||
      isDeepStrictEqual(old, installed),
    "Existing tables changed",
  );
}
import { isDeepStrictEqual } from "node:util";
export async function verifyPicks(client, stage) {
  const totals = {};
  let cursor = null;
  for (let i = 0; i < 500; i++) {
    const r = await client.query("applicantReview:selectionAudit", { cursor });
    for (const [key, count] of Object.entries(r.stats)) {
      assert(Number.isSafeInteger(count) && count >= 0, "Invalid aggregate");
      totals[key] = (totals[key] ?? 0) + count;
    }
    if (!r.cursor) {
      console.log(stage, "onboarding", JSON.stringify(totals));
      assert(
        totals.mismatches === 0 &&
          totals.stale === 0 &&
          totals.picks === totals.verified + totals.unshared,
        "Reconcile the selected course sources",
      );
      return totals;
    }
    cursor = r.cursor;
  }
  throw Error("Incomplete selection audit");
}
