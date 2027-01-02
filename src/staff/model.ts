import type { FunctionArgs, FunctionReturnType } from "convex/server";
import type { api, internal } from "../../convex/_generated/api";
import type { Applicant } from "../../convex/poolModel.ts";
export type Board = FunctionReturnType<typeof api.staff.board>;
export type Commands = {
  confirmEnrollment?: (
    args: FunctionArgs<typeof api.staff.confirmEnrollment>,
  ) => Promise<unknown>;
  confirmRules?: (revision: number) => Promise<unknown>;
  saveCohort: (
    args: Omit<FunctionArgs<typeof internal.staff.saveCohort>, "programId">,
  ) => Promise<unknown>;
  saveRules: (
    args: Omit<FunctionArgs<typeof api.staff.saveRules>, "programId">,
  ) => Promise<unknown>;
};
export const memberName = (d: Board, id: string) =>
  id === "owner"
    ? "Continua admin"
    : (d.members.find((m) => m.id === id)?.name ?? "Former staff");
export const day = (at: number) =>
  new Date(at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export type Program = {
  institutionId?: string;
  school?: string;
  department?: string;
  value: string;
  label: string;
  cohorts?: string[];
  templates?: Board["rules"]["criteria"];
};
export const initial = {
  query: "",
  program: "all",
  cohort: "all",
  stage: "all",
  status: "all",
  attendance: "all",
  corrections: "all",
  access: "all",
};
export type Sort =
  | "name"
  | "stage"
  | "documented"
  | "projected"
  | "submittedAt"
  | "status"
  | "attendedOn";
// Classify only the result of the authorized staff query. Never infer
// permission from a student's name, attendance or completion stage.
export function recordAccess(row: Applicant) {
  if (row.packetId) return "signed";
  if (row.recordAccess) return row.recordAccess;
  // Existing deployments return the grade estimate only after checking the
  // grant. Keep unknown/legacy result types private during a rolling release.
  if (
    row.programId &&
    (row.score ||
      ["No evidence", "Check evidence", "No rubric"].includes(row.reason))
  )
    return "shared";
  return "limited";
}
export function filterPool(
  rows: Applicant[],
  filters: typeof initial,
  sort: Sort | null,
  desc: boolean,
) {
  const matches = (key: string, current: string) =>
    key === "all" || key === current;
  const list = rows.filter(
    (r) =>
      (r.name.toLowerCase().includes(filters.query.trim().toLowerCase()) ||
        (!!r.continuaId &&
          !!filters.query.replace(/[\s-]/g, "") &&
          r.continuaId
            .replace(/-/g, "")
            .includes(filters.query.toUpperCase().replace(/[\s-]/g, "")))) &&
      matches(
        filters.attendance ?? "all",
        r.attendedOn ? "attended" : "absent",
      ) &&
      (filters.corrections !== "open" || !!r.outstandingNotes) &&
      matches(filters.access ?? "all", recordAccess(r)) &&
      matches(filters.program, r.programId ?? "none") &&
      matches(filters.cohort, r.cohort ? "term:" + r.cohort : "none") &&
      matches(filters.stage, String(r.stage)) &&
      matches(filters.status, r.status),
  );
  if (!sort) return list;
  const value = (r: Applicant) =>
    sort === "documented" || sort === "projected" ? r.score?.[sort] : r[sort];
  return list.sort((a, b) => {
    const x = value(a),
      y = value(b);
    if (x == null || y == null) return Number(x == null) - Number(y == null);
    return (
      (desc ? -1 : 1) *
      (typeof x === "number" ? x - Number(y) : x.localeCompare(String(y)))
    );
  });
}
