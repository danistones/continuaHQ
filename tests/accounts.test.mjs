import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";

function database() {
  return convexTest(schema, {
    "../convex/students.ts": () => import("../convex/students.ts"),
    "../convex/users.ts": () => import("../convex/users.ts"),
    "../convex/onboarding.ts": () => import("../convex/onboarding.ts"),
    "../convex/accounts.ts": () => import("../convex/accounts.ts"),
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
    assert.equal((await ctx.db.query("accounts").collect()).length, 0);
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
const migrate = (t, cursor = null) =>
  t.mutation(internal.accounts.migrate, { cursor });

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

test("a migrated student keeps their ID, registration times, complete profile, progress and private PDF", async () => {
  const t = database();
  const before = await t.run(async (ctx) => {
    const accountId = await ctx.db.insert("accounts", {
      identity: tokenIdentifier,
    });
    const studentId = await ctx.db.insert("students", {
      accountId,
      schemaVersion: 1,
      revision: 17,
      completedAt: 999,
      givenName: "Maya",
      familyName: "Example",
      preferredName: "May",
      phone: "5550101",
      dateOfBirth: "2000-01-01",
      mailing: {
        street: "1 Example Rd",
        city: "Example",
        state: "CA",
        zip: "12345",
      },
      physical: null,
      schools: ["bayview"],
      pathways: ["adn"],
    });
    const blob = new Blob(["%PDF-test"], { type: "application/pdf" });
    const storageId = await ctx.storage.store(blob);
    const docId = await ctx.db.insert("transcripts", {
      studentId,
      school: "Example College",
      file: { storageId, name: "sample.pdf", size: blob.size, uploadedAt: 123 },
    });
    return {
      account: await ctx.db.get(accountId),
      student: await ctx.db.get(studentId),
      doc: await ctx.db.get(docId),
    };
  });
  assert.deepEqual(await migrate(t), {
    scanned: 1,
    created: 1,
    linked: 1,
    nextCursor: null,
  });
  assert.deepEqual(await migrate(t), {
    scanned: 1,
    created: 0,
    linked: 0,
    nextCursor: null,
  });
  const student = t.withIdentity(maya);
  assert.equal(
    await student.mutation(api.students.ensure, {}),
    before.student._id,
  );
  assert.deepEqual(await student.query(api.users.me, {}), {
    createdAt: before.account._creationTime,
  });
  const setup = await student.query(api.onboarding.get, {});
  assert.equal(setup.step, "home");
  assert.equal(setup.documents[0].file.name, "sample.pdf");
  assert.ok(!("storageId" in setup.documents[0].file));
  await t.run(async (ctx) => {
    const user = await ctx.db.query("users").unique();
    const { accountId, ...preserved } = before.student;
    assert.equal(user.tokenIdentifier, tokenIdentifier);
    assert.deepEqual(await ctx.db.get(before.student._id), {
      ...preserved,
      schemaVersion: 2,
      userId: user._id,
    });
    assert.deepEqual(await ctx.db.get(before.account._id), before.account);
    assert.deepEqual(await ctx.db.get(before.doc._id), before.doc);
    assert.ok(await ctx.storage.get(before.doc.file.storageId));
  });
  const other = t.withIdentity({ ...maya, subject: "jules" });
  await other.mutation(api.students.ensure, {});
  assert.deepEqual((await other.query(api.onboarding.get, {})).documents, []);
});

test("a returning student upgrades in place before the bulk migration and resumes a draft", async () => {
  const t = database();
  const id = await t.run(async (ctx) => {
    const accountId = await ctx.db.insert("accounts", {
      identity: tokenIdentifier,
    });
    return ctx.db.insert("students", {
      accountId,
      schemaVersion: 1,
      currentStep: "pathways",
      schools: ["bayview"],
    });
  });
  const u = t.withIdentity(maya);
  assert.equal(await u.query(api.students.me, {}), null);
  const ids = await Promise.all([
    u.mutation(api.students.ensure, {}),
    u.mutation(api.students.ensure, {}),
  ]);
  assert.deepEqual(ids, [id, id]);
  const draft = await u.query(api.onboarding.get, {});
  assert.equal(draft.step, "pathways");
  assert.equal(draft.revision, 0);
  assert.deepEqual(draft.draft.schools, ["bayview"]);
  assert.equal((await migrate(t)).linked, 0);
});

test("migration is paged and never assigns student profiles to users who have none", async () => {
  const t = database();
  await t.run(async (ctx) => {
    for (let i = 0; i < 51; i++)
      await ctx.db.insert("accounts", {
        identity: "https://example.test|person-" + i,
      });
  });
  const first = await migrate(t);
  assert.ok(first.nextCursor);
  assert.equal(first.created, 50);
  const last = await migrate(t, first.nextCursor);
  assert.deepEqual(last, {
    scanned: 1,
    created: 1,
    linked: 0,
    nextCursor: null,
  });
  await t.run(async (ctx) => {
    assert.equal((await ctx.db.query("users").collect()).length, 51);
    assert.equal(await ctx.db.query("students").first(), null);
  });
});

test("a conflicting owner aborts the batch without overwriting either profile", async () => {
  const t = database();
  await t.run(async (ctx) => {
    await ctx.db.insert("accounts", { identity: "https://example.test|first" });
    const accountId = await ctx.db.insert("accounts", {
      identity: tokenIdentifier,
    });
    const userId = await ctx.db.insert("users", {
      tokenIdentifier,
      createdAt: 10,
    });
    await ctx.db.insert("students", { accountId, schemaVersion: 1 });
    await ctx.db.insert("students", { userId, schemaVersion: 2, revision: 0 });
  });
  await assert.rejects(migrate(t), /Conflicting student profiles/);
  await t.run(async (ctx) => {
    assert.equal((await ctx.db.query("users").collect()).length, 1);
    const rows = await ctx.db.query("students").collect();
    assert.deepEqual(
      rows.map((s) => s.schemaVersion),
      [1, 2],
    );
  });
});

test("a student cannot have both ownership types or no owner", async () => {
  const t = database();
  const userId = await t.withIdentity(maya).mutation(api.users.ensure, {});
  const accountId = await t.run((ctx) =>
    ctx.db.insert("accounts", { identity: tokenIdentifier }),
  );
  for (const fields of [{ userId, accountId }, { accountId }, {}]) {
    await assert.rejects(
      t.run((ctx) =>
        ctx.db.insert("students", { ...fields, schemaVersion: 2, revision: 0 }),
      ),
    );
  }
});
