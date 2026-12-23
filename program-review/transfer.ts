import type { Guidance } from "../convex/guideSchema.ts";
import offlineRules from "./published/guidance.json" with { type: "json" };
// Catalog evidence and program advice are separate. Only the former travels
// to another receiving college. Neither can create an official admission.
export type Approval = {
  codes: string[];
  titles?: string[];
  date: string;
  term: string;
  sequence: boolean;
  hold: boolean;
};
export type Catalog = {
  guidance?: Guidance;
  school?: string;
  pathName?: string;
  index: Record<string, Record<string, Approval[]>>;
};
export type CatalogAudit = Catalog & {
  rows: number;
  descriptors: number;
  sequences: number;
  overlap: number;
  multi: number;
  microbiology: boolean;
};
export const campusNames: Record<string, string> = {
  LBCC: "Long Beach City College",
  ELAC: "East Los Angeles College",
  LACC: "Los Angeles City College",
  LAHC: "Los Angeles Harbor College",
  LAVC: "Los Angeles Valley College",
  LAPC: "Los Angeles Pierce College",
  LAMC: "Los Angeles Mission College",
  LASC: "Los Angeles Southwest College",
  LATTC: "Los Angeles Trade Technical College",
  WLAC: "West Los Angeles College",
};
export const lbcc = campusNames.LBCC;
// The standalone reviewer and Node checks run without a network connection.
// Live guides always supply their own school, rules and catalog from Convex.
declare const __LIVE_GUIDE__: boolean;
const reviewGuidance = (
  typeof __LIVE_GUIDE__ === "undefined" ? offlineRules : undefined
) as Guidance | undefined;
export function guidanceFor(catalog?: Catalog) {
  const rules = catalog?.guidance ?? reviewGuidance;
  if (!rules) throw Error("Guide data unavailable");
  return rules;
}
export const descriptorsFor = (guide: Guidance) =>
  Object.fromEntries(
    guide.subjects
      .filter((s) => s.requirement)
      .map((s) => [s.requirement!, s.descriptor]),
  );
export const focus: Record<string, string> = reviewGuidance
  ? descriptorsFor(reviewGuidance)
  : {};
export const genericNotes = {
  school: "long-beach-city-college",
  program: "rn",
  path: "adn",
};
export const statusText = (status?: string) =>
  status === "confirmed"
    ? "Confirmed by the college"
    : "School confirmation pending";
export const normalize = (s: string) =>
  s.trim().toUpperCase().replace(/\s+/g, "");
export function college(campus: string) {
  return Object.hasOwn(campusNames, campus) ? campusNames[campus] : campus;
}
export function termIndex(term: string) {
  const match = /^(Winter|Spring|Summer|Fall) (\d{4})$/.exec(term);
  return match
    ? Number(match[2]) * 4 +
        ["Winter", "Spring", "Summer", "Fall"].indexOf(match[1])
    : null;
}
function covers(group: Approval, term: string) {
  const start = termIndex(group.term),
    taken = termIndex(term);
  return (
    !group.hold &&
    !group.sequence &&
    group.codes.length === 1 &&
    start !== null &&
    taken !== null &&
    taken >= start
  );
}
export function groupsFor(catalog: Catalog, from: string, code: string) {
  const key = normalize(code);
  if (!key) return [];
  return Object.entries(catalog.index[college(from)] ?? {}).flatMap(
    ([id, groups]) =>
      groups
        .filter((g) => g.codes.some((c) => normalize(c) === key))
        .map((g) => ({ id, group: g })),
  );
}
export type Link = {
  origin?: string;
  kind:
    | "shared"
    | "note"
    | "excluded"
    | "sequence"
    | "term"
    | "unknown"
    | "different";
  id?: string;
  targets: string[];
  message: string;
};
const link = (
  kind: Link["kind"],
  message: string,
  id?: string,
  targets: string[] = [],
): Link => ({ kind, message, id, targets });
// With a requirement, restrict the check to that program's evidence. Without
// one this is a plain A-to-B catalog query with no program-specific rules.
export function lookup(
  catalog: Catalog,
  from: string,
  to: string,
  code: string,
  term: string,
  requirement?: string,
): Link {
  const source = college(from),
    target = college(to);
  const program = target === (catalog.school ?? lbcc) && !!requirement;
  const found = groupsFor(catalog, source, code);
  const guidance = guidanceFor(catalog);
  const focus = descriptorsFor(guidance);
  const id = program ? focus[requirement!] : undefined;
  const shared = found.filter(
    (x) => (!program || x.id === id) && catalog.index[target]?.[x.id]?.length,
  );
  const excluded =
    program &&
    !shared.length &&
    guidance.subjects.find(
      (s) =>
        s.excludes?.includes(requirement!) &&
        (found.some((x) => x.id === s.descriptor) ||
          normalize(s.title) === normalize(code) ||
          (s.title === "Combined A&P" &&
            /^(A&P|ANATOMYANDPHYSIOLOGY)$/.test(normalize(code)))),
    );
  if (excluded) return link("excluded", excluded.note, excluded.descriptor);
  const direct =
    program &&
    guidance.notes.find(
      (n) =>
        n.match &&
        requirement === n.match.requirement &&
        source === n.match.campus &&
        normalize(code) === normalize(n.match.code),
    );
  if (direct && direct.match)
    return {
      ...link("note", direct.text, undefined, [direct.match.target]),
      origin: statusText(direct.status),
    };
  if (
    program &&
    guidance.subjects
      .find((s) => s.requirement === requirement)
      ?.listings?.some(
        (c) => c.campus === source && normalize(c.code) === normalize(code),
      )
  )
    return link(
      "note",
      "A course is listed for this subject. The program must verify supplemental credit.",
    );
  if (!shared.length) {
    if (program && found.length && found.every((x) => x.id !== id))
      return link(
        "different",
        "The listed descriptor does not match this requirement. Ask the receiving program about alternatives.",
        found[0].id,
      );
    return link(
      "unknown",
      "No shared designation in these files. Ask the receiving college to check the course outline. Missing coverage does not mean a denial.",
    );
  }
  const eligible = shared.filter((x) => covers(x.group, term));
  const linked = eligible.flatMap(({ id, group }) =>
    catalog.index[target][id]
      .filter((g) => covers(g, term))
      .map((g) => ({ id, group, destination: g })),
  );
  if (linked.length) {
    const ids = [...new Set(linked.map((x) => x.id))];
    const targets = [...new Set(linked.flatMap((x) => x.destination.codes))];
    return link(
      "shared",
      ids.join(", ") + " · " + term + " · " + targets.join(" or "),
      ids.join(", "),
      targets,
    );
  }
  const seq = shared.find((x) => x.group.sequence);
  if (seq && shared.every((x) => x.group.sequence))
    return link(
      "sequence",
      "This approval covers the full sequence (" +
        seq.group.codes.join(" + ") +
        "). One course alone cannot establish the match.",
      seq.id,
    );
  const waiting = shared[0];
  if (catalog.index[target][waiting.id].every((g) => g.sequence))
    return link(
      "sequence",
      "The receiving college lists a complete sequence. Staff must verify all members.",
      waiting.id,
    );
  return link(
    "term",
    termIndex(term) === null
      ? "Select the term when you took the course to check catalog dates."
      : "Check the catalog term or approval group with college staff. This record does not establish a match for that term.",
    waiting.id,
  );
}
export function candidateCodes(catalog: Catalog, campus: string, key?: string) {
  const source = college(campus);
  const guidance = guidanceFor(catalog);
  const ids = guidance.subjects
    .filter((s) => key && (s.requirement === key || s.excludes?.includes(key)))
    .map((s) => s.descriptor);
  const options = Object.entries(catalog.index[source] ?? {}).flatMap(
    ([id, groups]) =>
      !key || ids.includes(id) ? groups.flatMap((g) => g.codes) : [],
  );
  for (const { requirement, listings } of guidance.subjects)
    if (key && key === requirement)
      for (const c of listings ?? [])
        if (c.campus === source) options.push(c.code);
  for (const { match } of guidance.notes)
    if (match && source === match.campus && key === match.requirement)
      options.push(match.code);
  return [...new Set(options)].sort();
}

// Only a unique, term-valid match with a shared descriptor can resolve
// an abbreviated transfer title. A listing or code alone cannot do this.
export function supplementalMatch(
  c: { campus: string; code: string; title?: string; term: string },
  guide: Guidance,
  catalog?: Catalog,
): { title: string; descriptor?: string } | undefined {
  const subjects = guide.subjects.filter((s) => s.supplemental);
  const mapped = guide.courseMappings?.find(
    (m) =>
      m.supplement &&
      m.estimateCampus === c.campus &&
      normalize(m.code) === normalize(c.code),
  );
  if (mapped?.supplement) return { title: mapped.supplement };
  const normalized = (v: string) =>
    v
      .toLowerCase()
      .trim()
      .replace(/\bintro\b/g, "introduction")
      .replace(/\s+course$/, "")
      .replace(/[^a-z0-9]/g, "");
  const exact =
    c.title &&
    subjects.find((s) => normalized(s.title) === normalized(c.title!));
  const matches = catalog
    ? subjects.flatMap((s) => {
        if (!s.requirement || !s.descriptor) return [];
        const match = lookup(
          catalog,
          c.campus,
          catalog.school ?? lbcc,
          c.code,
          c.term,
          s.requirement,
        );
        return match.kind === "shared"
          ? [{ title: s.title, descriptor: s.descriptor }]
          : [];
      })
    : [];
  if (
    matches.length > 1 ||
    (exact && matches.length && exact.title !== matches[0].title)
  )
    return;
  return matches[0] ?? (exact ? { title: exact.title } : undefined);
}
