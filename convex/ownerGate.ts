import { v, type ObjectType, type PropertyValidators } from "convex/values";
import {
  env,
  internalMutation,
  type QueryCtx,
  type MutationCtx,
} from "./_generated/server.js";

// The trusted flag is closed over by registered internal functions. It is
// never a client argument or a Clerk claim, even for an existing student.
function operation<C>() {
  return <A extends PropertyValidators, R>(spec: {
      args: A;
      handler: (ctx: C, args: ObjectType<A>, owner: boolean) => Promise<R>;
    }) =>
    (owner: boolean) => ({
      args: spec.args,
      handler: (ctx: C, args: ObjectType<A>) => spec.handler(ctx, args, owner),
    });
}
export const scopedRead = operation<QueryCtx>();
export const scopedWrite = operation<MutationCtx>();

export const lifetime = 60 * 60_000;
const maximum = 8 * lifetime;
const windowMs = 10 * 60_000;
export function configured() {
  return /^[a-f0-9]{64}$/.test(env.CONTINUA_OWNER_CODE_HASH ?? "");
}
function equal(a: string, b: string) {
  if (a.length !== 64 || b.length !== 64) return false;
  let diff = 0;
  for (let i = 0; i < 64; ++i) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
// One admin, one live session. Serialize failures across all callers. Return
// a status instead of throwing so failed attempts commit to the database.
export const authorize = internalMutation({
  args: {
    operation: v.union(
      v.literal("open"),
      v.literal("session"),
      v.literal("verify"),
      v.literal("extend"),
      v.literal("lock"),
    ),
    sessionHash: v.string(),
    candidate: v.optional(v.string()),
  },
  handler: async (ctx, { operation, sessionHash, candidate }) => {
    if (!configured()) return 503;
    const now = Date.now();
    const row = await ctx.db.query("ownerAccess").unique();
    if (operation !== "open") {
      if (!row || row.expiresAt <= now || !equal(row.sessionHash, sessionHash))
        return 401;
      if (operation === "lock") {
        await ctx.db.patch(row._id, { sessionHash: "", expiresAt: 0 });
        return 200;
      }
      if (operation === "session") return 200;
      // Background refreshes never extend a session. Preserve the original
      // hard stop, including for a dashboard opened before this change.
      if (operation === "extend") {
        const end = row.hardStop ?? row.expiresAt;
        await ctx.db.patch(row._id, {
          expiresAt: Math.min(end, now + lifetime),
        });
        return 200;
      }
    }
    const recent = (row?.failures ?? []).filter((at) => at > now - windowMs);
    if (recent.length >= 5) return 429;
    const valid = equal(candidate ?? "", env.CONTINUA_OWNER_CODE_HASH!);
    if (operation === "verify" && row) {
      await ctx.db.patch(row._id, { failures: valid ? [] : [...recent, now] });
      return valid ? 200 : 403;
    }
    const next = {
      sessionHash: valid ? sessionHash : (row?.sessionHash ?? ""),
      hardStop: valid ? now + maximum : row?.hardStop,
      expiresAt: valid ? now + lifetime : (row?.expiresAt ?? 0),
      failures: valid ? [] : [...recent, now],
    };
    if (row) await ctx.db.replace(row._id, next);
    else await ctx.db.insert("ownerAccess", next);
    return valid ? 200 : 403;
  },
});
