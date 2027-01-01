// Extend only the reviewed hosted modules. Keep the deployment-specific
// schema, admin authentication and all other readers as deployed.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { build } from "esbuild";

const sources = {
  documentReader:
    "b1f2319f07db2de506f06b5b03e666aba3379c1f18abc23712cc638a833d8d04",
  crons: "5c1273606a4483189cbb77aef5ade45e9ac3a38a74f3e98802afb81f9a9b9eec",
  dev: {
    schema: "20f9a461fcdf7aa2d4ee788870fe96f8363592bb9945744ca77d3bdd2cfe1c0f",
    http: "ce3f2f9eb814ce8767efe5809d7914dc7613996da40fe027fb52d2f8f0573b4e",
  },
  prod: {
    schema: "b70d811a3993374a82c299ddb1e1ac0fd4d0ff79f20d22870b2938fc976ebc4b",
    http: "5b42a8612ac9d6f9242023c7ca5ef4580f712a9bd90d53f602e1b4c06ce76a4e",
  },
};
async function bundle(name, options = {}) {
  const result = await build({
    entryPoints: ["convex/" + name + ".ts"],
    bundle: true,
    write: false,
    minify: true,
    platform: "browser",
    target: "es2022",
    format: "esm",
    legalComments: "inline",
    ...options,
  });
  return result.outputFiles[0].text;
}

export async function patchMonitor(modules, stage) {
  const mod = (name) => modules.find((m) => m.path === name + ".js");
  for (const [name, expected] of Object.entries({
    ...sources[stage],
    crons: sources.crons,
    documentReader: sources.documentReader,
  })) {
    const m = mod(name);
    assert(
      m &&
        !m.sourceMap &&
        createHash("sha256").update(m.source).digest("hex") === expected,
      "Review the current " + name + " before patching.",
    );
  }
  assert(!mod("pdfMonitor"));
  const reader = mod("documentReader"),
    schema = mod("schema"),
    http = mod("http"),
    crons = mod("crons");
  const start = reader.source.indexOf(
    '"use strict";"use node";var continuaPdfEnvelope=',
  );
  const end = reader.source.indexOf("const pdfHealth = Dp(");
  assert(start > 0 && end > start);
  const envelope = await bundle("pdfEnvelope", {
    platform: "node",
    target: "node22",
    format: "iife",
    globalName: "continuaPdfEnvelope",
    external: ["pdfjs-dist"],
  });
  reader.source =
    reader.source.slice(0, start) + envelope + reader.source.slice(end);
  const status = await bundle("pdfStatus", {
    format: "iife",
    globalName: "continuaPdfStatus",
  });
  schema.source =
    status +
    schema.source.replace(
      "  readerUsage: a({",
      "  pdfUploadStatus: a(continuaPdfStatus.pdfStatusFields),\n  readerUsage: a({",
    );
  http.source = http.source.replace(
    'case "directory":',
    'case "pdfUploadHealth": return n(200, await e.runQuery(p.pdfMonitor.status, {}));\n      case "directory":',
  );
  crons.source = crons.source.replace(
    "e.documentReader.pdfHealth",
    "e.pdfMonitor.run",
  );
  assert(
    http.source.includes("p.pdfMonitor.status") &&
      crons.source.includes("e.pdfMonitor.run") &&
      schema.source.includes("pdfUploadStatus: a("),
  );
  modules.push({
    path: "pdfMonitor.js",
    source: await bundle("pdfMonitor"),
    sourceMap: null,
    environment: "isolate",
  });
}

export function verifySchema(previous, next) {
  const a = JSON.parse(previous),
    b = JSON.parse(next);
  assert(!a.tables.some((t) => t.tableName === "pdfUploadStatus"));
  const added = b.tables.filter((t) => t.tableName === "pdfUploadStatus");
  assert.equal(added.length, 1);
  assert(
    added[0].documentType.value.incident &&
      added[0].documentType.value.checkedAt,
  );
  b.tables = b.tables.filter((t) => t.tableName !== "pdfUploadStatus");
  const byName = (l, r) => l.tableName.localeCompare(r.tableName);
  b.tables.sort(byName);
  a.tables.sort(byName);
  assert.deepEqual(b, a, "Existing tables changed");
}
