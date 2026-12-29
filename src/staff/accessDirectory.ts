import { ConvexError } from "convex/values";
import type { AccessRow, StaffRole } from "../../convex/staffIdentity.ts";
import { roles } from "../../convex/staffChecks.ts";

export type DirectoryProgram = {
  id: string;
  institutionId: string;
  school: string;
  name: string;
  department: string;
};
export type Change = {
  operation: "pause" | "resume" | "role" | "add";
  id: string;
  revision: number;
  programId: string;
  role: StaffRole;
};
type Directory = { rows: AccessRow[]; programs: DirectoryProgram[] };
export const roleOptions = Object.entries(roles).map(([value, label]) => ({
  value,
  label,
}));
export const label = (p: DirectoryProgram) => p.school + " · " + p.department;
export const sameGroup = (p: DirectoryProgram, q: DirectoryProgram) =>
  p.institutionId === q.institutionId && p.department === q.department;
export const groups = (paths: DirectoryProgram[]) =>
  paths.filter((p, i) => paths.findIndex((q) => sameGroup(p, q)) === i);

export const member = (row: AccessRow) =>
  row.state === "active" || row.state === "paused";
const email = (r: AccessRow) => r.email.trim().toLowerCase();
// Group real memberships by their account. Only synthetic and legacy
// directories without account IDs fall back to display email.
export function assignments(rows: AccessRow[], selected: AccessRow) {
  return rows
    .filter(
      (r) =>
        member(r) &&
        (r.id === selected.id ||
          (r.accountId || selected.accountId
            ? r.accountId === selected.accountId
            : !!email(selected) && email(r) === email(selected))),
    )
    .sort(
      (a, b) => Number(b.id === selected.id) - Number(a.id === selected.id),
    );
}
export function pathwayNames(programs: DirectoryProgram[], row: AccessRow) {
  return (row.pathwayIds ?? [row.programId]).map(
    (id) => programs.find((p) => p.id === id)?.name ?? "Inactive pathway",
  );
}
export function choices(programs: DirectoryProgram[], assigned: AccessRow[]) {
  const ids = new Set(assigned.flatMap((r) => r.pathwayIds ?? [r.programId]));
  const held = programs.filter((p) => ids.has(p.id));
  return groups(programs).filter((p) => !held.some((q) => sameGroup(p, q)));
}

const scope = (programs: DirectoryProgram[], ids: string[]) =>
  JSON.stringify(
    ids
      .slice()
      .sort()
      .map((id) => {
        const p = programs.find((p) => p.id === id);
        return p ? [id, p.institutionId, p.school, p.department, p.name] : [id];
      }),
  );
export function assignmentKey(programs: DirectoryProgram[], row: AccessRow) {
  return JSON.stringify([
    row.id,
    row.accountId,
    row.programId,
    row.revision,
    row.role,
    row.state,
    row.name,
    row.email,
    scope(programs, row.pathwayIds ?? [row.programId]),
  ]);
}
export const groupKey = (
  programs: DirectoryProgram[],
  target: DirectoryProgram,
) =>
  scope(
    programs,
    programs.filter((p) => sameGroup(p, target)).map((p) => p.id),
  );

// Re-read before submit to catch a changed assignment or expanded program.
// Convex remains authoritative for eligibility, duplicates and revisions.
export async function saveAccess(
  change: Change,
  shown: Directory,
  refresh: () => Promise<Directory | undefined>,
  write: (change: Change) => Promise<unknown>,
) {
  const current = await refresh();
  if (!current)
    throw new ConvexError("Couldn’t refresh access. No change was sent.");
  const prior = shown.rows.find((r) => r.id === change.id);
  const row = current.rows.find((r) => r.id === change.id);
  const target = shown.programs.find((p) => p.id === change.programId);
  if (
    !prior ||
    !row ||
    !target ||
    !member(row) ||
    row.revision !== change.revision ||
    assignmentKey(shown.programs, prior) !==
      assignmentKey(current.programs, row) ||
    (change.operation === "add" &&
      (row.state !== "active" ||
        groupKey(shown.programs, target) !==
          groupKey(current.programs, target) ||
        !choices(current.programs, assignments(current.rows, row)).some(
          (p) => p.id === target.id,
        )))
  ) {
    throw new ConvexError(
      "Program access changed. Review the latest assignments and try again.",
    );
  }
  try {
    await write(change);
  } catch (e) {
    await refresh();
    throw e;
  }
  const saved = await refresh();
  if (!saved)
    throw new ConvexError(
      "Change saved. Refresh the directory to see the latest access.",
    );
  const result =
    change.operation === "add"
      ? saved.rows.find(
          (r) =>
            r.programId === target.id &&
            !current.rows.some((old) => old.id === r.id) &&
            member(r) &&
            (!email(row) || email(r) === email(row)),
        )
      : saved.rows.find((r) => r.id === row.id);
  const state =
    change.operation === "pause"
      ? "paused"
      : change.operation === "role"
        ? row.state
        : "active";
  if (
    !result ||
    result.state !== state ||
    result.role !== change.role ||
    (change.operation === "add" &&
      scope(saved.programs, result.pathwayIds ?? [result.programId]) !==
        groupKey(shown.programs, target))
  )
    throw new ConvexError(
      "Access changed during saving. Check the latest assignments.",
    );
}
