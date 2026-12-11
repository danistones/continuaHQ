// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";
import { registerCore } from "../node_modules/@convex-dev/auth/src/testing/core";
import { registerPassword } from "../node_modules/@convex-dev/auth/src/testing/password";
import { registerUsername } from "../node_modules/@convex-dev/auth/src/testing/username";
import { SESSION_FIXTURES } from "../fixtures/sessions";
import type { Id } from "./_generated/dataModel";

const modules = import.meta.glob("./**/*.ts");

function setup() {
  const t = convexTest(schema, modules);
  registerCore(t, "auth");
  registerPassword(t, "authPassword");
  registerUsername(t, "authUsername");
  return t;
}

async function signedIn(
  t: ReturnType<typeof setup>,
  input: { email: string; name: string; role: "student" | "program_director" },
) {
  await t.mutation(api.sessions.prepare, {});
  const userId = await t.run(async (ctx) => {
    const id = await ctx.db.insert("users", {
      email: input.email,
      displayName: input.name,
      status: "active",
      createdAt: Date.now(),
    });
    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
      .unique();
    await ctx.db.insert("memberships", {
      userId: id,
      roleKey: input.role,
      status: "active",
      createdAt: Date.now(),
      ...(input.role === "program_director" && institution ? { institutionId: institution._id } : {}),
    });
    return id;
  });
  const sessionId = await (
    t as typeof t & {
      runInComponent: (
        path: string,
        handler: (ctx: {
          db: { insert: (table: "sessions", value: { userId: string; component: string }) => Promise<string> };
        }) => Promise<string>,
      ) => Promise<string>;
    }
  ).runInComponent("auth", async (ctx) =>
    ctx.db.insert("sessions", { userId: userId as Id<"users">, component: "authPassword" }),
  );
  return t.withIdentity({ subject: sessionId });
}

async function signUpStudent(t: ReturnType<typeof setup>, email: string, name: string) {
  return await signedIn(t, { email, name, role: "student" });
}

async function signUpStaff(t: ReturnType<typeof setup>, email: string) {
  return await signedIn(t, { email, name: "Harbor Director", role: "program_director" });
}

async function endedSession(t: ReturnType<typeof setup>) {
  await t.mutation(api.sessions.prepare, {});
  const listed = await t.query(api.sessions.listPublished, {});
  const ended = listed.sessions.find((session) => session.title === SESSION_FIXTURES.ended.title);
  if (!ended) throw new Error("ended session missing");
  return ended;
}

describe("info sessions", () => {
  it("registers one person for the same email and does not send registration email", async () => {
    const t = setup();
    await t.mutation(api.sessions.prepare, {});
    const listed = await t.query(api.sessions.listPublished, {});
    expect(listed.sessions.length).toBeGreaterThan(0);
    const sessionId = listed.sessions[0].id;

    const first = await t.mutation(api.sessions.register, {
      sessionId,
      displayName: SESSION_FIXTURES.guest.name,
      email: "Sam.Rivera@example.test",
    });
    expect(first.status).toBe("registered");
    if (first.status !== "registered") return;
    expect(first.emailSent).toBe(false);
    expect(first.claimToken).toBeTruthy();

    const second = await t.mutation(api.sessions.register, {
      sessionId,
      displayName: SESSION_FIXTURES.guest.name,
      email: SESSION_FIXTURES.guest.email,
    });
    expect(second.status).toBe("registered");
    if (second.status !== "registered") return;
    expect(second.alreadyRegistered).toBe(true);
    expect(second.registrationId).toBe(first.registrationId);
    expect(second.emailSent).toBe(false);

    const people = await t.run(async (ctx) => ctx.db.query("sessionPeople").collect());
    expect(people.filter((person) => person.email === SESSION_FIXTURES.guest.email)).toHaveLength(1);
  });

  it("claims a guest registration onto the matching account and rejects reuse", async () => {
    const t = setup();
    await t.mutation(api.sessions.prepare, {});
    const listed = await t.query(api.sessions.listPublished, {});
    const registered = await t.mutation(api.sessions.register, {
      sessionId: listed.sessions[0].id,
      displayName: SESSION_FIXTURES.guest.name,
      email: SESSION_FIXTURES.guest.email,
    });
    if (registered.status !== "registered" || !registered.claimToken) throw new Error("claim token missing");

    const student = await signUpStudent(t, SESSION_FIXTURES.guest.email, SESSION_FIXTURES.guest.name);
    const claimed = await student.mutation(api.sessions.claim, { token: registered.claimToken });
    expect(claimed.status).toBe("claimed");

    const reused = await student.mutation(api.sessions.claim, { token: registered.claimToken });
    expect(reused.status).toBe("reused");

    const people = await t.run(async (ctx) => ctx.db.query("sessionPeople").collect());
    expect(people).toHaveLength(1);
    expect(people[0]?.userId).toBeTruthy();
  });

  it("rejects a claim from a different email and an expired token", async () => {
    const t = setup();
    await t.mutation(api.sessions.prepare, {});
    const listed = await t.query(api.sessions.listPublished, {});
    const registered = await t.mutation(api.sessions.register, {
      sessionId: listed.sessions[0].id,
      displayName: SESSION_FIXTURES.guest.name,
      email: SESSION_FIXTURES.guest.email,
    });
    if (registered.status !== "registered" || !registered.claimToken) throw new Error("claim token missing");

    const other = await signUpStudent(t, SESSION_FIXTURES.secondGuest.email, SESSION_FIXTURES.secondGuest.name);
    const denied = await other.mutation(api.sessions.claim, { token: registered.claimToken });
    expect(denied.status).toBe("permission-denied");

    await t.run(async (ctx) => {
      const tokens = await ctx.db.query("sessionClaimTokens").collect();
      for (const token of tokens) {
        await ctx.db.patch("sessionClaimTokens", token._id, { expiresAt: Date.now() - 1000 });
      }
    });
    const student = await signUpStudent(t, SESSION_FIXTURES.guest.email, SESSION_FIXTURES.guest.name);
    const expired = await student.mutation(api.sessions.claim, { token: registered.claimToken });
    expect(expired.status).toBe("expired");
  });

  it("marks QR attendance once and rejects a second use of the same code", async () => {
    const t = setup();
    const session = await endedSession(t);
    const registered = await t.mutation(api.sessions.register, {
      sessionId: session.id,
      displayName: SESSION_FIXTURES.guest.name,
      email: SESSION_FIXTURES.guest.email,
    });
    if (registered.status !== "registered" || !registered.claimToken) throw new Error("registration failed");

    await t.mutation(api.catalog.ensure, {}).catch(() => undefined);
    const staff = await signUpStaff(t, "director.harbor@example.test");
    const opened = await staff.mutation(api.sessions.openCheckIn, { sessionId: session.id });
    expect(opened.status).toBe("open");
    if (opened.status !== "open") return;

    const marked = await t.mutation(api.sessions.markAttendance, {
      code: opened.payload,
      claimToken: registered.claimToken,
    });
    expect(marked.status).toBe("present");

    const reused = await t.mutation(api.sessions.markAttendance, {
      code: opened.token,
      claimToken: registered.claimToken,
    });
    expect(reused.status).toBe("reused");
  });

  it("rejects an expired check-in code", async () => {
    const t = setup();
    const session = await endedSession(t);
    const registered = await t.mutation(api.sessions.register, {
      sessionId: session.id,
      displayName: SESSION_FIXTURES.guest.name,
      email: SESSION_FIXTURES.guest.email,
    });
    if (registered.status !== "registered" || !registered.claimToken) throw new Error("registration failed");
    const staff = await signUpStaff(t, "director.harbor@example.test");
    const opened = await staff.mutation(api.sessions.openCheckIn, { sessionId: session.id });
    if (opened.status !== "open") throw new Error("check-in did not open");
    await t.run(async (ctx) => {
      await ctx.db.patch("infoSessions", session.id, { checkInExpiresAt: Date.now() - 1000 });
    });
    const expired = await t.mutation(api.sessions.markAttendance, {
      code: opened.token,
      claimToken: registered.claimToken,
    });
    expect(expired.status).toBe("expired");
  });

  it("lets staff correct attendance with an audit note and denies students", async () => {
    const t = setup();
    const session = await endedSession(t);
    const registered = await t.mutation(api.sessions.register, {
      sessionId: session.id,
      displayName: SESSION_FIXTURES.guest.name,
      email: SESSION_FIXTURES.guest.email,
    });
    if (registered.status !== "registered") throw new Error("registration failed");

    const student = await signUpStudent(t, "student.harbor@example.test", "Harbor Student");
    const denied = await student.mutation(api.sessions.correctAttendance, {
      registrationId: registered.registrationId,
      attendance: "present",
      note: SESSION_FIXTURES.correctionNote,
    });
    expect(denied.status).toBe("permission-denied");

    const staff = await signUpStaff(t, "director.harbor@example.test");
    const corrected = await staff.mutation(api.sessions.correctAttendance, {
      registrationId: registered.registrationId,
      attendance: "present",
      note: SESSION_FIXTURES.correctionNote,
    });
    expect(corrected.status).toBe("corrected");

    const corrections = await t.run(async (ctx) => ctx.db.query("sessionAttendanceCorrections").collect());
    expect(corrections).toHaveLength(1);
    expect(corrections[0]?.note).toBe(SESSION_FIXTURES.correctionNote);
    expect(corrections[0]?.previous).toBe("unknown");
    expect(corrections[0]?.next).toBe("present");

    const roster = await staff.query(api.sessions.roster, { sessionId: session.id });
    expect(roster.status).toBe("ready");
    expect(roster.rows[0]?.attendance).toBe("present");
  });

  it("denies session management when nobody is signed in", async () => {
    const t = setup();
    await t.mutation(api.sessions.prepare, {});
    const dashboard = await t.query(api.sessions.staffDashboard, {});
    expect(dashboard.status).toBe("unauthenticated");
    const created = await t.mutation(api.sessions.createSession, {
      title: "Harbor evening session",
      programLabel: "ADN",
      startsAt: Date.now(),
      endsAt: Date.now() + 1000,
      location: "Harbor Hall",
      format: "hybrid",
    });
    expect(created.status).toBe("unauthenticated");
  });
});
