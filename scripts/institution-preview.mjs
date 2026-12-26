import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const bundle = await build({
  configFile: false,
  envFile: false,
  logLevel: "error",
  publicDir: "public",
  plugins: [tailwind()],
  esbuild: { jsx: "automatic" },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    target: "es2022",
    lib: {
      entry: "src/demo/entry.tsx",
      formats: ["iife"],
      name: "ContinuaInstitution",
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
    write: false,
    cssCodeSplit: false,
  },
});
const files = [bundle].flat().flatMap((b) => b.output);
const js = files.find((f) => f.type === "chunk" && f.isEntry).code;
const css = files
  .find((f) => f.fileName.endsWith(".css"))
  .source.replaceAll("url(/campus.svg)", "none");
if (
  files.some((f) => f.type === "chunk" && f.imports.length) ||
  /pk_live_|convex\.cloud|pk_test_/.test(js)
)
  throw Error("Preview must be standalone");
const notices = await Promise.all(
  (await readdir("public/licenses")).map((f) =>
    readFile("public/licenses/" + f, "utf-8"),
  ),
);
const html =
  "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' data: blob:; worker-src blob: data:; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'\"><title>Continua · Nursing admissions demo</title><style>" +
  css +
  '</style></head><body><div id="root"></div><script>' +
  js.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html><!--" +
  notices.join("\n").replaceAll("--", "- -") +
  "-->";
await mkdir(".staff-preview", { recursive: true });
await writeFile(".staff-preview/Continua-Institution-Demo.html", html);
console.log("Ready · .staff-preview/Continua-Institution-Demo.html");
