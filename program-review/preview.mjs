import { loadCatalog } from "./loadCatalog.mjs";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, realpathSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { resolve, join } from "node:path";
import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { compareVersions } from "./model.ts";
import { extract } from "./draft.ts";
import { readCaseNotes } from "./caseNotes.ts";
import { readRecords } from "./readRecords.mjs";
import { dictionary } from "./dictionary.mjs";
import {
  stage,
  revisionDigest,
  localDatabase,
  readArticulations,
} from "./stage.mjs";
const dir = realpathSync(
  process.env.LBCC_REVIEW_DIR || join(homedir(), ".continua", "lbcc-review"),
);
const root = realpathSync(resolve(import.meta.dirname, ".."));
if (dir === root || dir.startsWith(root + "/"))
  throw Error("Store review output outside the app");
const baseline = JSON.parse(
  readFileSync(new URL("./baseline.json", import.meta.url)),
);
const manifest = JSON.parse(readFileSync(join(dir, "latest.json")));
function verified(hash, ext) {
  if (!/^[a-f0-9]{64}$/.test(hash) || !["html", "pdf", "txt"].includes(ext))
    throw Error("Invalid artifact");
  const data = readFileSync(join(dir, hash + "." + ext));
  if (createHash("sha256").update(data).digest("hex") !== hash)
    throw Error("Snapshot mismatch");
  return data;
}
const rows = manifest.map((row) => {
  if (!row.hash) return row;
  verified(row.rawHash, row.kind);
  return { ...row, text: verified(row.hash, "txt").toString() };
});
const review = extract(rows, baseline);
// Only re-read old normalized artifacts that correspond to the trusted baseline.
const changed = review.sources.filter(
  (s) => s.state === "Changed" || s.state === "Missing",
);
if (changed.length) {
  const old = Object.entries(baseline)
    .map(([key, b]) => {
      const found = rows.find((r) => r.key === key);
      if (!existsSync(join(dir, b.hash + ".txt"))) return null;
      return {
        key,
        title: found?.title ?? key,
        url: b.url,
        kind: b.url.endsWith(".pdf") ? "pdf" : "html",
        hash: b.hash,
        rawHash: b.hash,
        capturedAt: new Date().toISOString(),
        text: verified(b.hash, "txt").toString(),
      };
    })
    .filter(Boolean);
  const report = {
    changed: changed.map((s) => s.key),
    baselineAvailable: old.length === Object.keys(baseline).length,
    paths: compareVersions(extract(old, baseline), review),
  };
  writeFileSync(
    join(dir, "needs-review.json"),
    JSON.stringify(report, null, 2),
    { mode: 0o600 },
  );
  console.warn("Check affected records in needs-review.json", report.changed);
}
const packet = process.argv.indexOf("--decisions");
const log =
  packet === -1
    ? null
    : JSON.parse(readFileSync(process.argv[packet + 1], "utf8"));
// A regular preview and the matching review packet use the same intake.
// Full source audits and historical bridge replays still exercise both adapters.
const check = process.argv.includes("--check");
const generic = review.program.paths.find((p) => p.code === "adn");
if (
  !check &&
  (!log ||
    log.digest === revisionDigest(review.program, generic, review.sources))
) {
  review.program.paths = [generic];
  review.sources = review.sources.filter((s) => s.key !== "bridge");
}
const stagingDB = localDatabase();
const counts = await stage(review, log, stagingDB);
const articulations = await readArticulations(
  stagingDB,
  review.program,
  generic,
);
console.log(
  counts,
  review.program.paths.map((p) => [p.code, p.gaps]),
);
if (check)
  process.exit(
    review.sources.some((s) => ["Changed", "Missing"].includes(s.state))
      ? 1
      : 0,
  );
// Explicit local-only build, separate from the synthetic explorer and map.
const index = process.argv.indexOf("--records");
if (index >= 0 && log)
  throw Error("Keep review packets separate from academic records.");
const catalog = loadCatalog(process.env.CONTINUA_CID_DIR || dir);
// Publication never reads private transcripts, reviewer decisions or applicant notes.
if (process.argv.includes("--publish-data")) {
  if (
    process.argv.length !== 3 ||
    changed.length ||
    !generic ||
    generic.gaps.length ||
    !catalog.rows ||
    review.program.paths.length !== 1
  )
    throw Error(
      "Publish only an unchanged Generic ADN source set and its complete catalog.",
    );
  const sources = review.sources.map(
    ({ key, title, url, kind, state, capturedAt }) => {
      if (new URL(url).protocol !== "https:")
        throw Error("Invalid public link");
      return { key, title, url, kind, state, capturedAt };
    },
  );
  const { school, schoolCode, program, programCode, location } = review.program;
  const info = {
    program: {
      school,
      schoolCode,
      program,
      programCode,
      location,
      paths: [generic],
    },
    sources,
  };
  for (const [name, value] of Object.entries({ info, catalog })) {
    writeFileSync(
      join(import.meta.dirname, "published", name + ".json"),
      JSON.stringify(value) + "\n",
    );
  }
  process.exit(0);
}
const recordDocs =
  index < 0
    ? null
    : readRecords(
        process.argv.slice(index + 1).map((f) => resolve(f)),
        articulations,
        catalog,
      );
const notesIndex = process.argv.indexOf("--case-notes");
let caseNotes;
if (notesIndex !== -1) {
  if (!recordDocs || notesIndex + 2 !== index)
    throw Error("Supply private notes immediately before --records.");
  const notesPath = realpathSync(process.argv[notesIndex + 1]);
  if (notesPath.startsWith(root + "/"))
    throw Error("Store notes outside the source tree.");
  const notes = JSON.parse(readFileSync(notesPath, "utf8"));
  const hashes = process.argv
    .slice(index + 1)
    .map((f) => createHash("sha256").update(readFileSync(f)).digest("hex"))
    .sort();
  if (JSON.stringify(notes.sources) !== JSON.stringify(hashes))
    throw Error("Recheck private answers against the updated source set.");
  caseNotes = readCaseNotes(notes, generic, recordDocs);
}
const result = await build({
  configFile: false,
  mode: "offline",
  envFile: false,
  plugins: [tailwind()],
  logLevel: "error",
  define: {
    __AUDIT__: JSON.stringify(catalog),
    __DOSSIER__: JSON.stringify({
      ...review,
      counts,
      recordDocs,
      caseNotes,
      articulations,
      dictionary: dictionary(),
      log,
    }),
  },
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2022",
    write: false,
    assetsInlineLimit: 180000,
    cssCodeSplit: false,
    rollupOptions: {
      input: join(import.meta.dirname, "Review.tsx"),
      output: { format: "iife", inlineDynamicImports: true },
    },
  },
});
const script = result.output
  .find((o) => o.type === "chunk")
  .code.replace(/<\/script/gi, "<\\/script");
const style = result.output.find((o) => o.fileName.endsWith(".css")).source;
const out = join(
  dir,
  recordDocs
    ? "Continua-LBCC-Comparison.html"
    : log
      ? "Continua-Review-Replay.html"
      : "Continua-LBCC.html",
);
const template = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${recordDocs ? "Private record comparison" : "LBCC program review"} · Continua</title><style>${style}</style></head><body><div id="root"></div><script>${script}</script></body></html>`;
writeFileSync(out, template, { mode: 0o600 });
if (!log && !recordDocs) {
  const map = join(dir, "Continua-Database.html");
  writeFileSync(
    map,
    template
      .replace('<html lang="en">', '<html lang="en" data-view="database">')
      .replace("LBCC program review · Continua", "Database map · Continua"),
    { mode: 0o600 },
  );
  console.log(map);
}
console.log(out);
