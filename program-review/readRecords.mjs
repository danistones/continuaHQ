// Local review uses Poppler. The browser adapter shares only the layout parser.
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { parseLayout } from "./transcript.mjs";
export { parseLayout };
export function readRecords(files, rules = [], catalog) {
  if (!files.length || files.length > 5)
    throw Error("Choose up to five distinct source documents.");
  const docs = [];
  for (const file of files) {
    let content;
    try {
      if (!statSync(file).isFile() || statSync(file).size > 5 * 1024 * 1024)
        throw Error();
      content = execFileSync(
        "pdftotext",
        ["-layout", "-f", "1", "-l", "12", file, "-"],
        {
          timeout: 10000,
          maxBuffer: 1024 * 1024,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        },
      );
    } catch {
      throw Error("Unable to extract a PDF within the local limits.");
    }
    const doc = parseLayout(content, rules, catalog);
    if (docs.some((d) => d.kind === doc.kind))
      throw Error(
        "Two files cover the same record. Reconcile versions before scoring.",
      );
    if (
      (doc.kind === "teas" && !doc.exams.length) ||
      (doc.kind === "schedule" && !doc.courses.length)
    )
      throw Error(
        "No usable results in a supplied document. Check the layout.",
      );
    docs.push(doc);
  }
  return docs;
}
