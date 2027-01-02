// Local, synthetic-only browser exercise. No remote deployment or Clerk credentials.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { evidenceFixture } from "../../tests/evidenceFixture.mjs";

import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
process.chdir(fileURLToPath(new URL("../..", import.meta.url)));
const qa = process.argv.includes("--qa");
const port = qa ? 0 : 3040;
const url = "http://127.0.0.1:" + port;
const home = url + "/applicants/sample-1";
await mkdir(".staff-preview", { recursive: true });
let assets;
async function buildPreview() {
  const bundles = await build({
    configFile: false,
    envFile: false,
    logLevel: "error",
    publicDir: false,
    plugins: [tailwind()],
    esbuild: { jsx: "automatic" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      target: "es2022",
      rollupOptions: { input: "tests/profile-local.jsx" },
      write: false,
      cssCodeSplit: false,
      assetsInlineLimit: 0,
    },
  });
  const nextAssets = new Map();
  let css = "",
    js = "";
  for (const item of [bundles].flat().flatMap((b) => b.output)) {
    const name = "/" + item.fileName;
    if (item.isEntry) js = name;
    if (name.endsWith(".css")) css = name;
    const mime = name.endsWith(".css")
      ? "text/css"
      : name.endsWith(".woff2")
        ? "font/woff2"
        : "application/javascript";
    nextAssets.set(name, [mime, item.code ?? item.source]);
  }
  if (!css || !js) throw Error("Missing preview assets");
  const html =
    '<!doctype html><html lang="en" data-system="auton"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Continua · Applicant review</title><link rel="stylesheet" href="' +
    css +
    '"><body data-system="auton"><div id="root"></div><script type="module" src="' +
    js +
    '"></script></body></html>';
  for (const path of ["/", "/applicants", "/applicants/sample-1"])
    nextAssets.set(path, ["text/html", html]);
  assets = nextAssets;
}
await buildPreview();
const journal = ".staff-preview/review-notes.json";
let log = [];
try {
  log = JSON.parse(await readFile(journal, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
  // Carry over the last local sample once, without writing to the earlier preview.
  try {
    log = JSON.parse(
      await readFile(".staff-preview/synthetic-review.json", "utf8"),
    );
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}
let db, cached;
const read = async () =>
  (cached ??= await (async () => ({
    data: await db.review(),
    feedback: await db.student(),
    pool: (await db.pool(db.staff)).find((x) => x.id === db.target.row)?.score,
  }))());
async function setup(events) {
  db = await evidenceFixture({ after() {} });
  cached = null;
  for (const event of events) {
    const d = await db.review();
    if (event.input)
      await db.determine(d, {
        ...event.input,
        expected: d.matching.rows.find((r) => r.index === event.input.index)
          ?.saved?.reference,
      });
    else if (event.selection) await db.select(d, event.selection);
    else {
      const file = d.files.find((f) => f.label === event.label);
      if (!file) throw Error("Sample file changed");
      await db.event(d, { ...event.event, key: file.key });
    }
    // This synthetic replay is isolated from the live Convex mutations. Keep
    // original timestamps for all actions recorded by this version.
    if (Number.isSafeInteger(event.at))
      await db.db.run(async (ctx) => {
        const latest = await ctx.db
          .query("applicantReviews")
          .order("desc")
          .first();
        if (latest?.revision === d.revision + 1)
          await ctx.db.patch(latest._id, { at: event.at });
      });
  }
  await read();
}
const preflight = process.argv.includes("--check");
const record = process.argv.includes("--record") && !preflight;
let recording = record || qa;
await setup(recording ? [] : log);
if (preflight) {
  console.log("Local build and Convex fixture verified.", (await read()).pool);
  process.exit(0);
}
async function handle(req, res) {
  const send = (code, content = "", mime = "text/plain") => {
    res.writeHead(code, {
      "Content-Type": mime,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy":
        "default-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
    });
    res.end(content);
  };
  if (
    ![
      "127.0.0.1:" + server.address().port,
      "localhost:" + server.address().port,
    ].includes(req.headers.host)
  )
    return send(403);
  const path = new URL(req.url, url).pathname;
  if (
    req.method === "GET" &&
    path === "/applicants/sample-1" &&
    !recording &&
    !req.url.includes("?workflow=")
  )
    await buildPreview();
  if (req.method === "GET" && assets.has(path)) {
    const [mime, data] = assets.get(path);
    return send(200, data, mime);
  }
  if (
    req.method !== "POST" ||
    req.headers.origin !== "http://" + req.headers.host ||
    req.headers["x-local-profile"] !== "1"
  )
    return send(403);
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 16000) return send(413);
  }
  const body = JSON.parse(raw);
  const d = (await read()).data;
  if (path === "/api/pdf")
    return send(
      200,
      Buffer.from(await db.pdf(body.key, body.purpose)),
      "application/pdf",
    );
  if (
    path === "/api/event" ||
    path === "/api/save" ||
    path === "/api/determine"
  ) {
    if (body.version !== d.version || body.revision !== d.revision)
      return send(409);
    const selection = body.selection;
    let entry;
    if (path === "/api/determine") {
      await db.determine(d, body.input);
      entry = { input: body.input };
    } else if (path === "/api/event") {
      const file = d.files.find((f) => f.key === body.event.key);
      await db.event(d, body.event);
      entry = { event: body.event, label: file.label };
    } else {
      await db.select(d, {
        science: selection.science,
        relevant: selection.relevant,
      });
      entry = {
        selection: { science: selection.science, relevant: selection.relevant },
      };
    }
    cached = null;
    if (!recording) {
      log.push({ ...entry, at: (await read()).data.history[0]?.at });
      await writeFile(journal, JSON.stringify(log), { mode: 0o600 });
    }
  } else if (path !== "/api/read") return send(404);
  send(200, JSON.stringify(await read()), "application/json");
}
let serial = Promise.resolve();
const server = createServer((req, res) => {
  serial = serial
    .then(() => handle(req, res))
    .catch(() => {
      res.writeHead(400);
      res.end();
    });
});
server.once("error", (e) => {
  if (e.code !== "EADDRINUSE") throw e;
  console.log(
    "Port 3040 is already in use. If the applicant preview is running, keep the original tab open and visit " +
      home,
  );
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", async () => {
  if (qa) {
    try {
      const { checkReview } = await import("./check-review.mjs");
      await checkReview(
        "http://127.0.0.1:" + server.address().port + "/applicants/sample-1",
      );
    } catch {
      process.exitCode = 1;
    } finally {
      server.close();
      server.closeAllConnections();
    }
    return;
  }
  console.log("Synthetic applicant review · " + home);
  if (record) {
    try {
      const { capture } = await import("./walkthrough.mjs");
      await capture(home);
    } catch (e) {
      console.error("Video check:", e.message.slice(0, 460));
    }
    await serial;
    await setup(log);
    recording = false;
  }
  console.log("Local review ready. Leave this tab running.");
  if (process.platform === "darwin") execFile("/usr/bin/open", [home]);
});
