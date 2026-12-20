import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../migrations/v3/schema.ts";
import { internal } from "../convex/_generated/api.js";

const issuer = "https://example.test";
process.env.CLERK_JWT_ISSUER_DOMAIN = issuer;
function setup() {
  return convexTest(schema, {
    "../convex/_generated/server.js": () =>
      import("../convex/_generated/server.js"),
    "../convex/migrateV3.ts": () => import("../migrations/v3/migrateV3.ts"),
  });
}

test("v3 migration preserves IDs, ownership, completion and files without assuming consent", async () => {
  const t = setup();
  const { id, studentId, storageId } = await t.run(async (ctx) => {
    const id = await ctx.db.insert("users", {
      tokenIdentifier: issuer + "|user_Example",
      createdAt: 123,
    });
    const studentId = await ctx.db.insert("students", {
      userId: id,
      schemaVersion: 2,
      revision: 8,
      completedAt: 234,
      givenName: " Maya ",
      familyName: "O’Neil",
      preferredName: "May",
      phone: "(310) 555-0111",
      physical: null,
    });
    const storageId = await ctx.storage.store(new Blob(["%PDF-1.7"]));
    await ctx.db.insert("transcripts", {
      studentId,
      school: null,
      file: { storageId, name: "sample.pdf", size: 8, uploadedAt: 123 },
    });
    await ctx.db.insert("transcripts", {
      studentId,
      school: "Example College",
    });
    return { id, studentId, storageId };
  });
  assert.deepEqual(await t.mutation(internal.migrateV3.run, {}), {
    users: 1,
    students: 1,
    teas: 1,
  });
  assert.deepEqual(await t.mutation(internal.migrateV3.run, {}), {
    users: 0,
    students: 0,
    teas: 0,
  });
  await t.run(async (ctx) => {
    const u = await ctx.db.get(id);
    assert.equal(u.createdAt, 123);
    assert.equal(u.clerkUserId, "user_Example");
    const s = await ctx.db.get(studentId);
    assert.equal(s.userId, id);
    assert.equal(s.revision, 8);
    assert.equal(s.completedAt, 234);
    assert.equal(s.firstName, "Maya");
    assert.equal(s.lastName, "O’Neil");
    assert.equal(s.preferredFirstName, "May");
    assert.equal(s.phone, "+13105550111");
    assert.equal(s.contactConsent, false);
    assert.ok(!("givenName" in s));
    assert.equal(
      (await ctx.db.query("transcripts").unique()).school,
      "Example College",
    );
    const teas = await ctx.db.query("teasTranscripts").unique();
    assert.equal(teas.studentId, studentId);
    assert.equal(teas.file.storageId, storageId);
  });
});

test("conflicting owners abort the migration without partially upgrading users", async () => {
  const t = setup();
  const id = await t.run(async (ctx) => {
    const userId = await ctx.db.insert("users", {
      tokenIdentifier: issuer + "|user_Example",
      createdAt: 100,
    });
    for (let i = 0; i < 2; i++)
      await ctx.db.insert("students", {
        userId,
        schemaVersion: 2,
        revision: i,
      });
    return userId;
  });
  await assert.rejects(t.mutation(internal.migrateV3.run, {}), /ownership/);
  assert.equal((await t.run((ctx) => ctx.db.get(id))).role, undefined);
});
