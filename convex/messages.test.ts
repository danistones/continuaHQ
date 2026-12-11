/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import { v } from "convex/values";
import { mutation } from "../node_modules/@convex-dev/auth/dist/component/_generated/server.js";
import schema from "./schema";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { permissionsForRole } from "./lib/permissions";
import type { RoleKey } from "./lib/roles";
import authSchema from "../node_modules/@convex-dev/auth/dist/component/schema.js";

const modules = import.meta.glob("./**/*.ts");

const authModules = {
  ...import.meta.glob("../node_modules/@convex-dev/auth/dist/component/**/*.js"),
  "../node_modules/@convex-dev/auth/dist/component/testSeed.js": async () => ({
    insertSession: mutation({
      args: { userId: v.string() },
      handler: async (ctx, args) => {
        return await ctx.db.insert("sessions", {
          userId: args.userId,
          component: "authPassword",
        });
      },
    }),
  }),
};

function setup() {
  const t = convexTest({ schema, modules });
  const auth = t.registerComponent("auth", authSchema, authModules) as {
    testSeed: { insertSession: Parameters<typeof t.mutation>[0] };
  };
  return { t, auth };
}

async function seedRole(t: ReturnType<typeof convexTest>, role: RoleKey) {
  await t.run(async (ctx) => {
    const db = ctx.db as unknown as {
      query: (table: "rolePermissions") => {
        withIndex: (
          name: "by_role_permission",
          range: (q: { eq: (field: string, value: string) => { eq: (field: string, value: string) => unknown } }) => unknown,
        ) => { unique: () => Promise<unknown> };
      };
      insert: (table: "rolePermissions", value: { roleKey: RoleKey; permissionKey: string }) => Promise<unknown>;
    };
    for (const permissionKey of permissionsForRole(role)) {
      const existing = await db
        .query("rolePermissions")
        .withIndex("by_role_permission", (q) => q.eq("roleKey", role).eq("permissionKey", permissionKey))
        .unique();
      if (!existing) {
        await db.insert("rolePermissions", { roleKey: role, permissionKey });
      }
    }
  });
}

async function createUser(
  t: ReturnType<typeof convexTest>,
  auth: { testSeed: { insertSession: Parameters<typeof t.mutation>[0] } },
  input: {
    email: string;
    displayName: string;
    role: RoleKey;
    institutionId?: Id<"institutions">;
    status?: "active" | "incomplete";
  },
) {
  await seedRole(t, input.role);
  const userId = await t.run(async (ctx) => {
    return await ctx.db.insert("users", {
      email: input.email,
      displayName: input.displayName,
      status: input.status ?? "active",
      createdAt: Date.now(),
    });
  });
  await t.run(async (ctx) => {
    await ctx.db.insert("memberships", {
      userId,
      roleKey: input.role,
      institutionId: input.institutionId,
      status: "active",
      createdAt: Date.now(),
    });
  });
  const sessionId = await t.mutation(auth.testSeed.insertSession, { userId });
  return { userId, as: t.withIdentity({ subject: String(sessionId) }) };
}

async function harborId(t: ReturnType<typeof convexTest>) {
  return await t.run(async (ctx) => {
    const db = ctx.db as unknown as {
      query: (table: "institutions") => {
        withIndex: (
          name: "by_slug",
          range: (q: { eq: (field: "slug", value: string) => unknown }) => unknown,
        ) => { unique: () => Promise<{ _id: Id<"institutions"> } | null> };
      };
    };
    const harbor = await db
      .query("institutions")
      .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
      .unique();
    if (!harbor) throw new Error("Harbor College was not seeded");
    return harbor._id;
  });
}

describe("program messenger", () => {
  it("keeps one inbox per college and labels student messages by track", async () => {
    const { t, auth } = setup();
    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    const prepared = await student.as.mutation(api.messages.prepare, {});
    expect(prepared).toEqual({ status: "ready" });

    const institutionId = await harborId(t);
    const created = await student.as.mutation(api.messages.startThread, {
      institutionId,
      trackKey: "ADN",
      subject: "Microbiology recency",
      body: "Does last spring still count for ADN?",
      explicitSubmit: true,
    });
    expect(created.status).toBe("ok");

    const second = await student.as.mutation(api.messages.startThread, {
      institutionId,
      trackKey: "LVN-ADN",
      subject: "LVN bridge timing",
      body: "When does the LVN-ADN review open?",
      explicitSubmit: true,
    });
    expect(second.status).toBe("ok");

    const workspace = await student.as.query(api.messages.workspace, { institutionId });
    expect(workspace.status).toBe("ready");
    if (workspace.status !== "ready") return;
    expect(workspace.inboxCount).toBe(1);
    expect(workspace.emailAliasesEnabled).toBe(false);
    expect(workspace.externalEffectsEnabled).toBe(false);
    expect(workspace.threads.map((thread) => thread.trackKey).sort()).toEqual(["ADN", "LVN-ADN"]);
    expect(workspace.colleges.some((college) => college.slug === "cedar-ridge")).toBe(true);

    const inboxes = await t.run(async (ctx) => {
      return await ctx.db
        .query("programInboxes")
        .withIndex("by_institution", (q) => q.eq("institutionId", institutionId))
        .collect();
    });
    expect(inboxes).toHaveLength(1);
    expect(inboxes[0]?.emailAliasesEnabled).toBe(false);
  });

  it("requires an explicit submit and a track label", async () => {
    const { t, auth } = setup();
    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    await student.as.mutation(api.messages.prepare, {});
    const institutionId = await harborId(t);

    const implicit = await student.as.mutation(api.messages.startThread, {
      institutionId,
      trackKey: "ADN",
      subject: "Question",
      body: "Please review this.",
      explicitSubmit: false,
    });
    expect(implicit).toMatchObject({ status: "error" });

    const missing = await student.as.mutation(api.messages.startThread, {
      institutionId,
      trackKey: "   ",
      subject: "Question",
      body: "Please review this.",
      explicitSubmit: true,
    });
    expect(missing.status).toBe("missing-track");
  });

  it("hides one student's threads from another student", async () => {
    const { t, auth } = setup();
    const owner = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    const other = await createUser(t, auth, {
      email: "jordan.lee@example.test",
      displayName: "Jordan Lee",
      role: "student",
    });
    await owner.as.mutation(api.messages.prepare, {});
    const institutionId = await harborId(t);
    const created = await owner.as.mutation(api.messages.startThread, {
      institutionId,
      trackKey: "ADN",
      subject: "Private question",
      body: "This stays with the student who sent it.",
      explicitSubmit: true,
    });
    expect(created.status).toBe("ok");
    if (created.status !== "ok") return;

    const viewed = await other.as.query(api.messages.thread, { threadId: created.threadId });
    expect(viewed).toEqual({ status: "permission-denied" });
    const workspace = await other.as.query(api.messages.workspace, { institutionId });
    expect(workspace.status).toBe("ready");
    if (workspace.status !== "ready") return;
    expect(workspace.threads).toHaveLength(0);
  });

  it("keeps staff inside their own college inbox", async () => {
    const { t, auth } = setup();
    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    await student.as.mutation(api.messages.prepare, {});
    const harbor = await harborId(t);
    const cedar = await t.run(async (ctx) => {
      const row = await ctx.db
        .query("institutions")
        .withIndex("by_slug", (q) => q.eq("slug", "cedar-ridge"))
        .unique();
      if (!row) throw new Error("Cedar Ridge College was not seeded");
      return row._id;
    });
    const created = await student.as.mutation(api.messages.startThread, {
      institutionId: harbor,
      trackKey: "ADN",
      subject: "Harbor question",
      body: "This belongs to Harbor College.",
      explicitSubmit: true,
    });
    expect(created.status).toBe("ok");
    if (created.status !== "ok") return;

    const outsider = await createUser(t, auth, {
      email: "sam.ortega@example.test",
      displayName: "Sam Ortega",
      role: "program_admin",
      institutionId: cedar,
    });
    await outsider.as.mutation(api.messages.prepare, {});
    const denied = await outsider.as.query(api.messages.thread, { threadId: created.threadId });
    expect(denied).toEqual({ status: "permission-denied" });
    const workspace = await outsider.as.query(api.messages.workspace, {});
    expect(workspace.status).toBe("ready");
    if (workspace.status !== "ready") return;
    expect(workspace.threads).toHaveLength(0);
    expect(workspace.colleges).toHaveLength(1);
    expect(workspace.colleges[0]?.slug).toBe("cedar-ridge");
  });

  it("holds agent replies until approval and keeps rejected drafts hidden", async () => {
    const { t, auth } = setup();
    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    await student.as.mutation(api.messages.prepare, {});
    const harbor = await harborId(t);
    const created = await student.as.mutation(api.messages.startThread, {
      institutionId: harbor,
      trackKey: "ADN",
      subject: "Advisor question",
      body: "Can a draft reply wait for approval?",
      explicitSubmit: true,
    });
    expect(created.status).toBe("ok");
    if (created.status !== "ok") return;

    const staff = await createUser(t, auth, {
      email: "riley.shah@example.test",
      displayName: "Riley Shah",
      role: "program_coordinator",
      institutionId: harbor,
    });
    const draft = await staff.as.mutation(api.messages.draftAgentReply, {
      threadId: created.threadId,
      trackKey: "ADN",
      body: "The published ADN page lists the recency window.",
    });
    expect(draft.status).toBe("ok");
    if (draft.status !== "ok" || !draft.messageId) return;

    const before = await student.as.query(api.messages.workspace, {
      institutionId: harbor,
      threadId: created.threadId,
    });
    expect(before.status).toBe("ready");
    if (before.status !== "ready") return;
    expect(before.messages.some((message) => message.authorKind === "agent")).toBe(false);

    const staffView = await staff.as.query(api.messages.workspace, {
      threadId: created.threadId,
    });
    expect(staffView.status).toBe("ready");
    if (staffView.status !== "ready") return;
    expect(staffView.messages.some((message) => message.status === "pending_approval")).toBe(true);

    const approved = await staff.as.mutation(api.messages.approveAgentReply, {
      messageId: draft.messageId,
    });
    expect(approved.status).toBe("ok");
    const after = await student.as.query(api.messages.workspace, {
      institutionId: harbor,
      threadId: created.threadId,
    });
    expect(after.status).toBe("ready");
    if (after.status !== "ready") return;
    expect(after.messages.some((message) => message.body.includes("recency window"))).toBe(true);

    const rejectedDraft = await staff.as.mutation(api.messages.draftAgentReply, {
      threadId: created.threadId,
      trackKey: "ADN",
      body: "This draft should stay hidden.",
    });
    expect(rejectedDraft.status).toBe("ok");
    if (rejectedDraft.status !== "ok" || !rejectedDraft.messageId) return;
    await staff.as.mutation(api.messages.rejectAgentReply, { messageId: rejectedDraft.messageId });
    const hidden = await student.as.query(api.messages.workspace, {
      institutionId: harbor,
      threadId: created.threadId,
    });
    expect(hidden.status).toBe("ready");
    if (hidden.status !== "ready") return;
    expect(hidden.messages.some((message) => message.body.includes("stay hidden"))).toBe(false);
  });

  it("routes a question and hands a counselor thread to admissions only after an explicit share", async () => {
    const { t, auth } = setup();
    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    await student.as.mutation(api.messages.prepare, {});
    const harbor = await harborId(t);
    const created = await student.as.mutation(api.messages.startThread, {
      institutionId: harbor,
      trackKey: "LVN-ADN",
      subject: "Counseling question",
      body: "Can counseling review this LVN-ADN question?",
      explicitSubmit: true,
    });
    expect(created.status).toBe("ok");
    if (created.status !== "ok") return;

    const staff = await createUser(t, auth, {
      email: "riley.shah@example.test",
      displayName: "Riley Shah",
      role: "program_admin",
      institutionId: harbor,
    });
    const routed = await staff.as.mutation(api.messages.routeThread, {
      threadId: created.threadId,
      queue: "counselor",
      referralTag: "counseling",
    });
    expect(routed.status).toBe("ok");

    const counselor = await createUser(t, auth, {
      email: "morgan.diaz@example.test",
      displayName: "Morgan Diaz",
      role: "counselor",
      institutionId: harbor,
    });
    const queue = await counselor.as.query(api.messages.workspace, {});
    expect(queue.status).toBe("ready");
    if (queue.status !== "ready") return;
    expect(queue.audience).toBe("counselor");
    expect(queue.threads.some((thread) => thread.id === created.threadId)).toBe(true);

    const blocked = await counselor.as.mutation(api.messages.handoffToAdmissions, {
      threadId: created.threadId,
      note: "Student asked about the LVN-ADN timeline.",
      explicitShare: false,
    });
    expect(blocked).toMatchObject({ status: "error" });

    const shared = await counselor.as.mutation(api.messages.handoffToAdmissions, {
      threadId: created.threadId,
      note: "Student asked about the LVN-ADN timeline.",
      explicitShare: true,
    });
    expect(shared.status).toBe("ok");

    const after = await counselor.as.query(api.messages.workspace, { threadId: created.threadId });
    expect(after.status).toBe("ready");
    if (after.status !== "ready") return;
    const thread = after.threads.find((row) => row.id === created.threadId);
    expect(thread?.queue).toBe("admissions");
    expect(thread?.explicitShare).toBe(true);
    expect(thread?.referralNote).toContain("LVN-ADN");

    const staffDenied = await staff.as.mutation(api.messages.handoffToAdmissions, {
      threadId: created.threadId,
      note: "Staff cannot use the counselor handoff.",
      explicitShare: true,
    });
    expect(staffDenied).toEqual({ status: "permission-denied" });
  });

  it("keeps email aliases off", async () => {
    const { t, auth } = setup();
    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    await student.as.mutation(api.messages.prepare, {});
    const harbor = await harborId(t);
    const staff = await createUser(t, auth, {
      email: "riley.shah@example.test",
      displayName: "Riley Shah",
      role: "program_admin",
      institutionId: harbor,
    });
    const result = await staff.as.mutation(api.messages.setEmailAliases, {
      institutionId: harbor,
      enabled: true,
    });
    expect(result).toMatchObject({
      status: "error",
      message: "Email aliases stay off until the mail vendor and domain are approved.",
    });
    const inbox = await t.run(async (ctx) => {
      return await ctx.db
        .query("programInboxes")
        .withIndex("by_institution", (q) => q.eq("institutionId", harbor))
        .unique();
    });
    expect(inbox?.emailAliasesEnabled).toBe(false);
  });

  it("denies unsigned, founder, and incomplete accounts", async () => {
    const { t, auth } = setup();
    const unsigned = await t.query(api.messages.workspace, {});
    expect(unsigned).toEqual({ status: "unauthenticated" });

    const student = await createUser(t, auth, {
      email: "avery.chen@example.test",
      displayName: "Avery Chen",
      role: "student",
    });
    await student.as.mutation(api.messages.prepare, {});
    const harbor = await harborId(t);

    const founder = await createUser(t, auth, {
      email: "founder@example.test",
      displayName: "Founder",
      role: "founder",
    });
    const founderView = await founder.as.query(api.messages.workspace, {});
    expect(founderView).toEqual({ status: "permission-denied" });

    const incomplete = await createUser(t, auth, {
      email: "new.student@example.test",
      displayName: "",
      role: "student",
      status: "incomplete",
    });
    const incompleteView = await incomplete.as.query(api.messages.workspace, {});
    expect(incompleteView).toEqual({ status: "incomplete" });

    const staffWrite = await student.as.mutation(api.messages.draftAgentReply, {
      threadId: (await student.as.mutation(api.messages.startThread, {
        institutionId: harbor,
        trackKey: "ADN",
        subject: "Student draft check",
        body: "Students cannot save a staff draft.",
        explicitSubmit: true,
      }).then((result) => (result.status === "ok" ? result.threadId : ("" as Id<"messageThreads">)))),
      trackKey: "ADN",
      body: "Draft",
    });
    expect(staffWrite).toEqual({ status: "permission-denied" });
  });
});
