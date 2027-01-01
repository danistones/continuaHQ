// Offline gallery only. No credentials or account writes are accepted here.
import type { Operation } from "./Accounts";
import type { AccessRow } from "../../convex/staffIdentity";

export function previewAccounts(staff: AccessRow[]) {
  const people = [
    {
      name: "Avery Brooks",
      role: "student",
      tester: true,
      email: "avery@college.example",
    },
    {
      name: "Alex Rivera",
      role: "student",
      tester: true,
      email: "alex@college.example",
    },
    {
      name: "Jordan Lee",
      role: "student",
      tester: false,
      email: "jordan@college.example",
    },
    ...staff
      .filter((row) => row.state === "active")
      .map((row) => ({
        name: row.name,
        email: row.email,
        role: "staff",
        tester: row.role === "program_coordinator",
      })),
  ].map((person, i) => ({
    ...person,
    userId: "demo-" + i,
    ref: "SAMPLE0" + i,
    created: Date.now() - (12 + i) * 86400000,
    phoneLast4: "010" + i,
    status: "active",
  }));
  return async function call<T>(op: Operation, args?: unknown): Promise<T> {
    const {
      text = "",
      testersOnly,
      userId,
    } = (args ?? {}) as {
      text?: string;
      testersOnly?: boolean;
      userId?: string;
    };
    if (op === "providerCleanup") {
      const asOf = Date.now();
      return {
        asOf,
        next: null,
        rows: Array.from({ length: 15 }, (_, i) => ({
          ref: "demo" + String(1000 + i),
          created: asOf - 60000 * (1 + i * 9),
          kind: i % 2 ? "job" : "upload",
          checking: i === 1,
          local: true,
          hasReference: i !== 4,
          receipt: i < 3 ? null : "sample02",
          deleted: i >= 3,
          state: i < 3 ? "pending" : "review",
          issue: i === 3 ? "rejected" : i === 5 ? "forbidden" : null,
          attempts: i % 3,
          due: i < 3 ? asOf + 60000 * (1 + i) : null,
        })),
      } as T;
    }
    if (op === "recentDeletions")
      return [
        {
          receipt: "sample02",
          created: Date.now() - 60000,
          state: "closed",
          clerkGone: true,
          provider: "review",
        },
        {
          receipt: "sample01",
          created: Date.now() - 3600000,
          state: "closed",
          clerkGone: true,
          provider: "clear",
        },
      ] as T;
    if (op === "searchAccounts") {
      const q = text.toLowerCase();
      const rows = people
        .filter((p) => !testersOnly || p.tester)
        .flatMap((p) => {
          const matched = !q
            ? "Tester status"
            : p.name.toLowerCase().includes(q)
              ? "Name"
              : p.email?.includes(q)
                ? "Email"
                : p.phoneLast4 === q
                  ? "Phone"
                  : q === "#" + p.ref.toLowerCase()
                    ? "Reference"
                    : null;
          return matched ? [{ ...p, matched }] : [];
        });
      return { rows, next: null, environment: "Preview" } as T;
    }
    const person = people.find((row) => row.userId === userId);
    if (op === "previewDeletion" && person) {
      const student = person.role === "student";
      return {
        ...person,
        reference: person.ref,
        environment: "Preview",
        profile: student,
        documents: student ? 4 : 0,
        drafts: student ? 1 : 0,
        submitted: 0,
        packets: 0,
        assignments: student ? 0 : 1,
        blocked: null,
      } as T;
    }
    throw new Error("Account changes are disabled in this preview.");
  };
}
