// Bridge for the December runtime, which also supports local transcript
// extraction. Never replace that runtime with the older checked-in backend.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const decemberReader =
  "7790cdf7e197104e640505e4ef19b7f68d7edb5498af98c955bd9e7a33fa18a1";

export async function patchReader(source) {
  const current = createHash("sha256").update(source).digest("hex");
  const hasProbe =
    current ===
    "c512ede67c737ca253cb54b8402fb146c1b1b19f640f4adc8530e94f6af410b7";
  assert(
    hasProbe || current === decemberReader,
    "The reader has changed. Review the current deployment before applying this patch.",
  );
  const result = await build({
    entryPoints: ["convex/pdfEnvelope.ts"],
    bundle: true,
    write: false,
    minify: true,
    platform: "node",
    target: "node22",
    format: "iife",
    globalName: "continuaPdfEnvelope",
    external: ["pdfjs-dist"],
    legalComments: "inline",
  });
  const before = source.indexOf("    let { count: n, pages: m } = await D6(");
  const after = source.indexOf("    if (m) {", before);
  const registration = source.indexOf("var zs = Dp({");
  assert(registration > 0);
  // Dp is the generated internalAction builder, o is Convex's validator.
  const probe = `
const pdfHealth = Dp({
  args: {},
  returns: o.object({
    pdfJs: o.boolean(),
    onePage: o.boolean(),
    atLimit: o.boolean(),
    overLimit: o.boolean(),
    invalid: o.boolean(),
    fallback: o.boolean(),
  }),
  handler: async () => continuaPdfEnvelope.checkPdfReader(),
});
`;
  if (hasProbe) {
    const envelope = source.indexOf(
      '"use strict";"use node";var continuaPdfEnvelope=',
    );
    assert(envelope > 0 && envelope < registration);
    return (
      source.slice(0, envelope) +
      result.outputFiles[0].text +
      probe +
      source.slice(registration)
    );
  }
  assert(before > registration && after > before);
  // Leave the developer-only text extractor and the entire provider pipeline intact.
  const check = `    let n, m;
    if (Bd(t)) {
      ({ count: n, pages: m } = await D6(p, true).catch(() => {
        throw new _("We couldn’t read this transcript locally. Check that it has up to 40 pages of selectable text.");
      }));
    } else {
      n = await continuaPdfEnvelope.pageCount(p);
      if (typeof n === "string") throw new _(n);
    }
`;
  return (
    source.slice(0, registration) +
    result.outputFiles[0].text +
    probe +
    source.slice(registration, before) +
    check +
    source.slice(after).replace("zs as inspect", "zs as inspect, pdfHealth")
  );
}

// Preserve the other schedules in the deployed December runtime.
export function patchCrons(source) {
  assert.equal(
    createHash("sha256").update(source).digest("hex"),
    "7668eab82fd663d8fded964ba08da7e7eaaed3ddab76af621e181e42678c4f75",
    "Review the current schedules before editing.",
  );
  return source.replace(
    "var s = r;",
    'r.interval("Check PDF uploads", { minutes: 5 }, e.documentReader.pdfHealth, {});\nvar s = r;',
  );
}
