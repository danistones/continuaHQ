const routes = [
  ["Overview", "#overview"],
  ["Staff", "#staff"],
  ["Accounts", "#accounts"],
  ["Provider cleanup", "#provider-cleanup"],
  ["Program rules", "#program-rules"],
  ["Cohorts", "#cohorts"],
  ["Info sessions", "#info-sessions"],
  ["Brand kit", "#brand-kit"],
  ["Activity", "#activity"],
] as const;

export function adminTab(hash: string) {
  if (hash === "#info-sessions/analytics") return "Info sessions";
  return routes.find(([, fragment]) => fragment === hash)?.[0] ?? "Overview";
}

export function adminHash(tab: string) {
  return routes.find(([name]) => name === tab)?.[1] ?? "#overview";
}
