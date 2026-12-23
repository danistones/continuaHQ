// Explicit operator-only benchmark. No application route, Convex access or student uploads.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { assemble } from "../program-review/textLayout.mjs";
import { parseLayout } from "../program-review/transcript.mjs";

export function reductoPages(chunks) {
  const pages = [];
  for (const { blocks } of chunks)
    for (const block of blocks) {
      if (block.type === "Figure") continue;
      const n = block.bbox?.page;
      if (!Number.isInteger(n) || n < 1 || n > 40)
        throw Error("Missing page reference");
      const text = block.content
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]*>/g, "")
        .replaceAll("&amp;", "&")
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => !/^[|: -]+$/.test(line))
        .map((line) =>
          (line.startsWith("|") ? line.replaceAll("|", " ") : line)
            .replace(/\s+/g, " ")
            .trim(),
        )
        .join("\n");
      pages[n - 1] = (pages[n - 1] ?? "") + text + "\n";
    }
  return pages;
}
export async function localPages(buffer) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: new Uint8Array(buffer),
    verbosity: 0,
    disableFontFace: true,
    useWorkerFetch: false,
  });
  try {
    const doc = await task.promise,
      pages = [];
    if (doc.numPages > 40) throw Error("Too many pages");
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      pages.push(assemble((await p.getTextContent()).items, p.view[2]));
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
export function fields(pages) {
  const record = parseLayout(pages.join("\f"), [], undefined, true);
  return {
    kind: record.kind,
    rows: [
      ...record.courses.map((c) => [
        c.campus + " · " + c.code + " · " + c.term,
        c.units + " units · " + (c.grade ?? "No grade"),
      ]),
      ...record.courses.map((c) => [
        c.campus + " · " + c.code + " · " + c.term + " · Title",
        c.title,
      ]),
      ...(record.exams ?? []).map((e) => ["TEAS · " + e.date, e.score + "%"]),
      ...(record.total
        ? [
            [
              "Cumulative",
              record.total.units +
                " units · " +
                record.total.points +
                " points",
            ],
          ]
        : []),
      ...(record.awards ?? []).map((a) => ["Award · " + a.date, a.title]),
      ...(record.noAwardPage ? [["Awards", "None posted"]] : []),
    ],
  };
}
export function compare(source, remote) {
  const rest = remote.rows.slice();
  const rows = source.rows.map(([key, local]) => {
    const i = rest.findIndex(([k]) => key === k);
    const value = i < 0 ? null : rest.splice(i, 1)[0][1];
    return [key, local, value, value === local && source.kind === remote.kind];
  });
  for (const [key, value] of rest) rows.push([key, null, value, false]);
  return { kind: source.kind, rows };
}

export function serve(reports) {
  const escape = (v) =>
    String(v ?? "—")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const html =
    '<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width"><title>Continua | Record comparison</title><style>body{max-width:960px;margin:4vw auto;padding:12px;font:16px/1.6 system-ui;color:#17283a;background:#f4f8fc}section{background:white;padding:20px;margin:16px 0;border:1px solid #dce3ee;border-radius:14px;overflow:auto}h1,h2{margin:0}table{width:100%;text-align:left;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #dce3ee}td:last-child{color:#076348}.diff td{color:#9a3812;background:#fff3dc}</style><h1>Record comparison</h1>Local PDF text and Reducto · Check differences against the original. Agreement alone cannot prove accuracy.' +
    reports
      .map(
        ({ kind, rows }, i) =>
          "<section><h2>File " +
          (i + 1) +
          " · " +
          escape(kind) +
          "</h2>" +
          rows.filter((r) => r[3]).length +
          " of " +
          rows.length +
          " rows agree<table><tr><th>Field</th><th>PDF text</th><th>Reducto</th><th>Result</th></tr>" +
          rows
            .map(
              ([label, a, b, ok]) =>
                '<tr class="' +
                (ok ? "match" : "diff") +
                '"><td>' +
                escape(label) +
                "</td><td>" +
                escape(a) +
                "</td><td>" +
                escape(b) +
                "</td><td>" +
                (ok ? "Match" : "Check") +
                "</td></tr>",
            )
            .join("") +
          "</table></section>",
      )
      .join("");
  const server = createServer((req, res) => {
    if (
      req.method !== "GET" ||
      req.headers.host !== "127.0.0.1:3010" ||
      req.url !== "/" ||
      req.headers["sec-fetch-site"] === "cross-site"
    ) {
      res.writeHead(403);
      res.end();
      return;
    }
    res.writeHead(200, {
      "content-type": "text/html;charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy":
        "default-src 'none';style-src 'unsafe-inline';frame-ancestors 'none';base-uri 'none'",
      "referrer-policy": "no-referrer",
    });
    res.end(html);
  });
  server.listen(3010, "127.0.0.1", () =>
    console.log(
      "Local comparison at http://127.0.0.1:3010/ for 10 minutes. Ctrl+C to close.",
    ),
  );
  setTimeout(() => server.close(), 600000).unref();
  return server;
}
async function run(files) {
  if (
    process.argv[2] !== "--redacted" ||
    !files.length ||
    !process.env.REDUCTO_API_KEY
  )
    throw Error("Missing inputs");
  await import("reductoai/shims/web");
  const { default: Reducto, toFile } = await import("reductoai");
  const client = new Reducto({
    baseURL: "https://platform.reducto.ai",
    maxRetries: 0,
    timeout: 80000,
  });
  const reports = [];
  for (const file of files) {
    const data = await readFile(file);
    if (
      data.subarray(0, 5).toString() !== "%PDF-" ||
      data.length > 5 * 1024 * 1024
    )
      throw Error("PDF required");
    const local = fields(await localPages(data));
    if (!local.rows.length) throw Error("No local baseline");
    const upload = await client.upload({
      file: await toFile(data, "record.pdf", { type: "application/pdf" }),
    });
    try {
      const job = await client.parse.run({
        input: upload.file_id,
        settings: { model: "r-1", persist_results: false },
        formatting: { table_output_format: "md" },
      });
      if (
        /^https:\/\/studio\.reducto\.ai\/job\/[a-f0-9-]+$/i.test(
          job.studio_link,
        )
      )
        console.log("Reducto Studio", job.studio_link);
      let result = job.result;
      if (result.type === "url") {
        if (!result.url.startsWith("https://")) throw Error("Expected HTTPS");
        const response = await fetch(result.url, {
          redirect: "error",
          signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) throw Error("Result download failed");
        result = await response.json();
      }
      const pages = reductoPages(
        Array.isArray(result) ? result : result.chunks,
      );
      let remote;
      try {
        remote = fields(pages);
      } catch {
        remote = { kind: "unrecognized", rows: [] };
      }
      reports.push(compare(local, remote));
    } finally {
      await client
        .deleteUpload(upload.file_id)
        .catch(() =>
          console.warn(
            "Reducto could not confirm deletion of the uploaded copy.",
          ),
        );
    }
  }
  serve(reports);
}
if (import.meta.main)
  run(process.argv.slice(3)).catch((e) => {
    console.error(
      "Comparison stopped.",
      e.status ?? "Check the key, file layout and connection.",
      "Use npm run reader -- --redacted <redacted PDF paths>. Sends files to Reducto.",
    );
    process.exitCode = 1;
  });
