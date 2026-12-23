import { ConvexError } from "convex/values";
import type { Reading } from "./readings.ts";
import { issuerHeadings } from "../program-review/issuer.ts";
import { college } from "../program-review/transfer.ts";

type Target =
  | { kind: "school"; school: string }
  | { kind: "teas" }
  | { kind: "supplemental"; label: string };
const clean = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}'’ -]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
export function documentName(
  person: { firstName?: string; lastName?: string },
  target: Target,
) {
  const initial = Array.from(clean(person.firstName ?? ""))[0]?.toUpperCase();
  const surname = clean(person.lastName ?? "");
  const title =
    target.kind === "school"
      ? "Transcript - " + clean(target.school)
      : target.kind === "teas"
        ? "ATI TEAS Score Report"
        : clean(target.label);
  if (!surname || !initial || !title)
    throw new ConvexError(
      "Check your name and document title before uploading.",
    );
  const base = surname + ", " + initial + " - " + title;
  // Preserve whole Unicode code points within the common 255-byte filename limit.
  const encoder = new TextEncoder();
  let out = "",
    size = 0;
  for (const ch of base) {
    const bytes = encoder.encode(ch).length;
    if (size + bytes > 250) break;
    out += ch;
    size += bytes;
  }
  return out.trim() + ".pdf";
}

const key = (s: string) =>
  clean(s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const districtName = "Los Angeles Community College District";
export function expectedIssuer(r: Reading) {
  switch (r.record?.kind) {
    case "lbcc":
      return college("LBCC");
    case "ucla":
      return "University of California, Los Angeles";
    case "district":
      return districtName;
  }
}
// District records may be filed against the district or a campus actually on
// this transcript. A transfer credit mention is never an issuing institution.
export function matchesIssuer(name: string, r: Reading) {
  const issuer = expectedIssuer(r) ?? r.issuer;
  if (!issuer) return false;
  if (key(issuer) === key(name)) return true;
  return (
    r.record?.kind === "district" &&
    (key(name) === key(districtName + " Office") ||
      !!r.record.campuses?.some((c) => key(college(c)) === key(name)))
  );
}
export function checkIssuer(
  name: string,
  pages: string[],
  reading: Reading,
  campusName?: string,
) {
  const issuer = expectedIssuer(reading);
  const accepted = new Set([key(name)]);
  if (campusName) accepted.add(key(campusName));
  const headerMatch = issuerHeadings(pages[0] ?? "").some((s) =>
    accepted.has(key(s)),
  );
  if (!issuer && !headerMatch)
    throw new ConvexError(
      "We couldn’t verify the issuing college. Check the selected college and include the first page with the school name or institution information.",
    );
  if (issuer && !matchesIssuer(name, reading))
    throw new ConvexError(
      "This transcript is from " +
        issuer +
        ". Select the correct college before uploading.",
    );
  if (issuer && reading.record?.kind !== "district" && !headerMatch)
    throw new ConvexError(
      "The transcript heading doesn’t match the issuing college. Check the file.",
    );
  // Use the verified directory name consistently in downstream course comparisons.
  if (reading.record?.kind === "college") {
    reading.record.campuses = [name];
    for (const course of reading.record.courses) course.campus = name;
  }
  reading.issuer = issuer ?? name;
  return reading;
}

export { nameMatches } from "./names.ts";
