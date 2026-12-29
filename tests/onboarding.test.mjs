import test, { after } from "node:test";
import { localPages } from "../scripts/check-records.mjs";

// Exercise the actual server action and SDK with a network-isolated fake
// provider. Only synthetic documents generated below are used for this test.
const originalFetch = globalThis.fetch;
const originalKey = process.env.REDUCTO_API_KEY;
process.env.REDUCTO_API_KEY = "test-only";
const parsed = new Map();
let sent = 0,
  failRead = false;
globalThis.fetch = async (url, init) => {
  const { origin, pathname } = new URL(url);
  assert.equal(origin, "https://platform.reducto.ai");
  if (pathname === "/upload") {
    const file = init.body.get("file");
    assert.equal(file.name, "record.pdf");
    const id = "test-" + ++sent;
    parsed.set(id, await localPages(new Uint8Array(await file.arrayBuffer())));
    return Response.json({ file_id: id });
  }
  if (pathname === "/parse") {
    if (failRead)
      return Response.json({ error: "Unavailable" }, { status: 503 });
    const { input, settings } = JSON.parse(init.body);
    assert.equal(settings.persist_results, false);
    const pages = parsed.get(input);
    return Response.json({
      usage: { num_pages: pages.length, credits: 1.5 },
      result: {
        type: "full",
        chunks: [
          {
            blocks: pages.map((content, i) => ({
              type: "Text",
              content,
              bbox: { page: i + 1 },
            })),
          },
        ],
      },
    });
  }
  assert.equal(init.method, "DELETE");
  // The provider rejected deletion. Keep the simulated upload, including on failed reads.
  assert.ok(parsed.has(pathname.split("/").pop()));
  return Response.json({}, { status: 422 });
};
after(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.REDUCTO_API_KEY;
  else process.env.REDUCTO_API_KEY = originalKey;
  assert.equal(parsed.size, sent);
  parsed.clear();
});
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import {
  addressLines,
  maxBytes,
  personalErrors,
  poBoxNumber,
  recipientNames,
} from "../convex/setup.ts";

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
  documentConsent: true,
  firstName: "Maya",
  lastName: "Example",
  preferredFirstName: "May",
  phone: "(310) 555-0101",
  dateOfBirth: "2001-01-03",
  mailing: address,
  physical: null,
  schools: ["long-beach-city-college", "la-city-college"],
  pathways: ["adn"],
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
        "documentReader",
        "providerTasks",
        "providerCleanup",
        "metrics",
        "records",
        "syllabi",
        "fileRelease",
        "collegeDirectory",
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
import { readRelease } from "../scripts/import-guide.mjs";
const {
  guide: { colleges: _colleges, ...reference },
} = await readRelease();
async function start(t, identity = maya, count = 0) {
  await t.run(async (ctx) => {
    if (!(await ctx.db.query("programGuides").first()))
      await ctx.db.insert("programGuides", {
        ...reference,
        publishedAt: Date.now(),
      });
  });
  await t.mutation(internal.collegeDirectory.seed, {
    rows: [
      {
        unit: "117645",
        name: "Long Beach City College",
        search: "Long Beach City College LBCC",
      },
      {
        unit: "113856",
        name: "East Los Angeles College",
        search: "East Los Angeles College ELAC",
      },
    ],
  });
  const u = t.withIdentity(identity);
  await u.mutation(api.students.ensure, {});
  for (let i = 0; i < count; i++) await save(u, i);
  return u;
}
// Small, real one-page PDF. The server derives all observations from its bytes.
function pdf(...lines) {
  const stream =
    "BT /F1 10 Tf 36 700 Td 15 TL " +
    lines.map((l) => "(" + l + ") Tj T*").join(" ") +
    " ET";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 610 780] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let raw = "%PDF-1.7\n",
    refs = "0000000000 65535 f \n";
  objs.forEach((o, i) => {
    refs += String(raw.length).padStart(10, "0") + " 00000 n \n";
    raw += i + 1 + " 0 obj\n" + o + "\nendobj\n";
  });
  raw +=
    "xref\n0 6\n" +
    refs +
    "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
    raw.length +
    "\n%%EOF";
  return new TextEncoder().encode(raw).buffer;
}
const school = "Long Beach City College",
  collegeId = "117645";
const schoolPDF = pdf(
  school,
  "Unofficial Transcript",
  "2026 Spring",
  "READ 84 Analytical Reading 3.00 3.00 A 12.00",
);
const extraPDF = pdf("A confidential supplemental document example");
const upload = {
  consent: "reducto-v1",
  target: { kind: "teas" },
  name: "sample.pdf",
  bytes: pdf("ATI TEAS Version 7 02/02/2026 91%"),
  uploadedAt: null,
};
const transcript = {
  ...upload,
  bytes: schoolPDF,
  target: { kind: "school", school },
};
const proof = (label, bytes = extraPDF) => ({
  ...upload,
  bytes,
  target: { kind: "supplemental", label },
});
async function completeFiles(u) {
  await u.mutation(api.transcripts.addSchool, { collegeId });
  await u.action(api.transcripts.upload, transcript);
  await u.mutation(api.transcripts.setCoverage, { answer: "complete" });
  await u.action(api.transcripts.upload, upload);
  await u.action(
    api.transcripts.upload,
    proof(
      "High school transcript, diploma or GED",
      pdf("High School Diploma - Awarded June 2020"),
    ),
  );
}
const files = (t) => t.run((ctx) => ctx.db.system.query("_storage").collect());
test("draft, back, resume and finish persist with required documents and keep completed students home", async () => {
  const t = db(),
    u = await start(t);
  assert.equal((await read(u)).step, "personal");
  const began = () =>
    t.run(
      async (ctx) =>
        (await ctx.db.query("students").unique()).onboardingStartedAt,
    );
  assert.equal(await began(), null);
  const partial = { ...(await read(u)).draft, firstName: "Maya" };
  await save(u, 0, "draft", partial);
  const firstSave = await began();
  assert.ok(Number.isFinite(firstSave));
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
  await completeFiles(u);
  await save(u, 6);
  assert.equal((await read(await start(t))).step, "review");
  await save(u, 7, "finish");
  assert.equal(await began(), firstSave);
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
    t.mutation(api.transcripts.addSchool, { collegeId }),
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

  await u.mutation(api.transcripts.addSchool, { collegeId });
  await assert.rejects(
    u.mutation(api.transcripts.addSchool, { collegeId }),
    /already/,
  );
  assert.equal((await read(u)).documents[0].file, null);
  await u.action(api.transcripts.upload, {
    ...transcript,
  });
  await u.action(api.transcripts.upload, upload);
  const active = await read(u);
  assert.equal(active.documents.length, 2);
  const first = active.documents.find((r) => r.target.school === school).file;
  assert.equal(
    first.name,
    "Example, M - Transcript - Long Beach City College.pdf",
  );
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
    bytes: schoolPDF,
    name: "new.pdf",
  });
  assert.equal((await files(t)).length, 2);
  const replacement = (await read(u)).documents.find(
    (r) => r.target.school === school,
  ).file;
  assert.equal(replacement.name, first.name);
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
  for (let i = 0; i < 3; i++) await save(u, i);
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

test("permissions alone cannot advance Personal and field errors agree with the database", async () => {
  const t = db(),
    u = await start(t);
  const incomplete = {
    ...data,
    firstName: " ",
    lastName: "",
    phone: "",
    dateOfBirth: "",
    mailing: { street: "", city: " ", state: "", zip: "" },
  };
  const today = "2026-12-28";
  const errors = personalErrors(incomplete, today);
  assert.deepEqual(Object.keys(errors), [
    "firstName",
    "lastName",
    "phone",
    "dateOfBirth",
    "mailing-street",
    "mailing-city",
    "mailing-state",
    "mailing-zip",
  ]);
  await save(u, 0, "draft", incomplete);
  for (const [change, key] of [
    [incomplete, "firstName"],
    [{ dateOfBirth: "2001-02-29" }, "dateOfBirth"],
    [{ phone: "31055" }, "phone"],
    [{ mailing: { ...address, state: "XX" } }, "mailing-state"],
    [{ physical: { ...address, zip: "902" } }, "physical-zip"],
    [
      {
        otherNames: [
          { firstName: "", lastName: "" },
          { firstName: "Jen", lastName: "" },
        ],
      },
      "other-last-1",
    ],
    [{ documentConsent: false }, "documentConsent"],
    [{ contactConsent: false }, "contactConsent"],
  ]) {
    const draft = { ...data, ...change };
    const message = personalErrors(draft, today)[key];
    assert.ok(message, key);
    await assert.rejects(save(u, 1, "next", draft), (err) =>
      err.message.includes(message),
    );
  }
  const resumed = await read(await start(t));
  assert.equal(resumed.revision, 1);
  assert.equal(resumed.draft.firstName, "");
  assert.deepEqual(personalErrors(data, today), {});
  await save(u, 1, "next", data);
  assert.equal((await read(u)).step, "schools");
});

test("PO Box names follow the profile, preserve a chosen recipient and support post office street addressing", async () => {
  const t = db(),
    u = await start(t);
  const mailing = { ...address, street: "PO Box 0098" };
  const names = { otherNames: [{ firstName: "Maya", lastName: "Jones" }] };
  const draft = { ...data, ...names, mailing };
  assert.deepEqual(recipientNames(draft), [
    "Maya Example",
    "May Example",
    "Maya Jones",
  ]);
  assert.deepEqual(addressLines(mailing, draft), [
    "Maya Example",
    "PO Box 0098",
    "Long Beach, CA 90801",
  ]);
  assert.equal(
    addressLines(mailing, { ...draft, lastName: "Smith" })[0],
    "Maya Smith",
  );
  const physical = {
    ...mailing,
    boxName: "May Example",
    boxStreet: "  10   Main St ",
  };
  await save(u, 0, "draft", {
    ...draft,
    mailing: { ...mailing, boxName: "Maya Jones" },
    physical,
  });
  const { draft: resumed } = await read(await start(t));
  assert.equal(resumed.mailing.boxName, "Maya Jones");
  assert.equal(resumed.physical.boxStreet, "10 Main St");
  assert.deepEqual(addressLines(resumed.physical, resumed), [
    "May Example",
    "10 Main St UNIT 0098",
    "Long Beach, CA 90801",
  ]);
  await assert.rejects(
    save(u, 1, "next", { ...resumed, otherNames: [] }),
    /Choose a name/,
  );
  await assert.rejects(
    save(u, 1, "next", {
      ...resumed,
      physical: { ...physical, boxStreet: "PO Box 5" },
    }),
    /post office street address/,
  );
  await save(u, 1, "next", {
    ...resumed,
    physical: { ...physical, street: address.street },
  });
  assert.deepEqual((await read(u)).draft.physical, address);
});

test("PO Box drafts resume, require a number, and preserve leading zeroes in both addresses", async () => {
  const t = db();
  const u = await start(t);
  const draft = {
    ...data,
    mailing: { ...address, street: "P.O. Box #0021" },
    physical: { ...address, street: "PO Box " },
  };
  await save(u, 0, "draft", draft);
  const restored = await read(await start(t));
  assert.equal(restored.draft.mailing.street, "PO Box 0021");
  assert.equal(poBoxNumber(restored.draft.physical.street), "");
  await assert.rejects(save(u, 1, "next", draft), /PO Box number.*physical/);
  await assert.rejects(
    save(u, 1, "next", {
      ...draft,
      mailing: { ...address, street: "Post Office Box" },
      physical: null,
    }),
    /PO Box number.*mailing/,
  );
  await save(u, 1, "next", {
    ...draft,
    physical: { ...address, street: "PO Box 0004", zip: "908010042" },
  });
  const next = await read(await start(t));
  assert.equal(next.step, "schools");
  assert.deepEqual(next.draft.physical, {
    ...address,
    street: "PO Box 0004",
    zip: "90801-0042",
  });
  assert.equal(poBoxNumber(next.draft.physical.street), "0004");
  assert.equal(poBoxNumber("171 Boxwood St"), null);
  await save(u, 2, "draft", { ...draft, physical: null });
  const same = await read(await start(t));
  assert.equal(same.draft.physical, null);
  assert.equal(same.draft.mailing.street, "PO Box 0021");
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
  for (let i = 2; i < 5; i++) await save(u, i);
  await completeFiles(u);
  await save(u, 5);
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
      bytes: extraPDF,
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
    bytes: extraPDF,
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

test("no skip or deep-link bypass, even through legacy clients, and finish rechecks evidence", async () => {
  const t = db(),
    u = await start(t);
  const empty = { ...data, schools: [], pathways: [] };
  for (let i = 0; i < 4; i++) {
    await assert.rejects(save(u, i, "skip"));
    if (i === 1 || i === 2)
      await assert.rejects(
        u.mutation(api.onboarding.openDocuments, { revision: i }),
        /Resume/,
      );
    if (i > 0) await assert.rejects(save(u, i, "next", empty), /college/);
    if (i === 2)
      await assert.rejects(
        save(u, i, "next", { ...data, pathways: [] }),
        /pathway/,
      );
    if (i === 3) {
      await assert.rejects(save(u, i), /transcript/);
      await completeFiles(u);
    }
    await save(u, i);
  }
  const again = await start(t);
  assert.equal((await read(again)).step, "review");
  await assert.rejects(
    save(again, 4, "finish", { ...data, contactConsent: false }),
    /contact/,
  );
  await assert.rejects(save(again, 4, "next"), /Review/);
  await save(again, 4, "back");
  assert.equal((await read(again)).step, "documents");
  await save(again, 5);
  await save(again, 6, "finish");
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
  await u.mutation(api.transcripts.addSchool, { collegeId });
  await u.action(api.transcripts.upload, transcript);
  await u.mutation(api.transcripts.setCoverage, { answer: "complete" });
  await save(u, 4, "next", one);
  await save(u, 5, "finish", one);
  await save(u, 6, "edit", { ...data, schools: [] });
  const profile = await read(u);
  assert.equal(profile.step, "home");
  assert.deepEqual(profile.draft.schools, []);
  assert.equal(profile.documents[0].target.school, school);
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
test("college-specific resume, course sources, mandatory evidence, direct review edits and request isolation", async () => {
  const t = db(),
    u = await start(t),
    second = await start(t, other);
  const program = data.schools[0] + ":adn";
  assert.equal((await modern(u)).step, "personal-information");
  await save(u, 0);
  const old = await modern(u);
  assert.equal(old.step, "colleges");
  assert.deepEqual(old.draft.pathways, [program, data.schools[1] + ":adn"]);
  const draft = {
    ...old.draft,
    schools: [data.schools[0]],
    pathways: [program],
    responses: [
      {
        program,
        choices: ["course-4", "foster"],
        sources: [{ choice: "course-4", via: "college", collegeId }],
      },
    ],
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
  await completeFiles(u);
  await assert.rejects(save(u, 3, "next", draft), /Foster/);
  await u.action(
    api.transcripts.upload,
    proof(
      "Foster care verification or court record",
      pdf("Foster care verification by court"),
    ),
  );
  await assert.rejects(save(u, 3, "next", draft), /Test course approval/);
  await u.action(api.transcripts.upload, proof("Test course approval"));
  await save(u, 3, "next", draft);
  const review = await modern(u);
  assert.deepEqual(
    review.checks.map((c) => c.status),
    ["not_found", "found"],
  );
  assert.deepEqual(review.draft.responses, draft.responses);
  await u.mutation(api.onboarding.save, {
    revision: 4,
    intent: "back",
    revisit: "documents",
    draft,
  });
  await save(u, 5, "next", draft);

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
    method: "text",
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
    /reading|upload/i,
  );
  assert.equal((await files(t)).length, 0);
  await u.action(api.transcripts.upload, upload);
  const current = async () => (await modern(u)).documents[0].file;
  {
    const { method, consent, ...record } = (await current()).reading;
    assert.equal(method, "reducto");
    assert.equal(consent.version, "account-v2");
    assert.ok(consent.at > 0);
    assert.deepEqual({ ...record, method: "text" }, reading);
  }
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
  {
    const { method, consent, ...record } = (await current()).reading;
    assert.equal(method, "reducto");
    assert.equal(consent.version, "account-v2");
    assert.ok(consent.at > 0);
    assert.deepEqual({ ...record, method: "text" }, reading);
  }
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
  await assert.rejects(open(1), /Resume/);
  await save(u, 1);
  await save(u, 2);
  await completeFiles(u);
  await save(u, 3);
  assert.equal((await modern(u)).step, "review");
  await open(4);
  assert.deepEqual((await modern(u)).draft, draft);
  assert.equal((await modern(u)).step, "documents");
  await save(u, 5);
  await save(u, 6, "finish");
  await open(7);
  assert.equal((await modern(u)).step, "home");
  assert.equal((await modern(u)).revision, 7);
});

test("directory IDs prevent duplicate and arbitrary names, with a non-destructive legacy relink", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await assert.rejects(
    u.mutation(api.transcripts.addSchool, {
      school: "long beach city colleges",
    }),
  );
  await assert.rejects(
    u.mutation(api.transcripts.addSchool, { collegeId: "999999" }),
    /directory/,
  );
  await t.run(async (ctx) => {
    const s = await ctx.db.query("students").unique();
    await ctx.db.insert("transcripts", {
      studentId: s._id,
      school: "long beach city colleges",
    });
  });
  await u.mutation(api.transcripts.addSchool, {
    collegeId,
    legacySchool: "long beach city colleges",
  });
  const [row] = (await modern(u)).documents;
  assert.equal(row.target.school, school);
  assert.equal(row.collegeId, collegeId);
  await assert.rejects(
    u.mutation(api.transcripts.addSchool, { collegeId }),
    /already/,
  );
});

test("secondary records and college instructions stay separate from academic transcripts", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await u.mutation(api.transcripts.addSchool, { collegeId });
  for (const bytes of [
    pdf(
      "High School Academic Transcript",
      "Fall 2024 English",
      "GPA 3.4 Credits 12",
    ),
    pdf("College transcript request", "List your GPA and course grades here."),
    pdf("ATI TEAS accommodation approval letter for the testing center"),
  ]) {
    await assert.rejects(
      u.action(api.transcripts.upload, { ...transcript, bytes }),
    );
    assert.equal((await files(t)).length, 0);
  }
  await u.action(
    api.transcripts.upload,
    proof(
      "Exam letter",
      pdf("ATI TEAS accommodation approval letter for the testing center"),
    ),
  );
  assert.equal((await files(t)).length, 1);
});
test("type checks run on real bytes before storage and failed replacements leave the prior file intact", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await u.mutation(api.transcripts.addSchool, { collegeId });
  for (const bad of [
    { ...transcript, bytes: upload.bytes },
    { ...upload, bytes: transcript.bytes },
    proof("Other", upload.bytes),
    proof("Other", schoolPDF),
    { ...transcript, bytes: extraPDF },
    {
      ...upload,
      bytes: pdf("Practice Assessment ATI TEAS Version 7 02/02/2026 91%"),
    },
    { ...upload, bytes: pdf("ATI TEAS Version 7 02/30/2026 90%") },
    {
      ...transcript,
      bytes: pdf(
        "Class Description Term Units Status",
        "Anatomy I 2026 3.0 Planned",
      ),
    },
  ]) {
    await assert.rejects(u.action(api.transcripts.upload, bad));
    assert.equal((await files(t)).length, 0);
  }
  await u.action(api.transcripts.upload, transcript);
  const previous = (await modern(u)).documents[0].file;
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...transcript,
      bytes: upload.bytes,
      uploadedAt: previous.uploadedAt,
    }),
  );
  assert.deepEqual((await modern(u)).documents[0].file, previous);
  assert.equal((await files(t)).length, 1);
});
test("courses use their chosen transcript or certificate, attachments stay scoped, and replacing evidence invalidates results", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await completeFiles(u);
  const { draft } = await modern(u);
  const program = draft.pathways[0];
  const sources = [
    { choice: "course-1", via: "college", collegeId },
    { choice: "course-7", via: "external" },
  ];
  draft.responses = [{ program, choices: ["course-1", "course-7"], sources }];
  await save(u, 3, "draft", draft);
  assert.deepEqual(
    (await modern(u)).checks.map((c) => c.status),
    ["found", "missing"],
  );
  await assert.rejects(save(u, 4, "next", draft), /Medical Spanish/);
  const cert = proof(
    "Medical Spanish · Certificate of completion",
    pdf("Certificate of completion for Medical Spanish"),
  );
  await u.action(api.transcripts.upload, cert);
  assert.deepEqual(
    (await modern(u)).checks.map((c) => c.status),
    ["found", "review"],
  );
  const otherDoc = proof("Award letter");
  const requirement = { program, key: "course-1" };
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...otherDoc,
      requirement: { program: "invalid", key: "course-1" },
    }),
  );
  await u.action(api.transcripts.upload, { ...otherDoc, requirement });
  const matched = (await modern(u)).documents.find(
    (r) => r.target.label === "Award letter",
  );
  assert.deepEqual(matched.requirement, requirement);
  await u.mutation(api.transcripts.link, {
    target: matched.target,
    uploadedAt: matched.file.uploadedAt,
    requirement: { program, key: "course-7" },
  });
  assert.equal(
    (await modern(u)).documents.find((r) => r.target.label === "Award letter")
      .requirement.key,
    "course-7",
  );
  const prior = (await modern(u)).documents.find(
    (r) => r.target.label === cert.target.label,
  );
  await u.action(api.transcripts.upload, {
    ...cert,
    bytes: pdf("Certificate of completion for Medical Math"),
    uploadedAt: prior.file.uploadedAt,
  });
  assert.equal((await modern(u)).checks[1].status, "review");
  await u.action(api.transcripts.upload, {
    ...cert,
    uploadedAt: (await modern(u)).documents.find(
      (r) => r.target.label === cert.target.label,
    ).file.uploadedAt,
  });
  sources[0].collegeId = "113856";
  await assert.rejects(save(u, 4, "next", draft), /source/);
  sources[0].collegeId = collegeId;
  await save(u, 4, "next", draft);
  assert.deepEqual((await modern(u)).draft.responses, draft.responses);
});

test("district issuers, transcript replacements and pending grades use the published catalog", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await completeFiles(u);
  const { draft, documents } = await modern(u);
  const { readRelease } = await import("../scripts/import-guide.mjs");
  const {
    entries,
    guide: { colleges, ...guide },
  } = await readRelease();
  const campus = "East Los Angeles College";
  const target = { kind: "school", school: campus };
  await t.run(async (ctx) => {
    for (const e of entries.filter((e) =>
      [campus, guide.school].includes(e.college),
    ))
      await ctx.db.insert("guideCatalogs", {
        ...e,
        version: guide.catalogVersion,
      });
  });
  const source = entries
    .find((e) => e.college === campus)
    .subjects.find((s) => s.descriptor === "PSY 180").approvals[0].codes[0];
  const district = (grade) =>
    pdf(
      "Beginning of Credit Record",
      "2026 Fall",
      "Course College Title",
      source +
        " ELAC Abbreviated Title 3.00 " +
        (grade ? "3.00 B 9.00" : "0.00 0.00"),
    );
  const original = documents.find((r) => r.target.school === school).file;
  const count = (await files(t)).length;
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...transcript,
      bytes: district(true),
      uploadedAt: original.uploadedAt,
    }),
    /from Los Angeles Community College District/,
  );
  assert.equal((await files(t)).length, count);
  assert.deepEqual(
    (await modern(u)).documents.find((r) => r.target.school === school).file,
    original,
  );
  await u.mutation(api.transcripts.addSchool, { collegeId: "113856" });
  await u.action(api.transcripts.upload, {
    ...transcript,
    target,
    bytes: district(false),
  });
  draft.responses = [
    {
      program: draft.pathways[0],
      choices: ["course-3"],
      sources: [{ choice: "course-3", via: "college", collegeId: "113856" }],
    },
  ];
  await save(u, 3, "draft", draft);
  const pending = await modern(u);
  assert.equal(pending.checks[0].status, "pending_grade");
  const prev = pending.documents.find((r) => r.target.school === campus).file;
  await u.action(api.transcripts.upload, {
    ...transcript,
    target,
    bytes: district(true),
    uploadedAt: prev.uploadedAt,
  });
  assert.equal((await modern(u)).checks[0].status, "found");
});

test("one linked FAFSA fulfills the upload for both choices, and a different record does not", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await completeFiles(u);
  const { draft } = await modern(u);
  const program = draft.pathways[0];
  draft.responses = [{ program, choices: ["income", "first"] }];
  await save(u, 3, "draft", draft);
  const requirement = { program, key: "income" };
  const label = "Evidence from school";
  await u.action(api.transcripts.upload, {
    ...proof(label, pdf("Foster care verification by court")),
    requirement,
  });
  const before = await modern(u);
  assert.deepEqual(
    before.checks.map((c) => c.status),
    ["review", "review"],
  );
  const row = before.documents.find((r) => r.target.label === label);
  await u.action(api.transcripts.upload, {
    ...proof(label, pdf("FAFSA Submission Summary")),
    requirement,
    uploadedAt: row.file.uploadedAt,
  });
  const after = await modern(u);
  assert.deepEqual(
    after.checks.map((c) => c.status),
    ["found", "found"],
  );
  assert.equal(after.checks[0].document, after.checks[1].document);
  await save(u, 4, "next", draft);
});

test("consent precedes every transfer and a Reducto outage cannot overwrite an earlier reading", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  const before = sent;
  const { consent, ...withoutPrompt } = upload;
  const revoke = { ...data, documentConsent: false };
  await save(u, 3, "draft", revoke);
  await assert.rejects(
    u.action(api.transcripts.upload, upload),
    /Allow document/,
  );
  assert.equal(sent, before);
  await save(u, 4, "draft", data);
  await u.action(api.transcripts.upload, withoutPrompt);
  const original = (await modern(u)).documents[0].file;
  assert.equal(original.reading.method, "reducto");
  const replacement = { ...withoutPrompt, uploadedAt: original.uploadedAt };
  await save(u, 5, "draft", revoke);
  await assert.rejects(
    u.action(api.transcripts.upload, replacement),
    /Allow document/,
  );
  assert.equal(sent, before + 1);
  await save(u, 6, "draft", data);
  failRead = true;
  try {
    await assert.rejects(
      u.action(api.transcripts.upload, { ...replacement, consent }),
      /Reducto couldn’t process/,
    );
  } finally {
    failRead = false;
  }
  assert.equal((await files(t)).length, 1);
  assert.deepEqual((await modern(u)).documents[0].file, original);
  const runs = await t.run((ctx) => ctx.db.query("readerUsage").collect());
  assert.equal(runs.length, 2);
  assert.ok(
    parsed.has("test-" + (before + 1)) && parsed.has("test-" + (before + 2)),
  );
  assert.equal(runs[0].process, "teas");
  assert.equal(runs[0].credits, 1.5);
  assert.equal(runs[0].failed, false);
  assert.equal(runs[1].failed, true);
  assert.equal(runs[1].pages, undefined);
  assert.ok(
    runs.every((r) => r.cleanupFailed && r.student === runs[0].student),
  );
  assert.match(runs[0].student, /^[a-f0-9]{12}$/);
  const obligations = await t.run((ctx) => ctx.db.query("deletionTasks").collect());
  const uploads = obligations.filter((task) => task.kind === "upload");
  assert.equal(uploads.length, 2);
  assert.ok(uploads.every((task) => task.state === "review" && task.handle));
  assert.doesNotMatch(JSON.stringify(obligations), /Maya|@|\.pdf|test-/i);
  assert.doesNotMatch(JSON.stringify(runs), /Maya|@|\.pdf|test-/i);
});
test("portal menu links don't turn schedules into transcripts or completed courses", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  const data = pdf(
    "Example Community College",
    "Course History",
    "View Unofficial Transcript",
    "Official Transcript Requests",
    "Class Description Term Units Status",
    "ENG 37 Literature 2026 Spring 3.00 In Prog",
    "ART 11 Ceramics Fall 2026 4.00 In Progress",
  );
  await u.mutation(api.transcripts.addSchool, { collegeId });
  await assert.rejects(
    u.action(api.transcripts.upload, { ...transcript, bytes: data }),
    /college transcript/,
  );

  for (const label of ["In-progress classes", "My fall enrollment"]) {
    await u.action(api.transcripts.upload, proof(label, data));
    const row = (await modern(u)).documents.find(
      (d) => d.target.label === label,
    );
    const { record } = row.file.reading;
    assert.equal(record.kind, "schedule");
    assert.deepEqual(
      record.courses.map((c) => [c.code, c.title, c.term, c.units, c.grade]),
      [
        ["ENG 37", "Literature", "Spring 2026", 3, undefined],
        ["ART 11", "Ceramics", "Fall 2026", 4, undefined],
      ],
    );
    await u.mutation(api.transcripts.confirm, {
      target: row.target,
      uploadedAt: row.file.uploadedAt,
      accepted: true,
    });
  }
});

test("at least one verified transcript and a precise list of pending colleges persist through review", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  const cover = (answer) => u.mutation(api.transcripts.setCoverage, { answer });
  await assert.rejects(cover("complete"), /matching transcript/);
  await completeFiles(u);
  await assert.rejects(cover("partial"), /outstanding/);
  await u.mutation(api.transcripts.addSchool, { collegeId: "113856" });
  assert.equal((await modern(u)).coverage, undefined);
  await assert.rejects(cover("complete"), /outstanding/);
  await assert.rejects(save(u, 3), /Confirm/);
  const row = (await modern(u)).documents.find((r) => r.collegeId === "113856");
  await u.mutation(api.transcripts.setAwardExpected, {
    target: row.target,
    uploadedAt: null,
    expected: true,
  });
  await cover("partial");
  await save(u, 3);
  const p = await modern(await start(t));
  assert.equal(p.coverage, "partial");
  assert.equal(
    p.documents.find((r) => r.collegeId === "113856").awardExpected,
    true,
  );
  await save(u, 4, "back");
  await u.mutation(api.transcripts.remove, {
    target: row.target,
    uploadedAt: null,
  });
  assert.equal((await modern(u)).coverage, undefined);
});
test("a name discrepancy pauses replacement, requires the exact same file and uses one reading", async (testContext) => {
  testContext.mock.timers.enable({ apis: ["setTimeout"] });
  const t = db(),
    u = await start(t, maya, 3);
  await completeFiles(u);
  const current = async () =>
    (await modern(u)).documents.find((r) => r.collegeId === collegeId).file;
  const saved = await current();
  const replacement = {
    ...transcript,
    uploadedAt: saved.uploadedAt,
    bytes: pdf(
      school,
      "Unofficial Transcript",
      "Student Name: Former, Maya",
      "2026 Spring",
      "READ 84 Analytical Reading 3.00 3.00 A 12.00",
    ),
  };
  const before = sent;
  const countReads = () =>
    t.run(async (ctx) => (await ctx.db.query("readerUsage").collect()).length);
  const previousReads = await countReads();
  const first = await u.action(api.transcripts.upload, replacement);
  assert.equal(first.holder, "Former, Maya");
  assert.deepEqual(await current(), saved);
  assert.equal((await files(t)).length, 3);
  await u.mutation(api.transcripts.cancelName, { key: first.key });
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...replacement,
      alternateKey: first.key,
    }),
    /expired/,
  );
  const second = await u.action(api.transcripts.upload, replacement);
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...replacement,
      alternateKey: second.key,
      bytes: schoolPDF,
    }),
    /expired/,
  );
  await u.action(api.transcripts.upload, {
    ...replacement,
    alternateKey: second.key,
  });
  assert.equal(sent, before + 2);
  assert.equal(await countReads(), previousReads + 2);
  assert.equal((await current()).reading.alternateName, true);
  assert.equal((await files(t)).length, 3);
  assert.ok(
    !(await t.run((ctx) => ctx.db.query("students").unique())).pendingName,
  );
});
test("school proof is mandatory before storage and relinking, while unrelated supporting material is retained for review", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  const label = "High school transcript, diploma or GED";
  for (const line of [
    "GED practice test",
    "Request for a high school diploma",
    "High School Transcript Request",
    "Diploma",
    "Volunteer letter",
  ]) {
    await assert.rejects(
      u.action(api.transcripts.upload, proof(label, pdf(line))),
      /high school/,
    );
  }
  assert.equal((await files(t)).length, 0);
  await u.action(
    api.transcripts.upload,
    proof(
      "Extension coursework",
      pdf(
        "Certificate of Completion",
        "Issued by: Private Extension",
        "Applied Care",
      ),
    ),
  );
  const p = await modern(u),
    doc = p.documents[0];
  assert.equal(doc.file.reading.completion.provider, "Private Extension");
  await assert.rejects(
    u.mutation(api.transcripts.link, {
      target: doc.target,
      uploadedAt: doc.file.uploadedAt,
      requirement: { program: p.draft.pathways[0], key: "proof:" + label },
    }),
    /high school/,
  );
  assert.equal((await files(t)).length, 1);
});

test("other names autosave as drafts and require unique complete pairs to proceed", async () => {
  const u = await start(db());
  const incomplete = { firstName: "Maya", lastName: "" };
  const former = { firstName: "Maya", lastName: "Former" };
  const draft = (...otherNames) => ({ ...data, otherNames });
  await save(u, 0, "draft", draft(incomplete));
  assert.deepEqual((await modern(u)).draft.otherNames, [incomplete]);
  await assert.rejects(save(u, 1, "next", draft(incomplete)), /both parts/);
  for (const names of [
    [{ firstName: "Maya", lastName: "Example" }],
    [{ firstName: "MAY", lastName: "Example" }],
    [former, { firstName: "Máya", lastName: "FORMER " }],
  ])
    await assert.rejects(save(u, 1, "next", draft(...names)), /each name once/);
  await save(
    u,
    1,
    "next",
    draft(
      { firstName: "", lastName: "  " },
      { ...former, lastName: " Former " },
    ),
  );
  assert.deepEqual((await modern(u)).draft.otherNames, [former]);
});

test("all document types match saved names and recheck without another PDF transfer", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await save(u, 3, "draft", {
    ...data,
    otherNames: [{ firstName: "Maya", lastName: "Former" }],
  });
  await u.mutation(api.transcripts.addSchool, { collegeId });
  const held = await u.action(api.transcripts.upload, {
    ...transcript,
    bytes: pdf(
      school,
      "Unofficial Transcript",
      "Name: Former, Maya",
      "2026 Spring",
      "READ 84 Analytical Reading 3.00 3.00 A 12.00",
    ),
  });
  assert.equal(held, null);
  await u.action(api.transcripts.upload, {
    ...upload,
    bytes: pdf("Name: May Example", "ATI TEAS Version 7 02/02/2026 91%"),
  });
  await u.action(
    api.transcripts.upload,
    proof("Some evidence", pdf("Name: Maya Former", "Volunteer hours: 88")),
  );
  const p = await modern(u);
  assert.deepEqual(
    p.documents.map((r) => r.file.nameMatch),
    ["other", "preferred", "other"],
  );
  assert.equal(
    p.documents[0].file.name,
    "Example, M - Transcript - Long Beach City College.pdf",
  );
  const before = sent;
  await save(u, 4, "draft", { ...data, otherNames: [] });
  assert.deepEqual(
    (await modern(u)).documents.map((r) => r.file.nameMatch),
    ["different", "preferred", "different"],
  );
  assert.equal(sent, before);
  const isolated = await modern(await start(t, other));
  assert.equal(isolated.draft.otherNames, undefined);
  assert.deepEqual(isolated.documents, []);
});

test("only a server-side directory entry can supply an alternate institution heading", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  const name = "ABC Forest Community College",
    campusName = "Forest Community College",
    unit = "456712";
  const { readRelease } = await import("../scripts/import-guide.mjs");
  const {
    guide: { colleges, ...guide },
    entries,
  } = await readRelease();
  await t.run(async (ctx) => {
    const receiver = entries.find((e) => e.college === guide.school);
    await ctx.db.insert("guideCatalogs", {
      ...receiver,
      version: guide.catalogVersion,
    });
  });
  await t.mutation(internal.collegeDirectory.seed, {
    rows: [{ unit, name, search: name, campusName }],
  });
  await u.mutation(api.transcripts.addSchool, { collegeId: unit });
  const doc = {
    ...transcript,
    target: { kind: "school", school: name },
    bytes: pdf(
      "Unofficial Transcript",
      "Institution Info: " + campusName,
      "Fall 2025",
      "Course Title Credits Grade",
      "PSY 240 Developmental Psychology 3 IP",
    ),
  };
  await assert.rejects(
    u.action(api.transcripts.upload, {
      ...doc,
      bytes: pdf(
        "Unofficial Transcript",
        "Institution Info: North " + campusName,
        "Fall 2025",
        "Course Title Credits Grade",
        "MATH 100 Statistics 3 A",
      ),
    }),
    /issuing college/,
  );
  assert.equal((await modern(u)).documents[0].file, null);
  await u.action(api.transcripts.upload, doc);
  const file = (await modern(u)).documents[0].file;
  assert.equal(file.reading.issuer, name);
  assert.equal(file.reading.record.courses[0].campus, name);
  assert.equal(file.reading.record.courses[0].grade, undefined);
  assert.equal(
    (await modern(u)).courseIndex[0].title,
    "Developmental psychology",
  );
});

test("a syllabus stays tied to the source row without creating a correction or replacing the transcript", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await completeFiles(u);
  await save(u, (await read(u)).revision);
  await save(u, (await read(u)).revision, "finish");
  const mine = () => u.query(api.records.mine, {});
  const doc = (await mine()).documents.find((d) => d.target.kind === "school");
  const course = {
    school,
    key: "course-0",
    uploadedAt: doc.uploadedAt,
    previous: null,
  };
  const syllabus = (bytes, previous = null) =>
    u.action(api.syllabi.upload, { course, bytes, previous });
  const baseline = (await files(t)).length;
  await assert.rejects(syllabus(extraPDF), /syllabus/);
  await assert.rejects(syllabus(schoolPDF), /transcripts/);
  assert.equal((await files(t)).length, baseline);
  const bytes = pdf(
    "READ 84 Course Syllabus",
    "Instructor and Office Hours",
    "Weekly Assignments",
  );
  await syllabus(bytes);
  const saved = (await mine()).syllabi[0];
  assert.equal(saved.code, "READ 84");
  assert.deepEqual(
    (await mine()).documents.find((d) => d.target.kind === "school"),
    doc,
  );
  assert.equal((await files(t)).length, baseline + 1);
  await assert.rejects(syllabus(bytes), /changed/);
  await syllabus(
    pdf("READ 84 Course Outline", "Grading policy"),
    saved.uploadedAt,
  );
  assert.equal((await files(t)).length, baseline + 1);
  const next = (await mine()).syllabi[0];
  assert.ok(next.uploadedAt > saved.uploadedAt);
  await u.mutation(api.syllabi.remove, {
    id: next.id,
    uploadedAt: next.uploadedAt,
  });
  assert.equal((await files(t)).length, baseline);
});

test("student preview resolves only the signed-in owner's exact slot and rejects stale files", async () => {
  const t = db(),
    u = await start(t, maya, 3),
    stranger = await start(t, other, 3);
  await completeFiles(u);
  const row = (await read(u)).documents.find((r) => r.target.kind === "school");
  const slot = { target: row.target, uploadedAt: row.file.uploadedAt };
  assert.deepEqual(
    new Uint8Array(await u.action(api.transcripts.preview, slot)),
    new Uint8Array(schoolPDF),
  );
  await assert.rejects(t.action(api.transcripts.preview, slot));
  await assert.rejects(stranger.action(api.transcripts.preview, slot));
  await u.action(api.transcripts.upload, { ...transcript, ...slot });
  await assert.rejects(u.action(api.transcripts.preview, slot));
});
test("additional PDF keys isolate files, reject duplicates and preserve the primary after removal", async () => {
  const t = db(),
    u = await start(t, maya, 3);
  await completeFiles(u);
  const letter = proof(
    "Volunteer site letter with hours on letterhead",
    pdf("Volunteer total hours: 120"),
  );
  await u.action(api.transcripts.upload, letter);
  for (const [original, bytes] of [
    [
      transcript,
      pdf(
        school,
        "Unofficial Transcript",
        "2025 Spring",
        "READ 84 Analytical Reading 3.00 3.00 B 9.00",
      ),
    ],
    [upload, pdf("ATI TEAS Version 7 09/09/2026 77%")],
    [letter, pdf("Volunteer total hours: 241")],
  ]) {
    const target = { ...original.target, fileKey: crypto.randomUUID() };
    await assert.rejects(
      u.action(api.transcripts.upload, { ...original, target }),
      /already/,
    );
    await u.action(api.transcripts.upload, { ...original, target, bytes });
    const rows = (await read(u)).documents;
    const extra = rows.find((r) => r.target.fileKey === target.fileKey);
    assert.ok(extra);
    const primary = rows.find(
      (r) => JSON.stringify(r.target) === JSON.stringify(original.target),
    );
    assert.ok(primary);
    const slot = { target, uploadedAt: extra.file.uploadedAt };
    const first = {
      target: primary.target,
      uploadedAt: primary.file.uploadedAt,
    };
    assert.notEqual(extra.file.name, primary.file.name);
    await assert.rejects(
      u.mutation(api.transcripts.remove, first),
      /additional/,
    );
    assert.deepEqual(
      new Uint8Array(await u.action(api.transcripts.preview, slot)),
      new Uint8Array(bytes),
    );
    await u.mutation(api.transcripts.remove, slot);
    await assert.rejects(u.action(api.transcripts.preview, slot));
    assert.deepEqual(
      new Uint8Array(await u.action(api.transcripts.preview, first)),
      new Uint8Array(original.bytes),
    );
  }
});

test("a bridge student gets the published license requirement without ADN questions or points", async () => {
  const t = db(),
    u = await start(t),
    school = data.schools[0],
    bridge = school + ":lvn-rn";
  await t.run(async (ctx) => {
    const institutionId = await ctx.db.insert("institutions", {
      name: "Example",
      code: school,
      active: true,
    });
    await ctx.db.insert("programs", {
      institutionId,
      code: "lvn-rn",
      name: "Bridge",
      active: true,
      activeRevision: 0,
      activeRules: JSON.stringify({
        criteria: [],
        requirements: [
          {
            kind: "document",
            sourceKey: "license",
            due: "application",
            title: "Vocational license",
            conditional: false,
            evidence: "License",
          },
        ],
      }),
    });
  });
  const draft = {
    ...data,
    schools: [school],
    pathways: [bridge],
    responses: [],
  };
  for (let i = 0; i < 3; i++) await save(u, i, "next", draft);
  const profile = await modern(u);
  assert.equal(profile.step, "documents");
  assert.deepEqual(profile.draft.pathways, [bridge]);
  assert.deepEqual(profile.requirements, [
    {
      program: bridge,
      title: "Vocational license",
      key: "proof:Vocational license",
      plan: "Bridge",
    },
  ]);
  const plan = profile.programRules.find((p) => p.id === bridge);
  assert.equal(plan.method, "gpa");
  assert.equal(plan.guideSlug, undefined);
});
