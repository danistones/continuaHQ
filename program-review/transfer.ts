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
  index: Record<string, Record<string, Approval[]>>;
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
export const focus: Record<string, string> = {
  "science-anatomy": "BIOL 110 B",
  "science-physiology": "BIOL 120 B",
  "science-biology": "",
  english: "ENGL 100",
  math: "MATH 110",
  "points-development": "PSY 180",
};
export const genericNotes = {
  school: "long-beach-city-college",
  program: "rn",
  path: "adn",
  origin: "Program note · School confirmation pending",
  combined: {
    descriptor: "BIOL 115 S",
    code: "Combined A&P",
    accepted: false,
    detail:
      "LBCC Generic ADN requires separate anatomy and physiology courses. Combined A&P does not satisfy either requirement.",
  },
  microbiology: {
    campus: campusNames.ELAC,
    code: "MICRO 020",
    target: "BIOLOGY 2",
    requirement: "science-biology",
    detail:
      "ELAC MICRO 020 matches LBCC BIOLOGY 2 for planning. LBCC reviews the lab and transcript.",
  },
  ranking: {
    basis: "Matched prerequisites and supplemental courses with posted grades",
    exclude: ["language", "literature", "accounting", "advancedStatistics"],
  },
} as const;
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
  const program = target === lbcc && !!requirement;
  const found = groupsFor(catalog, source, code);
  const { combined, microbiology } = genericNotes;
  const id = program ? focus[requirement!] : undefined;
  const shared = found.filter(
    (x) => (!program || x.id === id) && catalog.index[target]?.[x.id]?.length,
  );
  if (
    program &&
    !shared.length &&
    (requirement === "science-anatomy" ||
      requirement === "science-physiology") &&
    (found.some((x) => x.id === combined.descriptor) ||
      /^(COMBINED)?(A&P|ANATOMYANDPHYSIOLOGY)$/.test(normalize(code)))
  )
    return link("excluded", combined.detail, combined.descriptor);
  if (
    program &&
    requirement === microbiology.requirement &&
    source === microbiology.campus &&
    normalize(code) === normalize(microbiology.code)
  )
    return link("note", microbiology.detail, undefined, [microbiology.target]);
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
  const options = Object.entries(catalog.index[source] ?? {}).flatMap(
    ([id, groups]) =>
      !key ||
      id === focus[key] ||
      (["science-anatomy", "science-physiology"].includes(key) &&
        id === genericNotes.combined.descriptor)
        ? groups.flatMap((g) => g.codes)
        : [],
  );
  if (
    source === genericNotes.microbiology.campus &&
    key === genericNotes.microbiology.requirement
  )
    options.push(genericNotes.microbiology.code);
  return [...new Set(options)].sort();
}
