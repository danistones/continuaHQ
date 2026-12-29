import { ConvexError, v } from "convex/values";
import { env, internalQuery, type QueryCtx } from "./_generated/server.js";
import type { Doc } from "./_generated/dataModel";
import { clerkKey } from "./clerkSync.ts";
import { continuaId } from "./poolInterests.ts";

// An imported identity from another Clerk instance can share an address.
// Never use the email or a browser-supplied environment to determine scope.
export function localIdentity(user: Doc<"users">) {
  return (
    user.tokenIdentifier ===
    env.CLERK_JWT_ISSUER_DOMAIN + "|" + user.clerkUserId
  );
}

const clean = (input: string) =>
  input
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’‘.\p{Pd}]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const digits = (input: string) => input.replace(/\D/g, "");
function birthDate(input: string) {
  const us = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(input);
  if (us)
    return [us[3], us[1].padStart(2, "0"), us[2].padStart(2, "0")].join("-");
  return /^\d{4}-\d{2}-\d{2}$/.test(input) ? input : null;
}
function criteria(text: string) {
  const term = text.trim().toLowerCase();
  const key = clean(term);
  if (text.length > 254 || key.replace(/ /g, "").length < 2)
    throw new ConvexError("Enter at least two letters or digits.");
  const date = birthDate(term);
  const number = !date && /^[+()\d.\s–-]+$/.test(term) ? digits(term) : "";
  const fullEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(term);
  const parts = key.split(" ");
  const matches = (value: string) => {
    const normalized = clean(value);
    return parts.every((p) => normalized.includes(p));
  };
  return { term, key, fullEmail, date, number, matches };
}

async function lookup(
  ctx: QueryCtx,
  user: Doc<"users">,
  q: ReturnType<typeof criteria> | null,
) {
  if (!localIdentity(user)) return null;
  const profiles = await ctx.db
    .query("students")
    .withIndex("by_user", (i) => i.eq("userId", user._id))
    .take(2);
  const student =
    profiles.length === 1 && !profiles[0].retiredAt ? profiles[0] : undefined;
  const staffNames =
    user.role === "staff"
      ? (
          await ctx.db
            .query("programMemberships")
            .withIndex("by_user", (i) => i.eq("userId", user._id))
            .collect()
        ).flatMap((m) => (m.displayName && !m.retiredAt ? [m.displayName] : []))
      : [];
  const legal = [student?.firstName, student?.lastName]
    .filter(Boolean)
    .join(" ");
  const preferred = student?.preferredFirstName
    ? [student.preferredFirstName, student.lastName].filter(Boolean).join(" ")
    : "";
  const id = student ? await continuaId(student._id) : null;
  const ref = user._id.slice(-8).toUpperCase();
  function match() {
    if (!q) return "Tester status";
    if (q.fullEmail) return "Email"; // Already matched on the email index.
    if (q.date) return student?.dateOfBirth === q.date ? "Date of birth" : null;
    if (user.email?.toLowerCase().includes(q.term)) return "Email";
    if (q.term.includes("@")) return null;
    if (q.key === ref.toLowerCase()) return "Account ID";
    if (id && q.key.replace(/ /g, "") === clean(id)) return "Continua ID";
    if (q.number) {
      const phone = digits(student?.phone ?? "");
      const local =
        q.number.length === 11 && q.number.startsWith("1")
          ? q.number.slice(1)
          : q.number;
      if (local.length >= 4 && phone.endsWith(local)) return "Phone";
      if (
        [student?.mailing, student?.physical].some(
          (a) =>
            a && (a.zip.slice(0, 5) === q.number || digits(a.zip) === q.number),
        )
      )
        return "ZIP code";
      return null;
    }
    if (q.matches(legal)) return "Legal name";
    if (q.matches(preferred)) return "Preferred name";
    if (
      student?.otherNames?.some((n) =>
        q.matches(n.firstName + " " + n.lastName),
      )
    )
      return "Other name";
    if (staffNames.some(q.matches)) return "Staff name";
    for (const a of [student?.mailing, student?.physical]) {
      if (
        a &&
        q.matches(
          [a.street, a.unit, a.city, a.state, a.zip].filter(Boolean).join(" "),
        )
      )
        return "Address";
    }
    return null;
  }
  const matched = match();
  if (!matched) return null;
  // Keep raw Clerk identifiers, addresses, DOB and document contents out of the response.
  return {
    userId: user._id,
    ref,
    continuaId: id,
    email: user.email ?? null,
    name: legal || staffNames[0] || preferred || null,
    phoneLast4:
      student?.phone && digits(student.phone).length >= 4
        ? digits(student.phone).slice(-4)
        : null,
    role: user.role,
    status: user.status,
    tester: !!user.tester,
    testerVersion: user.testerVersion ?? 0,
    created: user.createdAt,
    matched,
    linkIssue: profiles.length > 1,
  };
}

// Search the source records without making a second store of personal data.
// Each request is bounded and reauthorised by the admin HTTP handler.
export const page = internalQuery({
  args: {
    text: v.string(),
    cursor: v.union(v.null(), v.string()),
    testersOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, { text, cursor, testersOnly }) => {
    if (!clerkKey())
      throw new ConvexError("Check the account directory configuration.");
    // An empty search is only valid for the explicitly limited Tester list.
    const q =
      testersOnly && !text.trim() && text.length <= 254 ? null : criteria(text);
    const issuer = env.CLERK_JWT_ISSUER_DOMAIN!;
    const users = ctx.db.query("users");
    const query = q?.fullEmail
      ? users.withIndex("by_email", (i) => i.eq("email", q.term))
      : testersOnly
        ? users.withIndex("by_tester_token", (i) =>
            i
              .eq("tester", true)
              .gte("tokenIdentifier", issuer + "|")
              .lt("tokenIdentifier", issuer + "}"),
          )
        : users.withIndex("by_token", (i) =>
            i
              .gte("tokenIdentifier", issuer + "|")
              .lt("tokenIdentifier", issuer + "}"),
          );
    const batch = await query.paginate({ cursor, numItems: 12 });
    // Exact email uses by_email and can include multiple identities.
    const candidates = testersOnly
      ? batch.page.filter((u) => u.tester === true)
      : batch.page;
    const hits = await Promise.all(candidates.map((u) => lookup(ctx, u, q)));
    return {
      rows: hits.filter((row) => row !== null),
      next: batch.isDone ? null : batch.continueCursor,
      environment:
        env.CONVEX_CLOUD_URL === "https://kindred-shark-107.convex.cloud"
          ? "Production"
          : "Development",
    };
  },
});
