import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import { maxBytes } from "../convex/setup.ts";

const maya = {
  subject: "maya",
  email: "maya@example.test",
  emailVerified: true,
  issuer: "https://example.test",
};
const other = {
  subject: "jules",
  email: "jules@example.test",
  emailVerified: true,
  issuer: "https://example.test",
};
const address = {
  street: "44 Example Way",
  city: "Long Beach",
  state: "CA",
  zip: "90801",
};
const data = {
  contactConsent: true,
  firstName: "Maya",
  lastName: "Example",
  preferredFirstName: "May",
  phone: "(310) 555-0101",
  dateOfBirth: "2001-01-03",
  mailing: address,
  physical: null,
  schools: ["long-beach-city-college", "la-city-college"],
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
  target: { kind: "teas" },
  name: "sample.pdf",
  bytes: new TextEncoder().encode("%PDF-1.7\n% Only a test\n%%EOF").buffer,
  uploadedAt: null,
};
const files = (t) => t.run((ctx) => ctx.db.system.query("_storage").collect());
test("draft, back, resume and finish persist without documents and keep completed students home", async () => {
  const t = db(),
    u = await start(t);
  assert.equal((await read(u)).step, "personal");
  const partial = { ...(await read(u)).draft, firstName: "Maya" };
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
  assert.equal((await read(await start(t))).step, "review");
  await save(u, 7, "finish");
  assert.equal((await read(await start(t))).step, "home");
  await assert.rejects(save(u, 8, "back"), /latest/);
  await save(u, 8, "edit", {
    ...data,
    preferredFirstName: "M",
    physical: { ...address, city: "Torrance" },
  });
  const home = await read(await start(t));
  assert.equal(home.step, "home");
  assert.equal(home.draft.physical.city, "Torrance");
  assert.equal(home.draft.preferredFirstName, "M");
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
    t.mutation(api.transcripts.remove, {
      target: { kind: "teas" },
      uploadedAt: null,
    }),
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
  await u.action(api.transcripts.upload, {
    ...upload,
    target: { kind: "school", school },
  });
  await u.action(api.transcripts.upload, upload);
  const active = await read(u);
  assert.equal(active.documents.length, 2);
  const first = active.documents.find((r) => r.target.school === school).file;
  assert.equal(first.name, upload.name);
  assert.equal(first.storageId, undefined);
  assert.equal((await files(t)).length, 2);
  assert.deepEqual((await read(stranger)).documents, []);
  const slot = {
    target: { kind: "school", school },
    uploadedAt: first.uploadedAt,
  };
  await assert.rejects(stranger.mutation(api.transcripts.remove, slot));
  await assert.rejects(
    stranger.action(api.transcripts.upload, { ...upload, ...slot }),
  );
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...upload,
      target: { kind: "school", school },
    }),
  );
  await u.action(api.transcripts.upload, {
    ...upload,
    ...slot,
    name: "new.pdf",
  });
  assert.equal((await files(t)).length, 2);
  const replacement = (await read(u)).documents.find(
    (r) => r.target.school === school,
  ).file;
  assert.equal(replacement.name, "new.pdf");
  await assert.rejects(u.mutation(api.transcripts.remove, slot));
  await u.mutation(api.transcripts.remove, {
    target: { kind: "school", school },
    uploadedAt: replacement.uploadedAt,
  });
  await u.mutation(api.transcripts.remove, {
    target: { kind: "school", school },
    uploadedAt: null,
  });
  const teas = (await read(u)).documents[0];
  assert.deepEqual(teas.target, { kind: "teas" });
  await u.mutation(api.transcripts.remove, {
    target: { kind: "teas" },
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
    { target: { kind: "teas", school: "Wrong" } },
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

test("drafts allow incomplete details, require consent to advance, and support withdrawal after completion", async () => {
  const t = db(),
    u = await start(t);
  const stored = () => t.run((ctx) => ctx.db.query("students").unique());
  const pending = { ...data, contactConsent: false };
  assert.equal((await stored()).contactConsent, false);
  await save(u, 0, "draft", pending);
  await assert.rejects(save(u, 1, "next", pending), /contact/);
  assert.equal((await read(await start(t))).step, "personal");
  assert.equal((await stored()).contactConsentAt, undefined);
  await save(u, 1, "draft");
  const when = (await stored()).contactConsentAt;
  assert.equal(typeof when, "number");
  for (let i = 2; i < 6; i++) await save(u, i);
  assert.equal((await stored()).contactConsentAt, when);
  assert.equal((await stored()).currentStep, "review");
  await save(u, 6, "finish");
  assert.equal((await stored()).currentStep, undefined);
  await save(u, 7, "edit", pending);
  assert.equal((await stored()).contactConsentAt, undefined);
  assert.equal((await read(u)).step, "home");
});

test("normalization preserves legal spelling, both units, ZIP+4 and canonical phone numbers", async () => {
  const t = db(),
    u = await start(t);
  await save(u, 0, "next", {
    ...data,
    firstName: "  María   Jo ",
    lastName: "O’Neill",
    mailing: { ...address, state: "ca", unit: " Apt   8 ", zip: "908010221" },
    physical: { ...address, unit: "Suite 5" },
  });
  const saved = await t.run((ctx) => ctx.db.query("students").unique());
  assert.equal(saved.firstName, "María Jo");
  assert.equal(saved.lastName, "O’Neill");
  assert.deepEqual(saved.mailing, {
    ...address,
    unit: "Apt 8",
    zip: "90801-0221",
  });
  assert.equal(saved.physical.unit, "Suite 5");
  assert.equal(saved.phone, "+13105550101");
  assert.equal((await read(u)).draft.phone, data.phone);
  assert.equal((await read(u)).email, maya.email);
  await assert.rejects(
    save(u, 1, "next", { ...data, mailing: { ...address, state: "ZZ" } }),
  );
  await save(u, 1, "next", { ...data, phone: "+44 20 7946 0000" });
  assert.equal(
    (await t.run((ctx) => ctx.db.query("students").unique())).phone,
    "+442079460000",
  );
});

test("TEAS has no school and labeled supplemental files are private and independently replaceable", async () => {
  const t = db(),
    u = await start(t, maya, 3),
    stranger = await start(t, other, 3);
  await u.action(api.transcripts.upload, upload);
  const add = (label) =>
    u.action(api.transcripts.upload, {
      ...upload,
      target: { kind: "supplemental", label },
    });
  await add(" Reference  letter ");
  await add("Hours");
  await assert.rejects(add("REFERENCE LETTER"));
  await assert.rejects(add("  "));
  const rows = (await read(u)).documents;
  assert.equal(rows.length, 3);
  const ref = rows.find((r) => r.target.label === "Reference letter");
  const slot = { target: ref.target, uploadedAt: ref.file.uploadedAt };
  await assert.rejects(stranger.mutation(api.transcripts.remove, slot));
  await u.action(api.transcripts.upload, {
    ...upload,
    ...slot,
    name: "updated.pdf",
  });
  await assert.rejects(u.mutation(api.transcripts.remove, slot));
  assert.deepEqual((await read(stranger)).documents, []);
  assert.equal((await files(t)).length, 3);
  await t.run(async (ctx) => {
    const teas = await ctx.db.query("teasTranscripts").unique();
    assert.ok(!("school" in teas));
    assert.equal((await ctx.db.query("transcripts").collect()).length, 0);
    const extras = await ctx.db.query("supplementalDocuments").collect();
    assert.ok(extras.every((x) => x.studentId === teas.studentId));
  });
});

test("skip never finishes setup and review survives sign-out before explicit completion", async () => {
  const t = db(),
    u = await start(t);
  const empty = { ...data, schools: [], pathways: [] };
  await assert.rejects(save(u, 0, "skip", empty), /personal/);
  await save(u, 0, "next", empty);
  for (const [i, step] of ["schools", "pathways", "documents"].entries()) {
    assert.equal((await read(u)).step, step);
    await assert.rejects(save(u, i + 1, "finish", empty), /Review/);
    await save(u, i + 1, "skip", empty);
  }
  const again = await start(t);
  assert.equal((await read(again)).step, "review");
  const stored = () => t.run((ctx) => ctx.db.query("students").unique());
  assert.equal((await stored()).completedAt, undefined);
  for (const intent of ["skip", "next"])
    await assert.rejects(save(again, 4, intent, empty), /Review/);
  await save(again, 4, "back", empty);
  assert.equal((await read(again)).step, "documents");
  await save(again, 5, "skip", empty);
  await assert.rejects(
    save(again, 6, "finish", { ...empty, contactConsent: false }),
    /contact/,
  );
  await save(again, 6, "finish", empty);
  assert.equal(typeof (await stored()).completedAt, "number");
  assert.equal((await read(again)).step, "home");
});

test("ADN interests autosave, resume, remove and edit independently from attendance", async () => {
  const t = db(),
    u = await start(t);
  await save(u, 0, "next", { ...data, schools: [] });
  for (const invalid of [
    ["pacific-grove"],
    ["cni-college"],
    ["ucla"],
    [data.schools[0], data.schools[0]],
  ]) {
    await assert.rejects(
      save(u, 1, "draft", { ...data, schools: invalid }),
      /school/,
    );
  }
  await save(u, 1, "draft", data);
  const resumed = await read(await start(t));
  assert.equal(resumed.step, "schools");
  assert.deepEqual(resumed.draft.schools, data.schools);
  assert.deepEqual((await read(await start(t, other))).draft.schools, []);
  const one = { ...data, schools: data.schools.slice(1) };
  await save(u, 2, "next", one);
  assert.equal((await read(u)).step, "pathways");
  assert.deepEqual((await read(u)).draft.schools, one.schools);
  await save(u, 3, "next", one);
  await u.mutation(api.transcripts.addSchool, { school: "Sample College" });
  await save(u, 4, "next", one);
  await save(u, 5, "finish", one);
  await save(u, 6, "edit", { ...data, schools: [] });
  const profile = await read(u);
  assert.equal(profile.step, "home");
  assert.deepEqual(profile.draft.schools, []);
  assert.equal(profile.documents[0].target.school, "Sample College");
});

test("a returning student can replace fictional interests without guessing a real school", async () => {
  const t = db(),
    u = await start(t, maya, 1);
  await t.run(async (ctx) => {
    const s = await ctx.db.query("students").unique();
    await ctx.db.patch(s._id, {
      schools: ["bayview", "canyon-hills", data.schools[0]],
    });
  });
  const { draft } = await read(u);
  assert.deepEqual(draft.schools, [data.schools[0]]);
  await save(u, 1, "next", draft);
  assert.equal((await read(u)).step, "pathways");
  assert.deepEqual((await read(u)).draft.schools, [data.schools[0]]);
});

const modern = (u) => u.query(api.onboarding.get, { version: 2 });
test("college-specific resume, document deferral, direct review edits and request isolation", async () => {
  const t = db(),
    u = await start(t),
    second = await start(t, other);
  const program = data.schools[0] + ":adn";
  assert.equal((await modern(u)).step, "personal-information");
  await save(u, 0);
  const old = await modern(u);
  assert.equal(old.step, "colleges");
  assert.deepEqual(old.draft.pathways, [
    program,
    data.schools[0] + ":lvn-rn",
    data.schools[1] + ":adn",
  ]);
  const draft = {
    ...old.draft,
    pathways: [program],
    responses: [{ program, choices: ["course-4", "foster"] }],
  };
  await assert.rejects(
    save(u, 1, "next", { ...draft, pathways: ["la-city-college:lvn-rn"] }),
    /pathway/,
  );
  await assert.rejects(
    save(u, 1, "next", {
      ...draft,
      responses: [{ program, choices: ["unknown"] }],
    }),
    /pathway/,
  );
  await save(u, 1, "next", draft);
  await save(u, 2, "next", draft);
  const studentId = await t.run(
    async (ctx) =>
      (await ctx.db.query("students").collect()).find(
        (s) => s.currentStep === "documents",
      )._id,
  );
  const requests = [{ program, label: "Test course approval" }];
  await t.mutation(internal.onboarding.setDocumentRequests, {
    studentId,
    requests,
  });
  assert.deepEqual((await modern(u)).requests, requests);
  assert.deepEqual((await modern(second)).requests, []);
  await assert.rejects(
    t.mutation(internal.onboarding.setDocumentRequests, {
      studentId,
      requests: [{ program: "la-city-college:adn", label: "Test" }],
    }),
    /program/,
  );
  await save(u, 3, "skip", draft);
  const review = await modern(u);
  assert.equal(review.deferred, true);
  assert.deepEqual(review.draft.responses, draft.responses);
  await u.mutation(api.onboarding.save, {
    revision: 4,
    intent: "back",
    revisit: "documents",
    draft,
  });
  await save(u, 5, "next", draft);
  assert.equal((await modern(u)).deferred, false);
  await save(u, 6, "finish", draft);
  await save(u, 7, "edit", {
    ...draft,
    schools: [],
    pathways: [],
    responses: [],
  });
  assert.deepEqual((await modern(u)).requests, []);
  assert.equal((await modern(u)).step, "home");
});
test("a confirmed reading stays private and is cleared when the student replaces the PDF", async () => {
  const t = db(),
    u = await start(t, maya, 3),
    second = await start(t, other, 3);
  const reading = {
    pages: 1,
    method: "ocr",
    record: {
      kind: "teas",
      courses: [],
      exams: [{ date: "2026-02-02", score: 91, page: 1 }],
    },
    clues: [],
  };
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...upload,
      reading: {
        ...reading,
        record: {
          ...reading.record,
          exams: [{ date: "2026-02-02", score: 120, page: 1 }],
        },
      },
    }),
    /upload/,
  );
  assert.equal((await files(t)).length, 0);
  await u.action(api.transcripts.upload, { ...upload, reading });
  const current = async () => (await modern(u)).documents[0].file;
  assert.deepEqual((await current()).reading, reading);
  assert.equal((await current()).confirmedAt, undefined);
  const args = {
    target: upload.target,
    uploadedAt: (await current()).uploadedAt,
    accepted: true,
  };
  await assert.rejects(second.mutation(api.transcripts.confirm, args));
  await u.mutation(api.transcripts.confirm, args);
  assert.ok((await current()).confirmedAt);
  await u.action(api.transcripts.upload, {
    ...upload,
    uploadedAt: args.uploadedAt,
  });
  assert.equal((await current()).confirmedAt, undefined);
  assert.equal((await current()).reading, undefined);
  await assert.rejects(u.mutation(api.transcripts.confirm, args));
});

test("Comparison reopens Documents without advancing personal consent, overwriting answers or restarting a finished setup", async () => {
  const t = db(),
    u = await start(t);
  const open = (revision) =>
    u.mutation(api.onboarding.openDocuments, { revision });
  await assert.rejects(open(0), /Resume/);
  await save(u, 0);
  const draft = (await modern(u)).draft;
  await assert.rejects(open(0), /Resume/);
  await open(1);
  const current = await modern(u);
  assert.equal(current.step, "documents");
  assert.deepEqual(current.draft, draft);
  await save(u, 2, "next");
  assert.equal((await modern(u)).step, "review");
  await open(3);
  assert.equal((await modern(u)).step, "documents");
  await save(u, 4, "next");
  await save(u, 5, "finish");
  await open(6);
  assert.equal((await modern(u)).step, "home");
  assert.equal((await modern(u)).revision, 6);
});
