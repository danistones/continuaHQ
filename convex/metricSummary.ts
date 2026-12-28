import type { Doc } from "./_generated/dataModel.js";
type Run = Omit<
  Doc<"readerUsage">,
  "_id" | "_creationTime" | "at" | "historical"
> & { historical?: boolean };
export async function readerCode(studentId: string) {
  const bytes = new TextEncoder().encode("reader-usage-v1:" + studentId);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash.subarray(0, 6), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
type Rate = Pick<Doc<"readerPricing">, "usd" | "unit">;
function bucket() {
  return {
    runs: 0,
    historical: 0,
    measured: 0,
    failed: 0,
    pages: 0,
    pageReports: 0,
    credits: 0,
    creditReports: 0,
    priced: 0,
    usd: 0,
    duration: 0,
    cleanupIssues: 0,
  };
}
type Usage = ReturnType<typeof bucket>;
function count(row: Usage, event: Run, rate: Rate) {
  row.runs++;
  if (event.historical) row.historical++;
  else {
    row.measured++;
    if (event.failed) row.failed++;
    if (event.cleanupFailed) row.cleanupIssues++;
    row.duration += event.duration ?? 0;
  }
  if (event.pages != null) {
    row.pages += event.pages;
    row.pageReports++;
  }
  if (event.credits != null) {
    row.credits += event.credits;
    row.creditReports++;
  }
  const units = rate.unit === "page" ? event.pages : event.credits;
  if (units != null) {
    row.priced++;
    row.usd = (rate.unit === "page" ? row.pages : row.credits) * rate.usd;
  }
}
export function summarize(runs: Run[], rate: Rate, provisional = false) {
  const total = bucket();
  const people = new Set<string>();
  const processes = new Map<
    Run["process"],
    { students: Set<string>; totals: Usage }
  >();
  const pairs = new Map<
    string,
    { student: string; process: Run["process"]; totals: Usage }
  >();
  for (const run of runs) {
    const { student, process } = run;
    if (student) people.add(student);
    const group = processes.get(process) ?? {
      students: new Set<string>(),
      totals: bucket(),
    };
    if (student) group.students.add(student);
    processes.set(process, group);
    if (!student) {
      count(total, run, rate);
      count(group.totals, run, rate);
      continue;
    }
    const key = student + "/" + process;
    const pair = pairs.get(key) ?? { student, process, totals: bucket() };
    pairs.set(key, pair);
    for (const row of [total, group.totals, pair.totals]) count(row, run, rate);
  }
  return {
    rate,
    provisional,
    total,
    students: people.size,
    processes: Array.from(processes, ([process, group]) => ({
      process,
      students: group.students.size,
      ...group.totals,
    })),
    breakdown: Array.from(pairs.values(), ({ student, process, totals }) => ({
      student,
      process,
      ...totals,
    })),
  };
}
