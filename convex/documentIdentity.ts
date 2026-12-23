import { ConvexError } from "convex/values";
import type { Reading } from "./readings.ts";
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
export function checkIssuer(name: string, pages: string[], reading: Reading) {
  const issuer = expectedIssuer(reading);
  const first =
    pages[0]
      ?.split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20) ?? [];
  const stop = first.findIndex((s) =>
    /transfer credit|other (?:institutions|colleges)|previous institutions|course\s+college\s+title|beginning of credit record/i.test(
      s,
    ),
  );
  const header = stop === -1 ? first : first.slice(0, stop);
  // Strip only common heading labels. Avoid substring matches such as
  // "Los Angeles College" inside "East Los Angeles College".
  const strip = (s: string) =>
    s
      .replace(/^[#*_\s]+|[*_]+$/g, "")
      .replace(/\s+page\s+\d+.*$/i, "")
      .replace(
        /(?:office of (?:the )?(?:registrar|admissions (?:and|&) records)|registrar's office|(?:unofficial |official |academic |student )*transcript(?: of records)?(?: for)?|(?:issuing institution|institution name|college name|institution)\s*:)/gi,
        "",
      )
      .replace(/\s+\d+\s+.*$/, "")
      .trim();
  const headerMatch = header.some(
    (s, i) =>
      key(strip(s)) === key(name) ||
      (i + 1 < header.length &&
        key(strip(s + " " + header[i + 1])) === key(name)),
  );
  if (!issuer && !headerMatch)
    throw new ConvexError(
      "We couldn’t verify the issuing college. Choose the college printed at the top of the transcript or upload a clearer copy.",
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
  reading.issuer = issuer ?? name;
  return reading;
}

// Compare only the document holder. Signatures, instructors and addresses
// are never used as alternate names.
export function nameMatches(
  person: { firstName?: string; lastName?: string },
  holder: string,
) {
  const tokens = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/['’.-]/g, "")
      .trim()
      .split(/\s+/);
  const [surname, given] = holder.split(",").map((x) => x.trim());
  const n = tokens(given ? given + " " + surname : holder);
  const first = tokens(person.firstName ?? ""),
    last = tokens(person.lastName ?? "");
  return (
    !!first[0] &&
    !!last[0] &&
    n.length >= first.length + last.length &&
    first.every((x, i) => n[i] === x) &&
    last.every((x, i) => n[n.length - last.length + i] === x)
  );
}
