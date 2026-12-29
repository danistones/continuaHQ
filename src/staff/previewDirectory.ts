// Only imported in the offline synthetic build.
import { ConvexError } from "convex/values";
import {
  inviteError,
  lifetime,
  normalizeInvite,
  type AccessRow,
} from "../../convex/staffIdentity.ts";
import { roles } from "../../convex/staffChecks.ts";
import type { DirectoryProps } from "./StaffDirectory";
import type { Board } from "./model.ts";
export function scopeOf(id: string) {
  return id === "demo-adn"
    ? {
        institutionId: "example",
        school: "Example College",
        department: "Nursing",
      }
    : {
        institutionId: "lbcc",
        school: "Long Beach City College",
        department: id === "dental" ? "Dental Hygiene" : "Nursing",
      };
}
export const covers = (r: AccessRow, id: string) =>
  r.pathwayIds?.includes(id) ?? r.programId === id;
export function initialEntries(boards: Board[]): AccessRow[] {
  const now = Date.now();
  const pathwayIds = boards.slice(0, 2).map((b) => b.programId);
  return [
    ...boards.slice(0, 1).flatMap((b) =>
      b.members.map((m, i) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        email: m.name.toLowerCase().replace(" ", ".") + "@college.example",
        programId: b.programId,
        pathwayIds,
        state: "active" as const,
        revision: 1,
        updatedAt: now - (i + 3) * 86400000,
      })),
    ),
    {
      id: "example-pending",
      name: "Elena Park",
      email: "elena.park@college.example",
      programId: boards[0].programId,
      pathwayIds,
      role: "program_co_director",
      state: "pending",
      revision: 0,
      updatedAt: now - 86400000,
      expiresAt: now - 86400000 + lifetime,
    },
    {
      id: "example-paused",
      name: "Jordan Cruz",
      email: "jordan.cruz@college.example",
      programId: boards[0].programId,
      pathwayIds,
      role: "program_administrator",
      state: "paused",
      revision: 1,
      updatedAt: now - 7 * 86400000,
    },
  ];
}

export function syntheticDirectory(
  boards: Board[],
  rows: AccessRow[],
  save: (r: AccessRow[], program: string, event: string) => void,
  open: (r: AccessRow) => void,
): DirectoryProps {
  function update(entry: AccessRow, event: string) {
    save(
      [
        { ...entry, updatedAt: Date.now() },
        ...rows.filter((r) => r.id !== entry.id),
      ],
      entry.programId,
      event,
    );
  }
  const programs = boards.map((b) => ({
    id: b.programId,
    ...scopeOf(b.programId),
    name: b.name,
  }));
  const paths = (id: string) => {
    const p = scopeOf(id);
    return programs
      .filter(
        (q) =>
          q.institutionId === p.institutionId && q.department === p.department,
      )
      .map((q) => q.id);
  };
  return {
    programs,
    rows,
    canSend: true,
    async checkInvite(email) {
      const matches = rows.filter((r) => r.email === email);
      const member =
        matches.find((r) => r.state === "active") ??
        matches.find((r) => r.state === "paused");
      if (member) return { kind: "staff", id: member.id, name: member.name };
      const pending = matches.find(
        (r) => r.state === "pending" && r.expiresAt! > Date.now(),
      );
      return pending
        ? { kind: "pending", expiresAt: pending.expiresAt! }
        : { kind: "available" };
    },
    async invite(input) {
      const a = normalizeInvite(input),
        issue = inviteError(a);
      if (issue) throw new ConvexError(issue);
      if (
        rows.some(
          (r) =>
            r.email === a.email &&
            (r.state === "active" ||
              r.state === "paused" ||
              (r.state === "pending" && r.expiresAt! > Date.now())),
        )
      )
        throw new ConvexError(
          "This address already has an invitation or membership. Manage the existing row.",
        );
      update(
        {
          id: "invite-" + Date.now(),
          email: a.email,
          name: a.firstName + " " + a.lastName,
          role: a.role,
          programId: a.programId,
          pathwayIds: paths(a.programId),
          state: "pending",
          revision: 0,
          updatedAt: Date.now(),
          expiresAt: Date.now() + lifetime,
        },
        "Invited " + roles[a.role],
      );
    },
    async cancel(id) {
      const r = rows.find((r) => r.id === id && r.state === "pending");
      if (!r)
        throw new ConvexError("This invitation has already been resolved.");
      update({ ...r, state: "revoked" }, "Revoked staff invitation");
      return true;
    },
    async manage(a) {
      const r = rows.find((r) => r.id === a.id && r.revision === a.revision);
      if (!r) throw new ConvexError("Reopen the staff entry.");
      if (a.operation === "add") {
        if (
          rows.some(
            (m) =>
              m.email === r.email &&
              covers(m, a.programId) &&
              ["active", "paused"].includes(m.state),
          )
        )
          throw new ConvexError(
            "Manage the existing assignment for this program.",
          );
        update(
          {
            ...r,
            id: "member-" + Date.now(),
            role: a.role,
            programId: a.programId,
            pathwayIds: paths(a.programId),
            revision: 1,
          },
          "Granted program access · " + roles[a.role],
        );
      } else {
        update(
          {
            ...r,
            revision: r.revision + 1,
            state:
              a.operation === "pause"
                ? "paused"
                : a.operation === "resume"
                  ? "active"
                  : r.state,
            role: a.operation === "role" ? a.role : r.role,
          },
          a.operation === "pause"
            ? "Revoked access"
            : a.operation === "resume"
              ? "Restored access"
              : "Changed role · " + roles[a.role],
        );
      }
    },
    preview: {
      open,
      accept(row) {
        const prior = rows.find((r) => r.id === row.id);
        if (
          !prior ||
          prior.state !== "pending" ||
          !prior.expiresAt ||
          prior.expiresAt <= Date.now()
        )
          throw new ConvexError("Invitation unavailable.");
        const entry: AccessRow = {
          ...prior,
          state: "active",
          expiresAt: undefined,
          revision: 1,
        };
        update(entry, "Accepted invitation · " + roles[entry.role]);
        open(entry);
      },
    },
  };
}
