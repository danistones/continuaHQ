"use node";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { v } from "convex/values";
import { internalAction, type ActionCtx } from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import type { Id } from "./_generated/dataModel";

type Kind = "upload" | "job";
type Task = Id<"deletionTasks">;
type Outcome = "review" | "retry" | "check" | "done";
function key() {
  const secret = process.env.REDUCTO_CLEANUP_KEY || process.env.REDUCTO_API_KEY;
  if (!secret) throw Error("Missing cleanup key.");
  return createHash("sha256")
    .update("continua-provider-v1:" + secret)
    .digest();
}
const binding = (id: Task, kind: Kind) =>
  Buffer.from([process.env.CONVEX_CLOUD_URL, id, kind].join("|"));
function valid(value: string, kind: Kind) {
  return (
    typeof value === "string" &&
    (kind === "upload"
      ? /^(?:reducto:\/\/)?[A-Za-z0-9_-]{1,250}$/
      : /^[A-Za-z0-9_-]{1,250}$/
    ).test(value)
  );
}
export async function remember(
  ctx: ActionCtx,
  id: Task,
  kind: Kind,
  value: string,
) {
  if (!valid(value, kind)) throw Error("Invalid provider response.");
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(binding(id, kind));
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  const handle = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64",
  );
  await ctx.runMutation(internal.providerTasks.register, { id, handle });
}
function unpack(id: Task, kind: Kind, sealed: string) {
  const data = Buffer.from(sealed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
  decipher.setAAD(binding(id, kind));
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    decipher.update(data.subarray(28)),
    decipher.final(),
  ]).toString("utf8");
}

async function erase(
  kind: Kind,
  handle: string,
  checking: boolean,
): Promise<Outcome> {
  const secret = process.env.REDUCTO_API_KEY;
  if (!secret || !valid(handle, kind)) return "review";
  const poll = checking && kind === "job";
  const url =
    "https://platform.reducto.ai/" +
    kind +
    "/" +
    encodeURIComponent(handle) +
    (kind === "job" && !poll ? "?include_persisted=true" : "");
  try {
    const reply = await fetch(url, {
      method: poll ? "GET" : "DELETE",
      headers: { Authorization: "Bearer " + secret },
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
    if (kind === "job" && reply.status === 410) return "done";
    if ([401, 403, 404, 422].includes(reply.status)) return "review";
    if (poll) {
      // Do not read or retain document content returned by an unsuccessful poll.
      await reply.body?.cancel();
      return reply.ok ? "retry" : "check";
    }
    if (kind === "job" && reply.status === 409) return "check";
    if (!reply.ok) return "retry";
    const receipt = await reply.json();
    if (kind === "job") return receipt.job_id === handle ? "check" : "review";
    return reply.status === 200 && receipt.file_id === handle
      ? "done"
      : "review";
  } catch {
    return checking ? "check" : "retry";
  }
}

export async function clean(ctx: ActionCtx, id: Task, generation: number) {
  const task = await ctx.runQuery(internal.providerTasks.get, {
    id,
    generation,
  });
  if (!task) return false;
  let outcome: Outcome = "review";
  try {
    const value = unpack(id, task.kind, task.handle);
    outcome = await erase(task.kind, value, task.checking);
  } catch {
    /* cannot decrypt after key change, require operator review */
  }
  await ctx.runMutation(internal.providerTasks.result, {
    id,
    generation,
    outcome,
  });
  return outcome === "done" || outcome === "check";
}
export const retry = internalAction({
  args: { id: v.id("deletionTasks"), generation: v.number() },
  handler: async (ctx, { id, generation }): Promise<void> => {
    await clean(ctx, id, generation);
  },
});
