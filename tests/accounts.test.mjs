import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api } from "../convex/_generated/api.js";

function database() {
  return convexTest(schema, {
    "../convex/students.ts": () => import("../convex/students.ts"),
    "../convex/accounts.ts": () => import("../convex/accounts.ts"),
    "../convex/_generated/server.js": () => import("../convex/_generated/server.js"),
  });
}
const maya = { subject: "maya", issuer: "https://example.test" };

test("signed-out queries and writes fail", async () => {
  const t = database();
  await assert.rejects(t.query(api.accounts.me, {}), /Sign in/);
  await assert.rejects(t.mutation(api.accounts.ensure, {}), /Sign in/);
});

test("fresh sessions reuse one private account and return only its creation time", async () => {
  const t = database();
  const first = t.withIdentity(maya);
  assert.equal(await first.query(api.accounts.me, {}), null);
  const id = await first.mutation(api.accounts.ensure, {});
  const again = t.withIdentity(maya);
  assert.equal(await again.mutation(api.accounts.ensure, {}), id);
  assert.deepEqual(Object.keys(await again.query(api.accounts.me, {})), ["createdAt"]);
  const count = await t.run(async ctx => (await ctx.db.query("accounts").take(2)).length);
  assert.equal(count, 1);
});

test("different students and issuers cannot see another account", async () => {
  const t = database();
  const id = await t.withIdentity(maya).mutation(api.accounts.ensure, {});
  for (const principal of [{ ...maya, subject: "jules" }, { ...maya, issuer: "https://different.test" }]) {
    const other = t.withIdentity(principal);
    assert.equal(await other.query(api.accounts.me, {}), null);
    assert.notEqual(await other.mutation(api.accounts.ensure, {}), id);
    await assert.rejects(other.query(api.accounts.me, { id }));
    await assert.rejects(other.mutation(api.accounts.ensure, { identity: "maya" }));
    await assert.rejects(other.mutation(api.accounts.ensure, { role: "admin" }));
  }
});

test("first login creates one versioned student even across concurrent tabs", async () => {
  const t = database();
  const user = t.withIdentity(maya);
  assert.equal(await user.query(api.students.me, {}), null);
  const ids = await Promise.all([1, 2, 3].map(() => user.mutation(api.students.ensure, {})));
  assert.equal(new Set(ids).size, 1);
  const me = await user.query(api.students.me, {});
  assert.equal(me.id, ids[0]);
  assert.equal(me.schemaVersion, 1);
  assert.equal(typeof me.createdAt, "number");
  await t.run(async ctx => {
    const accounts = await ctx.db.query("accounts").collect();
    const students = await ctx.db.query("students").collect();
    assert.equal(accounts.length, 1);
    assert.equal(students.length, 1);
    assert.equal(students[0].accountId, accounts[0]._id);
    assert.deepEqual(Object.keys(students[0]).sort(), ["_creationTime", "_id", "accountId", "schemaVersion"]);
  });
});

test("existing accounts gain a student without changing their identity or profile", async () => {
  const t = database();
  const user = t.withIdentity(maya);
  const accountId = await user.mutation(api.accounts.ensure, {});
  assert.equal(await user.query(api.students.me, {}), null);
  const id = await user.mutation(api.students.ensure, {});
  await t.run(ctx => ctx.db.patch(id, { preferredName: "Maya" }));
  assert.equal(await t.withIdentity(maya).mutation(api.students.ensure, {}), id);
  const saved = await t.run(ctx => ctx.db.get(id));
  assert.equal(saved.accountId, accountId);
  assert.equal(saved.preferredName, "Maya");
});

test("students require authentication and reject client-selected ownership", async () => {
  const t = database();
  await assert.rejects(t.query(api.students.me, {}), /Sign in/);
  await assert.rejects(t.mutation(api.students.ensure, {}), /Sign in/);
  const first = t.withIdentity(maya);
  const id = await first.mutation(api.students.ensure, {});
  const accountId = await first.mutation(api.accounts.ensure, {});
  for (const identity of [{ ...maya, subject: "jules" }, { ...maya, issuer: "https://other.test" }]) {
    const other = t.withIdentity(identity);
    assert.equal(await other.query(api.students.me, {}), null);
    await assert.rejects(other.query(api.students.me, { id }));
    await assert.rejects(other.mutation(api.students.ensure, { accountId }));
    await assert.rejects(other.mutation(api.students.ensure, { role: "staff" }));
    assert.notEqual(await other.mutation(api.students.ensure, {}), id);
    assert.equal((await first.query(api.students.me, {})).id, id);
  }
});
