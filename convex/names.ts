// Keep each declared spelling intact. In particular, a preferred first name
// only inherits the legal surname, never a surname from another pair.
type Name = { firstName: string; lastName: string };
type ProfileNames = Partial<Name> & {
  preferredFirstName?: string;
  otherNames?: Name[];
};
export type NameMatch =
  "legal" | "preferred" | "other" | "different" | "unknown";

const normalize = (s = "") =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’‘.\p{Pd}]/gu, "")
    .trim()
    .replace(/\s+/g, " ");

export function duplicateNameRows(profile: ProfileNames) {
  const key = (first?: string, last?: string) =>
    JSON.stringify([normalize(first), normalize(last)]);
  const seen = new Set([
    key(profile.firstName, profile.lastName),
    key(profile.preferredFirstName, profile.lastName),
  ]);
  const duplicates: number[] = [];
  profile.otherNames?.forEach(({ firstName, lastName }, index) => {
    const pair = key(firstName, lastName);
    if (seen.has(pair)) duplicates.push(index);
    seen.add(pair);
  });
  return duplicates;
}

export function duplicateName(profile: ProfileNames) {
  return duplicateNameRows(profile).length > 0;
}

export function matchHolder(person: ProfileNames, holder?: string): NameMatch {
  if (!holder?.trim()) return "unknown";
  const parts = holder.split(",").map(normalize);
  if (parts.length > 2 || parts.some((p) => !p)) return "different";
  const [family, given] = parts;
  const full = given ? given + " " + family : family;
  function matches(firstName?: string, lastName?: string) {
    const first = normalize(firstName),
      last = normalize(lastName);
    if (!first || !last || (given && family !== last)) return false;
    // Allow middle names/initials in the document. No partial first names,
    // surname substrings, reordered pairs or inferred nicknames.
    return (
      full.length >= first.length + last.length + 1 &&
      full.startsWith(first + " ") &&
      full.endsWith(" " + last)
    );
  }
  if (matches(person.firstName, person.lastName)) return "legal";
  if (matches(person.preferredFirstName, person.lastName)) return "preferred";
  if (person.otherNames?.some((n) => matches(n.firstName, n.lastName)))
    return "other";
  return "different";
}

export function nameMatches(person: ProfileNames, holder: string) {
  const match = matchHolder(person, holder);
  return match !== "different" && match !== "unknown";
}
