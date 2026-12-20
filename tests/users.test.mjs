import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api } from "../convex/_generated/api.js";

function database() {
  return convexTest(schema, {
    "../convex/students.ts": () => import("../convex/students.ts"),
    "../convex/users.ts": () => import("../convex/users.ts"),
    "../convex/onboarding.ts": () => import("../convex/onboarding.ts"),
    "../convex/_generated/server.js": () =>
      import("../convex/_generated/server.js"),
  });
}
const maya = { subject: "maya", issuer: "https://example.test" };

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
  assert.equal(me.schemaVersion, 2);
  assert.equal(typeof me.createdAt, "number");
  await t.run(async (ctx) => {
    const users = await ctx.db.query("users").collect();
    const students = await ctx.db.query("students").collect();
    assert.equal(users.length, 1);
    assert.equal(students.length, 1);
    assert.equal(students[0].userId, users[0]._id);
    assert.equal(students[0].currentStep, "personal");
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
  await t.run((ctx) => ctx.db.patch(id, { preferredName: "Maya" }));
  assert.equal(
    await t.withIdentity(maya).mutation(api.students.ensure, {}),
    id,
  );
  const saved = await t.run((ctx) => ctx.db.get(id));
  assert.equal(saved.userId, userId);
  assert.equal(saved.preferredName, "Maya");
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

test("the only application tables are users, students and transcripts", () => {
  assert.deepEqual(Object.keys(schema.tables).sort(), [
    "students",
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
          schemaVersion: 2,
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
