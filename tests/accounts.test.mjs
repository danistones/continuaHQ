import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api } from "../convex/_generated/api.js";

function database() {
  return convexTest(schema, {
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
