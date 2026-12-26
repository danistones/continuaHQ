// Other colleges can reuse the same pathway codes. Only check the seeded pilot.
export function pilotPathways(programs) {
  const paths = programs.filter(
    (p) =>
      p.schoolCode === "long-beach-city-college" &&
      (p.code === "adn" || p.code === "lvn-rn"),
  );
  if (paths.length !== 2 || new Set(paths.map((p) => p.code)).size !== 2)
    throw Error("Missing LBCC pathway. Check setup before inviting staff.");
  return paths;
}
