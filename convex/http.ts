import { beginAttendance, confirmAttendance } from "./sessionVerification.ts";
import { Webhook } from "svix";
import { clerkKey } from "./clerkSync.ts";
import { httpRouter } from "convex/server";
import { ConvexError } from "convex/values";
import { internal } from "./_generated/api.js";
import { env, httpAction } from "./_generated/server.js";
import { configured, lifetime } from "./ownerGate.ts";

const router = httpRouter();
const live = "https://kindred-shark-107.convex.cloud";
const development = "https://abundant-crocodile-963.convex.cloud";
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
async function digest(value: string) {
  return hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
}

// No cookies, redirects or Clerk tokens. Accept only the admin app. Pass
// digests to the serialized rate limiter and only validated business data
// to the fixed set of internal functions below.
const owner = httpAction(async (ctx, request): Promise<Response> => {
  const origin = request.headers.get("Origin");
  const allowed =
    env.CONVEX_CLOUD_URL === live
      ? origin === "https://continua.sh"
      : env.CONVEX_CLOUD_URL === development &&
        (origin === "http://localhost:3000" ||
          origin === "http://127.0.0.1:3000" ||
          origin === "http://localhost:3026" ||
          origin === "http://127.0.0.1:3026" ||
          origin === "http://localhost:3016" ||
          origin === "http://127.0.0.1:3016");
  if (!origin || !allowed) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
  };
  const reply = (status: number, data: unknown = null) =>
    Response.json(data ?? null, { status, headers });
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (!configured()) return reply(503);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return reply(415);
  const limit = new URL(request.url).search === "?brand=1" ? 1450000 : 300000;
  if (Number(request.headers.get("content-length")) > limit) return reply(413);
  const raw = await request.text();
  if (raw.length > limit) return reply(413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return reply(400);
  }
  if (!input || typeof input.op !== "string") return reply(400);
  const { op, args = {}, code, session } = input;
  if (raw.length > 300000 && op !== "saveBrandKit") return reply(413);
  if (!args || typeof args !== "object" || Array.isArray(args))
    return reply(400);
  // Every operation after sign-in validates the same revocable session.
  // Background reads and writes do not extend it or need the sign-in code.
  const operation =
    op === "open" || op === "lock" || op === "extend" ? op : "session";
  const token =
    operation === "open"
      ? hex(crypto.getRandomValues(new Uint8Array(32)))
      : session;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))
    return reply(401);
  const sessionHash = await digest(
    "session:" + token + ":" + env.CONTINUA_OWNER_CODE_HASH,
  );
  const verifyCode =
    op === "confirmDeletion" || op === "setTester" || op === "resetTestAccount";
  const secret =
    (operation === "open" || verifyCode) && typeof code === "string"
      ? code.trim().toUpperCase().replaceAll("-", "")
      : "";
  const candidate = /^[A-HJ-NP-Z2-9]{16}$/.test(secret)
    ? await digest("continua-owner-v1:" + env.CONVEX_CLOUD_URL + ":" + secret)
    : "";
  const status = await ctx.runMutation(internal.ownerGate.authorize, {
    operation: verifyCode ? "verify" : operation,
    sessionHash,
    candidate,
  });
  if (status !== 200) return reply(status);
  try {
    switch (op) {
      case "open":
        return reply(200, { session: token, lifetime });
      case "extend":
        return reply(200, { lifetime });
      case "lock":
        return reply(200);
      case "searchAccounts":
        return reply(
          200,
          await ctx.runQuery(internal.accountSearch.page, args),
        );
      case "setTester":
        return reply(
          200,
          await ctx.runMutation(internal.testAccounts.setTester, {
            ...args,
            sessionHash,
          }),
        );
      case "resetTestAccount":
        return reply(
          200,
          await ctx.runAction(internal.testAccounts.resetVerified, {
            ...args,
            sessionHash,
          }),
        );
      case "previewDeletion":
        return reply(
          200,
          await ctx.runQuery(internal.accountDeletion.preview, {
            ...args,
            sessionHash,
          }),
        );
      case "confirmDeletion":
        return reply(
          200,
          await ctx.runAction(internal.accountDeletion.confirmVerified, {
            ...args,
            sessionHash,
          }),
        );
      case "pdfUploadHealth":
        return reply(200, await ctx.runQuery(internal.pdfMonitor.status, {}));
      case "providerCleanup":
        return reply(
          200,
          await ctx.runQuery(internal.providerTasks.dashboard, args),
        );
      case "recentDeletions":
        return reply(
          200,
          await ctx.runQuery(internal.accountDeletion.recent, {}),
        );
      case "directory":
        return reply(200, {
          ...(await ctx.runQuery(internal.admin.directory, {})),
          metricsAvailable: true,
          testerFilterAvailable: true,
        });
      case "metrics":
        return reply(200, await ctx.runAction(internal.metrics.overview, args));
      case "saveRate":
        return reply(
          200,
          await ctx.runMutation(internal.metrics.saveRate, args),
        );
      case "board":
        return reply(200, await ctx.runQuery(internal.staff.ownerBoard, args));
      case "setupPilot":
        return reply(200, await ctx.runMutation(internal.admin.setupPilot, {}));
      case "checkInvite":
        return reply(200, await ctx.runQuery(internal.admin.checkInvite, args));
      case "invite":
        return reply(200, await ctx.runAction(internal.admin.invite, args));
      case "cancel":
        return reply(200, await ctx.runAction(internal.admin.cancel, args));
      case "manage":
        return reply(200, await ctx.runMutation(internal.admin.manage, args));
      case "saveRules":
        return reply(
          200,
          await ctx.runMutation(internal.staff.ownerSaveRules, args),
        );
      case "infoSessions":
        return reply(200, await ctx.runQuery(internal.infoSessions.list, args));
      case "brandKit":
        return reply(
          200,
          await ctx.runQuery(internal.collegeBrands.read, args),
        );
      case "saveBrandKit": {
        const kit = await ctx.runAction(internal.collegeBrands.save, args);
        return kit
          ? reply(200, kit)
          : reply(409, {
              message:
                "This kit changed. Reload the latest version before saving.",
            });
      }
      case "sessionExport":
        return reply(
          200,
          await ctx.runMutation(internal.collegeAttendance.adminExport, args),
        );
      case "sessionExportStarted":
        return reply(
          200,
          await ctx.runMutation(internal.collegeAttendance.adminStarted, args),
        );
      case "sessionExportHistory":
        return reply(
          200,
          await ctx.runQuery(internal.collegeAttendance.exportHistory, args),
        );
      case "sessionRoster":
        return reply(
          200,
          await ctx.runQuery(internal.infoSessions.roster, args),
        );
      case "findSessionCode":
        return reply(
          200,
          await ctx.runQuery(internal.infoSessions.findCode, args),
        );
      case "beginAttendance":
        return reply(200, await beginAttendance(ctx, sessionHash, args));
      case "confirmAttendance":
        return reply(200, await confirmAttendance(ctx, sessionHash, args));
      case "sessionAnalytics":
        return reply(
          200,
          await ctx.runQuery(internal.infoSessions.analytics, args),
        );
      case "sessionConversion":
        return reply(
          200,
          await ctx.runQuery(internal.infoSessions.conversion, args),
        );
      case "verifyCheckIn":
        return reply(
          200,
          await ctx.runQuery(internal.infoSessions.verify, args),
        );
      case "saveSession":
        return reply(
          200,
          await ctx.runMutation(internal.infoSessions.save, args),
        );
      case "changeSession":
        return reply(
          200,
          await ctx.runMutation(internal.infoSessions.change, {
            ...args,
            token: hex(crypto.getRandomValues(new Uint8Array(16))),
          }),
        );
      case "saveCohort":
        return reply(
          200,
          await ctx.runMutation(internal.staff.saveCohort, args),
        );
      case "updateCheck":
        return reply(
          200,
          await ctx.runMutation(internal.staff.ownerUpdateCheck, args),
        );
      case "confirmRules":
        return reply(
          200,
          await ctx.runMutation(internal.staff.ownerConfirmRules, args),
        );
      default:
        return reply(400);
    }
  } catch (error) {
    if (error instanceof ConvexError && typeof error.data === "string")
      return reply(409, { message: error.data });
    return reply(400);
  }
});
router.route({ path: "/admin", method: "POST", handler: owner });
router.route({ path: "/admin", method: "OPTIONS", handler: owner });
// Preserve compatibility during a rolling release and for existing tools.
router.route({ path: "/owner", method: "POST", handler: owner });
router.route({ path: "/owner", method: "OPTIONS", handler: owner });
router.route({
  path: "/clerk/events",
  method: "POST",
  handler: httpAction(async (ctx, request): Promise<Response> => {
    const secret = env.CLERK_WEBHOOK_SIGNING_SECRET;
    if (!secret || !env.CLERK_INSTANCE_ID || !clerkKey())
      return new Response(null, { status: 503 });
    if (Number(request.headers.get("content-length")) > 65536)
      return new Response(null, { status: 413 });
    let event;
    try {
      const body = await request.text();
      if (body.length > 65536) return new Response(null, { status: 413 });
      new Webhook(secret).verify(
        body,
        Object.fromEntries(request.headers.entries()),
      );
      event = JSON.parse(body);
    } catch {
      return new Response(null, { status: 400 });
    }
    if (
      event?.instance_id !== env.CLERK_INSTANCE_ID ||
      event.object !== "event"
    )
      return new Response(null, { status: 403 });
    if (event.type !== "user.deleted")
      return new Response(null, { status: 204 });
    const id = event.data?.id;
    if (
      event.data?.deleted !== true ||
      typeof id !== "string" ||
      !/^user_[A-Za-z0-9]+$/.test(id)
    )
      return new Response(null, { status: 400 });
    await ctx.runMutation(internal.accountDeletion.clerkDeleted, {
      instance: event.instance_id,
      subject: id,
    });
    return new Response(null, { status: 204 });
  }),
});
export default router;
