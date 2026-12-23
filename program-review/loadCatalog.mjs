import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { existsSync } from "node:fs";
export function loadCatalog(dir, paths) {
  const files =
    paths ??
    ["ccc-cid-courses.csv", "ccc-cid-counts-by-college.csv"].map((name) =>
      join(dir, name),
    );
  if (!paths && !files.some(existsSync))
    return {
      index: {},
      rows: 0,
      descriptors: 0,
      sequences: 0,
      overlap: 0,
      multi: 0,
      microbiology: false,
    };
  const data = JSON.parse(
    execFileSync("python3", [join(import.meta.dirname, "cid.py"), ...files], {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    }),
  );
  if (
    !data.index["Long Beach City College"] ||
    !data.index["East Los Angeles College"]
  )
    throw Error("Required catalog coverage missing for the LBCC pilot.");
  return data;
}
