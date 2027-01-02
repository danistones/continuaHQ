import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";

async function program(db, code) {
  const institutionId = await db.mutation(internal.portals.addInstitution, {
    code: "test",
    name: "Test College",
  });
  return db.mutation(internal.portals.addProgram, {
    institutionId,
    code,
    name: code,
  });
}
function database() {
  return convexTest(schema, {
    "../convex/portals.ts": () => import("../convex/portals.ts"),
    "../convex/clerkSync.ts": () => import("../convex/clerkSync.ts"),
    "../convex/students.ts": () => import("../convex/students.ts"),
    "../convex/users.ts": () => import("../convex/users.ts"),
    "../convex/onboarding.ts": () => import("../convex/onboarding.ts"),
    "../convex/_generated/server.js": () =>
      import("../convex/_generated/server.js"),
  });
}
const maya = {
  subject: "maya",
  email: "maya@example.test",
  emailVerified: true,
  issuer: "https://example.test",
};

test("signed-out queries and writes fail", async () => {
  const t = database();
  await assert.rejects(t.query(api.users.me, {}), /Sign in/);
  await assert.rejects(t.mutation(api.users.ensure, {}), /Sign in/);
});

test("fresh sessions reuse one private user and return only its creation time", async () => {
  const t = database();
  const first = t.withIdentity(maya);
  assert.equal(await first.query(api.users.me, {}), null);
  const id = await first.mutation(api.users.ensure, {});
  const again = t.withIdentity(maya);
  assert.equal(await again.mutation(api.users.ensure, {}), id);
  assert.deepEqual(Object.keys(await again.query(api.users.me, {})), [
    "createdAt",
  ]);
  const count = await t.run(
    async (ctx) => (await ctx.db.query("users").take(2)).length,
  );
  assert.equal(count, 1);
});

test("different students and issuers cannot see another user", async () => {
  const t = database();
  const id = await t.withIdentity(maya).mutation(api.users.ensure, {});
  for (const principal of [
    { ...maya, subject: "jules" },
    { ...maya, issuer: "https://different.test" },
  ]) {
    const other = t.withIdentity(principal);
    assert.equal(await other.query(api.users.me, {}), null);
    assert.notEqual(await other.mutation(api.users.ensure, {}), id);
    await assert.rejects(other.query(api.users.me, { id }));
    await assert.rejects(
      other.mutation(api.users.ensure, { identity: "maya" }),
    );
    await assert.rejects(other.mutation(api.users.ensure, { role: "admin" }));
  }
});

test("first login creates one versioned student even across concurrent tabs", async () => {
  const t = database();
  const user = t.withIdentity(maya);
  assert.equal(await user.query(api.students.me, {}), null);
  const ids = await Promise.all(
    [1, 2, 3].map(() => user.mutation(api.students.ensure, {})),
  );
  assert.equal(new Set(ids).size, 1);
  const me = await user.query(api.students.me, {});
  assert.equal(me.id, ids[0]);
  assert.equal(me.schemaVersion, 3);
  assert.equal(typeof me.createdAt, "number");
  await t.run(async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const students = await ctx.db.query("students").collect();
    assert.equal(users.length, 1);
    assert.equal(students.length, 1);
    assert.equal(students[0].userId, users[0]._id);
    assert.equal(students[0].currentStep, "personal-information");
    assert.equal(students[0].revision, 0);
    assert.ok(!("accountId" in students[0]));
  });
});

test("existing users gain a student without changing their identity or profile", async () => {
  const t = database();
  const user = t.withIdentity(maya);
  const userId = await user.mutation(api.users.ensure, {});
  assert.equal(await user.query(api.students.me, {}), null);
  const id = await user.mutation(api.students.ensure, {});
  await t.run((ctx) => ctx.db.patch(id, { preferredFirstName: "Maya" }));
  assert.equal(
    await t.withIdentity(maya).mutation(api.students.ensure, {}),
    id,
  );
  const saved = await t.run((ctx) => ctx.db.get(id));
  assert.equal(saved.userId, userId);
  assert.equal(saved.preferredFirstName, "Maya");
});

test("students require authentication and reject client-selected ownership", async () => {
  const t = database();
  await assert.rejects(t.query(api.students.me, {}), /Sign in/);
  await assert.rejects(t.mutation(api.students.ensure, {}), /Sign in/);
  const first = t.withIdentity(maya);
  const id = await first.mutation(api.students.ensure, {});
  const userId = await first.mutation(api.users.ensure, {});
  for (const identity of [
    { ...maya, subject: "jules" },
    { ...maya, issuer: "https://other.test" },
  ]) {
    const other = t.withIdentity(identity);
    assert.equal(await other.query(api.students.me, {}), null);
    await assert.rejects(other.query(api.students.me, { id }));
    await assert.rejects(other.mutation(api.students.ensure, { userId }));
    await assert.rejects(
      other.mutation(api.students.ensure, { role: "staff" }),
    );
    assert.notEqual(await other.mutation(api.students.ensure, {}), id);
    assert.equal((await first.query(api.students.me, {})).id, id);
  }
});

const tokenIdentifier = maya.issuer + "|" + maya.subject;

test("ownership follows the verified identity even if emails change or match", async () => {
  const t = database();
  const signIn = (subject, email) =>
    t
      .withIdentity({ ...maya, subject, email })
      .mutation(api.students.ensure, {});
  const a = await signIn("maya", "shared@example.test");
  assert.equal(await signIn("maya", "changed@example.test"), a);
  assert.notEqual(await signIn("jules", "shared@example.test"), a);
  await assert.rejects(
    t.withIdentity(maya).mutation(api.users.ensure, { tokenIdentifier }),
  );
});

test("accounts are retired and files are separated by purpose", () => {
  assert.deepEqual(Object.keys(schema.tables).sort(), [
    "applicantDownloads",
    "applicantReviews",
    "applicationAcademics",
    "applicationFiles",
    "applicationPackets",
    "applicationProgress",
    "attendanceChallenges",
    "collegeBrands",
    "collegeDirectory",
    "collegeInterests",
    "courseEquivalencies",
    "courseSyllabi",
    "deletionRequests",
    "deletionTasks",
    "guideCatalogs",
    "infoSessions",
    "institutions",
    "ownerAccess",
    "pdfUploadStatus",
    "pendingAttendance",
    "programAttendance",
    "programChecks",
    "programCohorts",
    "programGuides",
    "programMemberships",
    "programRuleVersions",
    "programs",
    "readerImport",
    "readerPricing",
    "readerUsage",
    "recordCourses",
    "recordHistory",
    "recordShares",
    "revokedGrants",
    "rubricDrafts",
    "sessionExports",
    "staffEvents",
    "staffInvitations",
    "studentEmails",
    "students",
    "supplementalDocuments",
    "teasTranscripts",
    "testerEvents",
    "transcripts",
    "users",
  ]);
});

test("students require one user owner and reject old or ambiguous ownership", async () => {
  const t = database();
  const userId = await t.withIdentity(maya).mutation(api.users.ensure, {});
  for (const fields of [
    {},
    { accountId: userId },
    { userId, accountId: userId },
    { userId, schemaVersion: 1 },
  ]) {
    await assert.rejects(
      t.run((ctx) =>
        ctx.db.insert("students", {
          schemaVersion: 3,
          contactConsent: false,
          revision: 0,
          ...fields,
        }),
      ),
    );
  }
});

test("signing in again preserves identity and registration dates and returns the same student", async () => {
  const t = database();
  const first = t.withIdentity(maya);
  const studentId = await first.mutation(api.students.ensure, {});
  const original = await first.query(api.students.me, {});
  const user = await first.query(api.users.me, {});
  const next = t.withIdentity({ ...maya, email: "changed@example.test" });
  assert.equal(await next.mutation(api.students.ensure, {}), studentId);
  assert.deepEqual(await next.query(api.students.me, {}), original);
  assert.deepEqual(await next.query(api.users.me, {}), user);
  const profile = await next.query(api.onboarding.get, {});
  assert.equal(profile.step, "personal");
  assert.deepEqual(profile.documents, []);
});

test("verified claims sync email and sign-in timestamps without changing role or accepting stale tokens", async () => {
  const t = database();
  for (const claims of [{ emailVerified: false }, { email: undefined }]) {
    const u = t.withIdentity({ ...maya, ...claims });
    assert.equal(await u.query(api.users.access, {}), "verification_required");
    await assert.rejects(u.mutation(api.students.ensure, {}));
  }
  const u = t.withIdentity({
    ...maya,
    email: "Maya@EXAMPLE.test",
    clerk_updated_at: 1700000000,
    last_sign_in_at: 1700000000,
  });
  assert.equal(await u.query(api.users.access, {}), "sync");
  const id = await u.mutation(api.users.ensure, {});
  assert.equal(await u.query(api.users.access, {}), "ready");
  const before = await t.run((ctx) => ctx.db.get(id));
  assert.equal(before.email, maya.email);
  assert.equal(before.clerkUserId, maya.subject);
  assert.equal(before.lastSignInAt, 1700000000000);
  assert.equal(before.role, "student");
  const next = t.withIdentity({
    ...maya,
    email: "new@example.test",
    clerk_updated_at: 1700000001000,
  });
  assert.equal(await next.query(api.users.access, {}), "sync");
  assert.equal(await next.mutation(api.users.ensure, {}), id);
  await u.mutation(api.users.ensure, {});
  const after = await t.run((ctx) => ctx.db.get(id));
  assert.equal(after.email, "new@example.test");
  assert.equal(after.createdAt, before.createdAt);
  assert.equal(after.status, "active");
  for (const status of ["suspended", "pending_deletion"]) {
    await t.run((ctx) => ctx.db.patch(id, { status }));
    assert.equal(await next.query(api.users.access, {}), "blocked");
    await assert.rejects(next.mutation(api.students.ensure, {}));
    await assert.rejects(next.query(api.onboarding.get, {}));
  }
});

test("operators assign staff per program and background sync cannot enroll staff as students", async () => {
  process.env.CLERK_JWT_ISSUER_DOMAIN = maya.issuer;
  const t = database();
  const subject = "user_StaffDemo";
  const staff = t.withIdentity({ ...maya, subject });
  const assign = (programId, role, clerkUserId = subject) =>
    t.mutation(internal.users.assignStaff, { clerkUserId, programId, role });
  const a = await program(t, "A"),
    b = await program(t, "B");
  await assign(a, "program_director");
  await assign(a, "program_coordinator");
  await assign(b, "counselor");
  assert.equal(await staff.query(api.users.access, {}), "blocked");
  await assert.rejects(staff.mutation(api.students.ensure, {}));
  await assert.rejects(staff.query(api.onboarding.get, {}));
  await assert.rejects(staff.mutation(api.users.ensure, {}));
  const record = {
    clerkUserId: subject,
    email: "staff@example.test",
    updated: 1700000010000,
    signedIn: null,
  };
  const apply = (records) =>
    t.mutation(internal.clerkSync.applyVerified, { records });
  assert.equal(
    await apply([record, { ...record, clerkUserId: "user_Unlinked" }]),
    1,
  );
  assert.equal(await apply([record]), 0);
  assert.equal(
    await apply([{ ...record, updated: 1700000000000, email: maya.email }]),
    0,
  );
  await t.run(async (ctx) => {
    const accounts = await ctx.db.query("users").collect();
    assert.equal(accounts.length, 1);
    assert.equal(accounts[0].role, "staff");
    assert.equal(accounts[0].email, record.email);
    const memberships = await ctx.db.query("programMemberships").collect();
    assert.deepEqual(
      memberships.map((m) => [m.programId, m.role]),
      [
        [a, "program_coordinator"],
        [b, "counselor"],
      ],
    );
    assert.ok(memberships.every((m) => m.userId === accounts[0]._id));
    assert.equal((await ctx.db.query("students").collect()).length, 0);
  });
  await t
    .withIdentity({ ...maya, subject: "user_StudentDemo" })
    .mutation(api.students.ensure, {});
  await assert.rejects(assign(a, "counselor", "user_StudentDemo"));
});

test("background sync requires matched deployments, issuers and keys and uses verified primary emails only", async (testContext) => {
  const db = database();
  const issuer = "https://known-platypus-9562.clerk.accounts.dev";
  const cloud = "https://abundant-crocodile-963.convex.cloud";
  const orig = { ...process.env };
  testContext.after(() => {
    for (const key of [
      "CONVEX_CLOUD_URL",
      "CLERK_SECRET_KEY",
      "CLERK_JWT_ISSUER_DOMAIN",
    ]) {
      if (orig[key] === undefined) delete process.env[key];
      else process.env[key] = orig[key];
    }
  });
  const u = db.withIdentity({ ...maya, issuer, subject: "user_Example" });
  await u.mutation(api.students.ensure, {});
  const refresh = () => db.action(internal.clerkSync.refresh, {});
  let verified = false;
  const originalFetch = globalThis.fetch;
  testContext.after(() => {
    globalThis.fetch = originalFetch;
  });
  const fetchMock = testContext.mock.fn(async (url) => {
    assert.deepEqual(new URL(url).searchParams.getAll("user_id"), [
      "user_Example",
    ]);
    const user = {
      id: "user_Example",
      updated_at: 1700000001000,
      last_sign_in_at: null,
      primary_email_address_id: "primary",
      email_addresses: [
        {
          id: "secondary",
          email_address: "other@example.test",
          verification: { status: "verified" },
        },
        {
          id: "primary",
          email_address: "New@example.test",
          verification: { status: verified ? "verified" : "unverified" },
        },
      ],
    };
    return Response.json([user, { ...user, id: "user_Unlinked" }]);
  });
  globalThis.fetch = fetchMock;
  process.env.CONVEX_CLOUD_URL = cloud;
  process.env.CLERK_JWT_ISSUER_DOMAIN = issuer;
  process.env.CLERK_SECRET_KEY = "wrong-type";
  assert.equal(await refresh(), null);
  process.env.CLERK_SECRET_KEY = "sk_live_mock";
  assert.equal(await refresh(), null);
  process.env.CLERK_SECRET_KEY = "sk_test_mock";
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  process.env.CLERK_JWT_ISSUER_DOMAIN = "https://clerk.continua.sh";
  assert.equal(await refresh(), null);
  process.env.CONVEX_CLOUD_URL = cloud;
  process.env.CLERK_JWT_ISSUER_DOMAIN = maya.issuer;
  assert.equal(await refresh(), null);
  process.env.CLERK_JWT_ISSUER_DOMAIN = issuer;
  process.env.CONVEX_CLOUD_URL = "http://127.0.0.1:3210";
  assert.equal(await refresh(), null);
  assert.equal(fetchMock.mock.callCount(), 0);
  process.env.CONVEX_CLOUD_URL = cloud;
  assert.deepEqual(await refresh(), { checked: 1, verified: 0, changed: 0 });
  assert.equal((await u.query(api.onboarding.get, {})).email, maya.email);
  verified = true;
  assert.deepEqual(await refresh(), { checked: 1, verified: 1, changed: 1 });
  assert.equal(
    (await u.query(api.onboarding.get, {})).email,
    "new@example.test",
  );
  assert.deepEqual(await refresh(), { checked: 1, verified: 1, changed: 0 });
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  process.env.CLERK_JWT_ISSUER_DOMAIN = "https://clerk.continua.sh";
  process.env.CLERK_SECRET_KEY = "sk_live_mock";
  // A response for a different issuer cannot update this user's record.
  assert.deepEqual(await refresh(), { checked: 1, verified: 1, changed: 0 });
});

test("verified public signup recovery is atomic, repeatable and leaves manual staff and unfinished profiles alone", async (t) => {
  const vars = {
    CLERK_JWT_ISSUER_DOMAIN: "https://known-platypus-9562.clerk.accounts.dev",
    CONVEX_CLOUD_URL: "https://abundant-crocodile-963.convex.cloud",
    CLERK_SECRET_KEY: "sk_test_mock",
  };
  const prior = { ...process.env };
  Object.assign(process.env, vars);
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
    for (const key of Object.keys(vars)) {
      if (prior[key] === undefined) delete process.env[key];
      else process.env[key] = prior[key];
    }
  });
  const db = database();
  const issuer = vars.CLERK_JWT_ISSUER_DOMAIN;
  const asUser = (subject) => db.withIdentity({ ...maya, issuer, subject });
  const signedUp = {
    id: "user_Public",
    created_at: Date.now() - 5000,
    updated_at: Date.now() - 1000,
    last_sign_in_at: Date.now() - 2000,
    email_addresses: [
      {
        id: "primary",
        email_address: "TEST@example.test",
        verification: { status: "verified" },
      },
    ],
    primary_email_address_id: "primary",
    unsafe_metadata: {
      registrationSource: "continua-student",
      role: "program_director",
    },
  };
  const others = [
    { id: "user_Manual", unsafe_metadata: {} },
    { id: "user_Reserved", private_metadata: { role: "program_coordinator" } },
    { id: "user_Staff" },
    { id: "user_Suspended" },
    { id: "user_Locked", locked: true },
    { id: "user_Banned", banned: true },
    { id: "user_Removed", deprovisioned: true },
    { id: "user_Unknown", primary_email_address_id: null },
    {
      id: "user_Unverified",
      email_addresses: [
        {
          id: "primary",
          email_address: "unverified@example.test",
          verification: { status: "unverified" },
        },
      ],
    },
    { id: "user_Legacy", unsafe_metadata: {} },
  ];
  await db.mutation(internal.users.assignStaff, {
    clerkUserId: "user_Staff",
    programId: await program(db, "A"),
    role: "counselor",
  });
  const suspended = await db.run((ctx) =>
    ctx.db.insert("users", {
      clerkUserId: "user_Suspended",
      tokenIdentifier: issuer + "|user_Suspended",
      email: maya.email,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      role: "student",
      status: "suspended",
    }),
  );
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).origin, "https://api.clerk.com");
    return Response.json([
      signedUp,
      ...others.map((extra) => ({ ...signedUp, ...extra })),
    ]);
  };
  const recover = (args = {}) =>
    db.action(internal.clerkSync.recoverSignups, args);
  assert.deepEqual(await recover(), { checked: 11, created: 1 });
  const u = asUser("user_Public");
  const profile = await u.query(api.onboarding.get, {});
  assert.equal(profile.step, "personal");
  assert.equal(profile.email, "test@example.test");
  assert.equal(profile.draft.contactConsent, false);
  await u.mutation(api.onboarding.save, {
    draft: { ...profile.draft, firstName: "Mae" },
    intent: "draft",
    revision: 0,
  });
  assert.equal((await recover()).created, 0);
  assert.equal((await u.query(api.onboarding.get, {})).draft.firstName, "Mae");
  await db.run(async (ctx) => {
    const users = await ctx.db.query("users").collect();
    assert.equal(users.length, 3);
    const student = await ctx.db.query("students").unique();
    const user = await ctx.db.get(student.userId);
    assert.equal(user.clerkUserId, "user_Public");
    assert.equal(user.createdAt, signedUp.created_at);
    assert.equal(user.role, "student");
    assert.equal(user.status, "active");
    assert.equal((await ctx.db.get(suspended)).status, "suspended");
    assert.equal(
      (await ctx.db.query("programMemberships").unique()).role,
      "counselor",
    );
  });
  const legacy = { legacySignupId: "user_Legacy" };
  assert.equal((await recover(legacy)).created, 1);
  assert.equal((await recover(legacy)).created, 0);
  const existing = await asUser("user_Legacy").query(api.students.me, {});
  assert.equal(
    await asUser("user_Legacy").mutation(api.students.ensure, {}),
    existing.id,
  );
  assert.equal((await recover({ legacySignupId: "user_Staff" })).created, 0);
  await assert.rejects(asUser("user_Staff").mutation(api.students.ensure, {}));
});
