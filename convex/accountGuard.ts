import { env, type QueryCtx } from "./_generated/server.js";

// Keep a short-lived replay guard independent of the login and email.
export async function fingerprint(value: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function accountKey(token: string) {
  return fingerprint("closure-v1|" + env.CONVEX_CLOUD_URL + "|" + token);
}
export async function closure(ctx: QueryCtx, token: string) {
  const key = await accountKey(token);
  return ctx.db
    .query("deletionRequests")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
}
