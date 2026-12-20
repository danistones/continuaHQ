import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api } from "../convex/_generated/api.js";
import { maxBytes } from "../convex/setup.ts";

const maya = { subject: "maya", issuer: "https://example.test" };
const other = { subject: "jules", issuer: "https://example.test" };
const address = {
  street: "44 Example Way",
  city: "Long Beach",
  state: "CA",
  zip: "90801",
};
const data = {
  givenName: "Maya",
  familyName: "Example",
  preferredName: "May",
  phone: "(310) 555-0101",
  dateOfBirth: "2001-01-03",
  mailing: address,
  physical: null,
  schools: ["pacific-grove", "bayview"],
  pathways: ["adn", "lvn-rn"],
};
const db = () =>
  convexTest(
    schema,
    Object.fromEntries(
      [
        "users",
        "students",
        "onboarding",
        "transcripts",
        "_generated/server",
      ].map((n) => [
        "../convex/" + n + (n.startsWith("_") ? ".js" : ".ts"),
        () => import("../convex/" + n + (n.startsWith("_") ? ".js" : ".ts")),
      ]),
    ),
  );
const read = (u) => u.query(api.onboarding.get, {});
const save = (u, revision, intent = "next", draft = data) =>
  u.mutation(api.onboarding.save, { revision, intent, draft });
async function start(t, identity = maya, count = 0) {
  const u = t.withIdentity(identity);
  await u.mutation(api.students.ensure, {});
  for (let i = 0; i < count; i++) await save(u, i);
  return u;
}
const upload = {
  school: null,
  name: "sample.pdf",
  bytes: new TextEncoder().encode("%PDF-1.7\n% Only a test\n%%EOF").buffer,
  uploadedAt: null,
};
const files = (t) => t.run((ctx) => ctx.db.system.query("_storage").collect());
test("draft, back, resume and finish persist without documents and keep completed students home", async () => {
  const t = db(),
    u = await start(t);
  assert.equal((await read(u)).step, "personal");
  const partial = { ...(await read(u)).draft, givenName: "Maya" };
  await save(u, 0, "draft", partial);
  assert.deepEqual((await read(await start(t))).draft, partial);
  await assert.rejects(save(u, 1, "next", partial), /legal/);
  await assert.rejects(save(u, 1, "edit"), /latest/);
  for (const [i, next] of ["schools", "pathways", "documents"].entries()) {
    await save(u, i + 1);
    assert.equal((await read(await start(t))).step, next);
  }
  await save(u, 4, "back");
  assert.equal((await read(u)).step, "pathways");
  await save(u, 5);
  await save(u, 6);
  assert.equal((await read(await start(t))).step, "home");
  await assert.rejects(save(u, 7, "back"), /latest/);
  await save(u, 7, "edit", {
    ...data,
    preferredName: "M",
    physical: { ...address, city: "Torrance" },
  });
  const home = await read(await start(t));
  assert.equal(home.step, "home");
  assert.equal(home.draft.physical.city, "Torrance");
  assert.equal(home.draft.preferredName, "M");
});
test("stale tabs, invalid data and untrusted fields cannot advance or overwrite progress", async () => {
  const t = db(),
    u = await start(t);
  for (const change of [
    { pathways: ["adn", "adn"] },
    { schools: ["invalid"] },
    { dateOfBirth: "2025-02-31" },
    { physical: { ...address, zip: "" } },
    { phone: "fake" },
    { accountId: "attacker" },
    { userId: "attacker" },
    { schemaVersion: 1 },
    { completedAt: 10 },
  ]) {
    await assert.rejects(save(u, 0, "next", { ...data, ...change }));
  }
  await save(u, 0);
  await assert.rejects(save(t.withIdentity(maya), 0), /another tab/);
  assert.equal((await read(u)).revision, 1);
  assert.equal((await read(await start(t, other))).step, "personal");
  await assert.rejects(read(t), /Sign in/);
  await assert.rejects(save(t, 0), /Sign in/);
  await assert.rejects(t.action(api.transcripts.upload, upload), /Sign in/);
  await assert.rejects(
    t.mutation(api.transcripts.addSchool, { school: "A" }),
    /Sign in/,
  );
  await assert.rejects(
    t.mutation(api.transcripts.remove, { school: null, uploadedAt: null }),
    /Sign in/,
  );
});
test("school and TEAS PDFs stay private, support replacement and remove their stored bytes", async () => {
  const t = db(),
    u = await start(t, maya, 3),
    stranger = await start(t, other, 3);
  const school = "Westlake College";
  await u.mutation(api.transcripts.addSchool, { school });
  await assert.rejects(
    u.mutation(api.transcripts.addSchool, { school: " WESTLAKE   college " }),
    /already/,
  );
  assert.equal((await read(u)).documents[0].file, null);
  await u.action(api.transcripts.upload, { ...upload, school });
  await u.action(api.transcripts.upload, upload);
  const active = await read(u);
  assert.equal(active.documents.length, 2);
  const first = active.documents.find((r) => r.school === school).file;
  assert.equal(first.name, upload.name);
  assert.equal(first.storageId, undefined);
  assert.equal((await files(t)).length, 2);
  assert.deepEqual((await read(stranger)).documents, []);
  const slot = { school, uploadedAt: first.uploadedAt };
  await assert.rejects(stranger.mutation(api.transcripts.remove, slot));
  await assert.rejects(
    stranger.action(api.transcripts.upload, { ...upload, ...slot }),
  );
  await assert.rejects(u.action(api.transcripts.upload, { ...upload, school }));
  await u.action(api.transcripts.upload, {
    ...upload,
    ...slot,
    name: "new.pdf",
  });
  assert.equal((await files(t)).length, 2);
  const replacement = (await read(u)).documents.find(
    (r) => r.school === school,
  ).file;
  assert.equal(replacement.name, "new.pdf");
  await assert.rejects(u.mutation(api.transcripts.remove, slot));
  await u.mutation(api.transcripts.remove, {
    school,
    uploadedAt: replacement.uploadedAt,
  });
  await u.mutation(api.transcripts.remove, { school, uploadedAt: null });
  const teas = (await read(u)).documents[0];
  assert.equal(teas.school, null);
  await u.mutation(api.transcripts.remove, {
    school: null,
    uploadedAt: teas.file.uploadedAt,
  });
  assert.deepEqual(await files(t), []);
});
test("reject invalid uploads, cross-account IDs and malformed drafts without storing blobs", async () => {
  const t = db(),
    u = await start(t);
  await assert.rejects(u.action(api.transcripts.upload, upload));
  await assert.rejects(
    u.mutation(api.transcripts.addSchool, { school: "School" }),
  );
  for (let i = 0; i < 3; i++)
    await save(u, i, "next", { ...data, pathways: [], schools: [] });
  for (const values of [
    { name: "x.js" },
    { name: "../file.pdf" },
    { bytes: new ArrayBuffer(maxBytes + 1) },
    { bytes: new ArrayBuffer(9) },
    { storageId: "foreign" },
    { school: "Other school" },
  ]) {
    await assert.rejects(
      u.action(api.transcripts.upload, { ...upload, ...values }),
    );
  }
  assert.equal((await files(t)).length, 0);
});

test("every field from the current forms survives a save and a new session", async () => {
  const t = db();
  const u = await start(t);
  const draft = {
    ...data,
    physical: {
      street: "2 Sample Ave",
      city: "Torrance",
      state: "CA",
      zip: "90501-0010",
    },
  };
  await save(u, 0, "next", draft);
  const resumed = await read(await start(t));
  assert.equal(resumed.step, "schools");
  assert.deepEqual(resumed.draft, draft);
  await save(u, 1, "draft", data);
  const shared = await read(await start(t));
  assert.deepEqual(shared.draft, data);
  assert.equal(shared.draft.physical, null);
});
