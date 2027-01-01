import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { execFile } from "node:child_process";

const visual = process.argv.includes("--visual-check");
const staff = process.argv.includes("--staff");
const sessions = process.argv.includes("--sessions");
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
      entry: visual ? "tests/accounts-visual.jsx" : "src/staff/preview.tsx",
      formats: ["iife"],
      name: "ContinuaStaff",
    },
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
const loader = await readFile("public/session-entry.js", "utf8");
const style = await readFile("public/session-entry.css", "utf8");
let html =
  "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'\"><title>Continua · Admin and staff preview</title><style>" +
  style +
  css +
  '</style></head><body><div id="root"></div><script>' +
  loader +
  "\n" +
  js.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
await mkdir(".staff-preview", { recursive: true });
const filename = visual
  ? ".staff-preview/accounts-visual.html"
  : sessions
    ? ".staff-preview/Continua-Info-Sessions.html"
    : ".staff-preview/Continua-Staff.html";
if (staff && !sessions) {
  html = html
    .replace("<body>", '<body data-staff="true">')
    .replace("Admin and staff preview", "Staff preview");
}
if (sessions) {
  const campus = (await readFile("public/quad.webp")).toString("base64");
  html = html
    .replace("<body>", '<body data-sessions="true">')
    .replace("Admin and staff preview", "Information sessions")
    .replaceAll("/quad.webp", "data:image/webp;base64," + campus);
}
await writeFile(filename, html);
console.log("Ready · " + filename);
if (process.argv.includes("--serve")) {
  const server = createServer((req, res) => {
    const path = req.url?.split("?")[0];
    if (!["/", "/admin", "/staff", "/principles"].includes(path)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(html);
  });
  server.once("error", (error) => {
    console.error(
      "Local server unavailable (" +
        error.code +
        "). Open .staff-preview/Continua-Staff.html directly.",
    );
    process.exitCode = 1;
  });
  server.listen(3184, "127.0.0.1", () => {
    const url = "http://127.0.0.1:3184/admin";
    console.log(url + " · Press Control-C to stop.");
    if (process.platform === "darwin") execFile("open", [url]);
  });
}
