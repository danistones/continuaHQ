import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api.js";
import {
  env,
  internalMutation,
  internalQuery,
  type ActionCtx,
} from "./_generated/server.js";
import type { Id } from "./_generated/dataModel";
import type { ObjectType } from "convex/values";
import { manualInput } from "./sessionModel.ts";
import { manualTarget } from "./infoSessions.ts";
import { clerkKey, attendanceIdentity } from "./clerkSync.ts";

const minute = 60_000;
const expiry = 10 * minute;
const challengeId = v.id("attendanceChallenges");
const expired = "This code is no longer valid. Request a new code.";
const failed =
  "Couldn’t send the attendance code. Check the email and try again.";
type Input = ObjectType<typeof manualInput>;
const digits = () => {
  const sample = new Uint32Array(1);
  do {
    crypto.getRandomValues(sample);
  } while (sample[0] >= 4294000000);
  return String(sample[0] % 1000000).padStart(6, "0");
};
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
async function digest(...fields: unknown[]) {
  // Domain-separated keys never leave this HTTP action.
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.CONTINUA_OWNER_CODE_HASH!),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(
    new Uint8Array(
      await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(JSON.stringify(["attendance-v1", ...fields])),
      ),
    ),
  );
}
function scope(sessionHash: string, nonce: string, input: Input) {
  return digest(
    "request",
    sessionHash,
    nonce,
    input.sessionId,
    input.programId,
    input.interestProgramId,
    input.revision,
    input.email,
    input.firstName,
    input.lastName,
    input.phone,
  );
}
export const purge = internalMutation({
  args: { id: challengeId },
  handler: async (ctx, { id }) => {
    if (await ctx.db.get(id)) await ctx.db.delete(id);
  },
});
export const reserve = internalMutation({
  args: {
    input: v.object(manualInput),
    scope: v.string(),
    emailDigest: v.string(),
    verifier: v.string(),
  },
  handler: async (ctx, { input, ...values }) => {
    const { user } = await manualTarget(ctx, input);
    const now = Date.now();
    const recent = await ctx.db
      .query("attendanceChallenges")
      .withIndex("by_recipient", (q) =>
        q.eq("emailDigest", values.emailDigest).gte("createdAt", now - expiry),
      )
      .order("desc")
      .take(5);
    if (recent.length >= 5 || (recent[0] && recent[0].createdAt > now - minute))
      throw new ConvexError(
        "Wait a minute before resending. A maximum of five codes can be sent in ten minutes.",
      );
    if (
      (
        await ctx.db
          .query("attendanceChallenges")
          .withIndex("by_sent", (q) => q.gte("createdAt", now - expiry))
          .take(100)
      ).length >= 100
    )
      throw new ConvexError(
        "Too many attendance codes requested. Try again later.",
      );
    for (const other of recent)
      if (!other.used) await ctx.db.patch(other._id, { used: true });
    const id = await ctx.db.insert("attendanceChallenges", {
      ...values,
      createdAt: now,
      attempts: 0,
      used: false,
    });
    await ctx.scheduler.runAfter(expiry, internal.sessionVerification.purge, {
      id,
    });
    return { id, hasAccount: !!user };
  },
});
export const redeem = internalMutation({
  args: {
    id: challengeId,
    scope: v.string(),
    candidate: v.string(),
    input: v.object(manualInput),
  },
  handler: async (ctx, { id, scope, candidate, input }) => {
    const row = await ctx.db.get(id);
    if (
      !row ||
      row.scope !== scope ||
      row.used ||
      row.createdAt + expiry <= Date.now() ||
      row.attempts >= 5
    )
      throw new ConvexError(expired);
    let mismatch = row.verifier.length ^ candidate.length;
    for (let i = 0; i < row.verifier.length; i++)
      mismatch |= row.verifier.charCodeAt(i) ^ candidate.charCodeAt(i);
    if (mismatch) {
      // Return, rather than throw, so unsuccessful attempts commit.
      await ctx.db.patch(id, { attempts: row.attempts + 1 });
      return {
        error:
          row.attempts === 4
            ? expired
            : "Incorrect verification code. Try again.",
      } as const;
    }
    const { user, email } = await manualTarget(ctx, input);
    await ctx.db.patch(id, { used: true });
    return { email, clerkId: user?.clerkUserId } as const;
  },
});

function delivery(email: string) {
  const key = clerkKey();
  const apiKey = env.RESEND_API_KEY?.trim();
  const test = key?.startsWith("sk_test_");
  const inbox = (env.STUDENT_EMAIL_TEST_TO || env.STAFF_EMAIL_TEST_TO)
    ?.trim()
    .toLowerCase();
  const from = test
    ? "preview@mail.continua.sh"
    : env.STUDENT_EMAIL_FROM?.trim() || env.STAFF_EMAIL_FROM?.trim();
  if (
    !key ||
    !apiKey?.startsWith("re_") ||
    !from ||
    !/^[\w.+-]+@(?:mail\.)?continua\.sh$/i.test(from)
  )
    throw new ConvexError(
      "Attendance email is unavailable. Check the mail settings.",
    );
  // Only the configured recipient or a clearly synthetic dev identity may
  // use the controlled test mailbox. Never redirect another person's code.
  if (
    test &&
    (!inbox ||
      (email !== inbox &&
        !/^[a-z0-9._-]+\+clerk_test@example\.com$/.test(email)))
  )
    throw new ConvexError(
      "Use the development inbox or a test address ending in +clerk_test@example.com.",
    );
  return { key, apiKey, from, to: test ? inbox! : email, test };
}
export const readiness = internalQuery({
  args: {},
  handler: async () => {
    if (env.CONVEX_CLOUD_URL !== "https://abundant-crocodile-963.convex.cloud")
      throw new ConvexError("Development only.");
    const { test } = delivery("student+clerk_test@example.com");
    return { test: !!test, ttl: expiry };
  },
});
export async function beginAttendance(
  ctx: ActionCtx,
  sessionHash: string,
  input: Input,
) {
  if (typeof input.email !== "string")
    throw new ConvexError("Enter the student's email.");
  const email = input.email.trim().toLowerCase();
  const nonce = hex(crypto.getRandomValues(new Uint8Array(24)));
  const bound = await scope(sessionHash, nonce, input);
  const otp = digits();
  const { id, hasAccount } = await ctx.runMutation(
    internal.sessionVerification.reserve,
    {
      input,
      scope: bound,
      emailDigest: await digest("address", email),
      verifier: await digest("code", bound, otp),
    },
  );
  try {
    const { apiKey, from, to, test } = delivery(email);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
        "Idempotency-Key": "attendance/" + id,
      },
      body: JSON.stringify({
        from: "Continua <" + from + ">",
        to: [to],
        subject:
          (test ? "[Development] " : "") +
          "Confirm your information session attendance",
        text:
          "Your Continua attendance code is " +
          otp +
          ".\n\nEnter this code with the administrator who is recording your attendance. " +
          (hasAccount
            ? ""
            : "Confirming creates your student account if needed. ") +
          "It expires in 10 minutes. This code cannot sign you in. If you didn't request this, ignore this message.",
      }),
    });
    if (!response.ok) throw new ConvexError(failed);
    return { id, nonce, test: !!test };
  } catch (e) {
    await ctx.runMutation(internal.sessionVerification.purge, { id });
    throw e instanceof ConvexError ? e : new ConvexError(failed);
  }
}

export async function confirmAttendance(
  ctx: ActionCtx,
  sessionHash: string,
  args: {
    id: Id<"attendanceChallenges">;
    nonce: string;
    otp: string;
    input: Input;
  },
) {
  const { id, nonce, otp, input } = args;
  if (
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp) ||
    !/^[a-f0-9]{48}$/.test(nonce)
  )
    throw new ConvexError("Enter the six-digit code.");
  const bound = await scope(sessionHash, nonce, input);
  const proof = await ctx.runMutation(internal.sessionVerification.redeem, {
    id,
    scope: bound,
    candidate: await digest("code", bound, otp),
    input,
  });
  if (proof.error) throw new ConvexError(proof.error);
  if (!proof.email) throw new ConvexError(expired);
  const { key } = delivery(proof.email);
  const identity = await attendanceIdentity(
    key,
    proof.email,
    proof.clerkId,
  ).catch(() => null);
  if (!identity)
    throw new ConvexError(
      "Couldn’t confirm an active student account for this email. Check the address before requesting a new code.",
    );
  for (let i = 0; i < 3; i++) {
    const saved = await ctx.runMutation(internal.infoSessions.addAttendee, {
      input,
      identity,
      sessionHash,
      confirmation: hex(
        crypto.getRandomValues(new Uint8Array(6)),
      ).toUpperCase(),
    });
    if (saved) return saved;
  }
  throw new ConvexError(
    "Couldn’t issue the attendance receipt. Request a new code.",
  );
}
