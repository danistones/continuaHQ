import type { School } from "../../convex/adnSchools.ts";

// Allow common spellings such as "L.A.", "Los Angeles", "Mt." and "Mount".
function searchKey(text: string) {
  return text
    .normalize("NFD")
    .toLowerCase()
    .replace(/\p{M}|\./gu, "")
    .replace(/\blos\s+angeles\b/g, "la")
    .replace(/\bmount\b/g, "mt")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

export function matchesSchool(school: School, query: string) {
  const key = searchKey(query);
  return (
    searchKey(school.name).includes(key) ||
    (!!school.alias && searchKey(school.alias).includes(key))
  );
}
