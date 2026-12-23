import { loadCatalog } from "./loadCatalog.mjs";
import { join } from "node:path";
import { realpathSync, writeFileSync } from "node:fs";
import tailwind from "@tailwindcss/vite";
import { build } from "vite";

const dir = realpathSync(process.env.LBCC_REVIEW_DIR);
const root = realpathSync(join(import.meta.dirname, ".."));
if (dir === root || dir.startsWith(root + "/"))
  throw Error("Keep the plan outside the public app.");
const data = loadCatalog(
  dir,
  process.argv.length > 2 ? process.argv.slice(2) : undefined,
);
const result = await build({
  configFile: false,
  mode: "offline",
  envFile: false,
  logLevel: "error",
  plugins: [tailwind()],
  define: { __AUDIT__: JSON.stringify(data) },
  esbuild: { jsx: "automatic" },
  build: {
    target: "es2022",
    write: false,
    assetsInlineLimit: 180000,
    cssCodeSplit: false,
    rollupOptions: {
      input: join(import.meta.dirname, "ArticulationPlan.tsx"),
      output: { format: "iife", inlineDynamicImports: true },
    },
  },
});
const js = result.output
  .find((o) => o.type === "chunk")
  .code.replace(/<\/script/gi, "<\\/script");
const css = result.output.find((o) => o.fileName.endsWith(".css")).source;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>Course articulation · Continua</title><style>${css}</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
writeFileSync(join(dir, "Continua-Articulation.html"), html, { mode: 0o600 });
