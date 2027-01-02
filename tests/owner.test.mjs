import { createHash, randomBytes } from "node:crypto";
import { attention, affectedReads } from "../src/staff/attention.ts";
import * as admin from "../convex/admin.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import {
  assignments,
  directoryInviteCheck,
  choices,
  pathwayNames,
  saveAccess,
} from "../src/staff/accessDirectory.ts";
import { seed, demoCommands } from "../src/staff/fixture.ts";
import {
  initialEntries,
  syntheticDirectory,
} from "../src/staff/previewDirectory.ts";
import { visibleState, lifetime } from "../convex/staffIdentity.ts";

const issuer = "https://known-platypus-9562.clerk.accounts.dev";
const invitee = {
  firstName: "Nora",
  lastName: "Vale",
  email: "nora@college.example",
  role: "program_administrator",
};
async function setup(t) {
  const vars = {
    CLERK_JWT_ISSUER_DOMAIN: issuer,
    CONVEX_CLOUD_URL: "https://abundant-crocodile-963.convex.cloud",
    CLERK_SECRET_KEY: "sk_test_stub",
    CLERK_INSTANCE_ID: "ins_synthetic",
    STAFF_EMAIL_FROM: "no-reply@continua.example",
    RESEND_API_KEY: "re_test_stub",
    STAFF_EMAIL_TEST_TO: invitee.email,
    CONTINUA_OWNER_CODE_HASH: "a".repeat(64),
  };
  const original = { ...process.env },
    fetch = globalThis.fetch;
  Object.assign(process.env, vars);
  t.after(() => {
    globalThis.fetch = fetch;
    for (const k in vars) {
      if (original[k] === undefined) delete process.env[k];
      else process.env[k] = original[k];
    }
  });
  const modules = Object.fromEntries(
    [
      "users",
      "infoSessions",
      "collegeAttendance",
      "collegeBrands",
      "sessionVerification",
      "admin",
      "http",
      "ownerGate",
      "accountDeletion",
      "providerTasks",
      "pdfMonitor",
      "accountSearch",
      "testAccounts",
      "metrics",
      "guides",
      "onboarding",
      "portals",
      "staff",
      "clerkSync",
      "_generated/server.js",
    ].map((name) => {
      const file = "../convex/" + name + (name.endsWith(".js") ? "" : ".ts");
      return [file, () => import(file)];
    }),
  );
  const db = convexTest(schema, modules);
  const as = (subject, extras = {}) =>
    db.withIdentity({
      issuer,
      subject,
      emailVerified: true,
      email: invitee.email,
      ...extras,
    });
  const owner = db;
  const programId = await owner.mutation(internal.admin.setupPilot, {});
  const directory = await owner.query(internal.admin.directory, {});
  const pathwayIds = directory.programs.map((p) => p.id);
  const fields = { ...invitee, programId, pathwayIds };
  const staff = as("user_Staff");
  const get = () => owner.query(internal.admin.directory, {});
  const send = (a = fields) => owner.action(internal.admin.invite, a);
  const accept = (client = staff) =>
    client.action(api.clerkSync.activateSignup, {});
  const mock = {
    posted: [],
    mail: [],
    revokes: 0,
    recipient: {},
    failSend: false,
    failRevoke: false,
  };
  globalThis.fetch = async (raw, init) => {
    assert.equal(init.redirect, "error");
    const url = new URL(raw);
    if (url.origin === "https://api.resend.com") {
      assert.equal(url.pathname, "/emails");
      assert.equal(init.headers.Authorization, "Bearer re_test_stub");
      mock.mail.push({
        body: JSON.parse(init.body),
        key: init.headers["Idempotency-Key"],
      });
      return mock.failMail
        ? Response.json({ message: "sensitive" }, { status: 403 })
        : Response.json({ id: "mail_Example" });
    }
    assert.equal(url.origin, "https://api.clerk.com");
    if (url.pathname === "/v1/invitations") {
      const body = JSON.parse(init.body);
      mock.posted.push(body);
      if (mock.failSend)
        return Response.json(
          { message: "sensitive provider response" },
          { status: 422 },
        );
      return Response.json({
        id: "inv_Example",
        email_address: body.email_address,
        url:
          mock.url ?? issuer + "/v1/verify?token=secret-ticket-value&extra=1",
        status: "pending",
      });
    }
    if (url.pathname === "/v1/invitations/inv_Example/revoke") {
      mock.revokes++;
      if (mock.failRevoke) throw Error("network");
      return Response.json({ status: "revoked" });
    }
    assert.equal(url.pathname, "/v1/users");
    if (url.searchParams.has("email_address") || init.method === "POST") {
      if (init.method === "POST") {
        const body = JSON.parse(init.body);
        assert.deepEqual(body.email_address, ["sample+clerk_test@example.com"]);
        mock.created = {
          id: "user_ManualClaim",
          unsafe_metadata: body.unsafe_metadata,
          created_at: Date.now(),
          updated_at: Date.now(),
          last_sign_in_at: null,
          primary_email_address_id: "primary",
          email_addresses: [
            {
              id: "primary",
              email_address: body.email_address[0],
              verification: { status: "verified" },
            },
          ],
        };
        return Response.json(mock.created);
      }
      return Response.json(mock.created ? [mock.created] : []);
    }
    return Response.json([
      {
        id: url.searchParams.get("user_id"),
        created_at: Date.now(),
        updated_at: Date.now(),
        last_sign_in_at: Date.now(),
        primary_email_address_id: "verified",
        email_addresses: [
          {
            id: "verified",
            email_address: fields.email,
            verification: { status: "verified" },
          },
        ],
        public_metadata: mock.posted[0]?.public_metadata,
        ...mock.recipient,
      },
    ]);
  };
  return { db, as, owner, programId, fields, staff, get, send, accept, mock };
}

test("owner handlers are internal, Clerk claims do not authorize configuration or applicant access", async (t) => {
  const { db, as, programId, get, mock } = await setup(t);
  for (const name of [
    "directory",
    "checkInvite",
    "invite",
    "cancel",
    "manage",
    "setupPilot",
    "reserve",
    "invalidate",
  ]) {
    assert.equal(admin[name].isInternal, true);
    assert.ok(!admin[name].isPublic);
  }
  assert.equal((await get()).programs[0].id, programId);
  for (const client of [
    db,
    as("user_Owner", { role: "owner" }),
    as("user_Unknown", { email: "owner@continua.example" }),
  ]) {
    await assert.rejects(client.query(api.staff.board, { programId }));
    await assert.rejects(
      client.query(api.staff.pool, {
        programId,
        paginationOpts: { numItems: 5, cursor: null },
      }),
    );
    await assert.rejects(
      client.query(api.staff.board, { programId, owner: true }),
    );
  }
  assert.equal(mock.posted.length, 0);
});

test("Clerk invitation links once to a verified staff identity and the exact selected program", async (t) => {
  const { db, staff, owner, programId, fields, send, accept, get, mock, as } =
    await setup(t);
  await send({ ...fields, email: " Nora@college.example " });
  const directory = await get();
  const row = directory.rows[0];
  assert.equal(row.state, "pending");
  assert.equal(row.email, fields.email);
  assert.equal(mock.posted[0].expires_in_days, 7);
  assert.equal(mock.posted[0].notify, false);
  assert.equal(mock.mail.length, 1);
  assert.deepEqual(mock.mail[0].body.to, [invitee.email]);
  assert.equal(mock.mail[0].key, "staff-invite/" + row.id);
  assert.equal(mock.mail[0].body.from, "Continua <no-reply@continua.example>");
  for (const part of [
    "Generic ADN · LVN to RN",
    "Nursing",
    "Program administrator",
    "secret-ticket-value",
    "Long Beach City College",
  ]) {
    assert.ok(mock.mail[0].body.html.includes(part));
    assert.ok(mock.mail[0].body.text.includes(part));
  }
  assert.match(mock.mail[0].body.html, /&amp;extra=1/);
  assert.equal(mock.posted[0].redirect_url, "http://localhost:3000/sign-up");
  assert.deepEqual(mock.posted[0].public_metadata, {
    continuaStaffInvite: row.id,
  });
  assert.doesNotMatch(
    JSON.stringify(directory),
    /inv_Example|secret-ticket-value|sk_test_/,
  );
  await assert.rejects(send(), /outstanding/);
  assert.equal((await staff.query(api.portals.session, {})).kind, "unlinked");
  assert.equal(
    await accept(as("user_Staff", { email: "wrong@college.example" })),
    false,
  );
  assert.equal(await accept(as("user_Staff", { emailVerified: false })), false);
  for (const recipient of [
    { banned: true },
    { locked: true },
    { deprovisioned: true },
    { unsafe_metadata: { registrationSource: "continua-student" } },
    { public_metadata: {}, unsafe_metadata: { continuaStaffInvite: row.id } },
    { public_metadata: { continuaStaffInvite: "missing" } },
  ]) {
    mock.recipient = recipient;
    assert.equal(await accept(), false);
  }
  mock.recipient = {};
  assert.equal(await accept(), true);
  assert.equal(await accept(), true);
  assert.equal(await accept(as("user_Other")), false);
  const session = await staff.query(api.portals.session, {});
  assert.equal(session.kind, "staff");
  assert.equal(session.workspaces.length, 2);
  assert.deepEqual(
    session.workspaces.map((w) => w.programId).sort(),
    [...fields.pathwayIds].sort(),
  );
  assert.equal((await get()).rows.length, 1);
  assert.equal(session.workspaces[0].role, fields.role);
  assert.equal(session.workspaces[0].programId, programId);
  assert.equal((await get()).rows[0].name, "Nora Vale");
  assert.equal(
    (await db.run((ctx) => ctx.db.query("students").collect())).length,
    0,
  );
  assert.equal(admin.directory.isInternal, true);
  await assert.rejects(staff.mutation(api.users.ensure, {}));
  await assert.rejects(owner.action(internal.admin.cancel, { id: row.id }));
  await assert.rejects(send(), /Already on staff/);
});

test("revocation takes effect before delivery provider cancellation and remains retryable", async (t) => {
  const { mock, send, owner, get, accept, staff } = await setup(t);
  await send();
  const { id } = (await get()).rows[0];
  mock.failRevoke = true;
  assert.equal(admin.cancel.isInternal, true);
  assert.equal(await owner.action(internal.admin.cancel, { id }), false);
  assert.equal((await get()).rows[0].revocationPending, true);
  assert.equal(await accept(), false);
  mock.failRevoke = false;
  assert.equal(await owner.action(internal.admin.cancel, { id }), true);
  assert.equal((await get()).rows[0].state, "revoked");
  assert.equal((await get()).rows[0].revocationPending, false);
  assert.equal(await accept(), false);
});

test("expired invitations, disabled programs, wrong environment, existing students and delivery failure fail closed", async (t) => {
  const { db, programId, fields, mock, send, get, accept } = await setup(t);
  await assert.rejects(send({ ...fields, email: "bad" }));
  process.env.CLERK_SECRET_KEY = "sk_live_stub";
  await assert.rejects(send(), /unavailable/);
  process.env.CLERK_SECRET_KEY = "sk_test_stub";
  mock.failSend = true;
  process.env.STAFF_EMAIL_TEST_TO = "other@college.example";
  await assert.rejects(
    send({ ...fields, email: "other@college.example" }),
    /could not be confirmed/,
  );
  assert.equal((await get()).rows[0].state, "failed");
  mock.failSend = false;
  process.env.STAFF_EMAIL_TEST_TO = invitee.email;
  mock.posted = [];
  await send();
  const row = (await get()).rows.find((r) => r.state === "pending");
  await db.run((ctx) => ctx.db.patch(programId, { active: false }));
  await assert.rejects(accept(), /active program/);
  await db.run(async (ctx) => {
    await ctx.db.patch(programId, { active: true });
    await ctx.db.patch(row.id, { expiresAt: Date.now() - 100 });
  });
  assert.equal(await accept(), false);
  assert.equal(visibleState(row, Date.now() + lifetime + 1), "expired");
  const student = "student@college.example";
  await db.mutation(internal.clerkSync.provisionMissing, {
    records: [
      {
        clerkUserId: "user_Student",
        email: student,
        updated: Date.now(),
        created: Date.now(),
        signedIn: Date.now(),
      },
    ],
  });
  process.env.STAFF_EMAIL_TEST_TO = student;
  await assert.rejects(
    send({ ...fields, email: student }),
    /separate staff email/,
  );
});

test("role updates and revocation are revision checked and scoped by program", async (t) => {
  const { owner, staff, programId, db, send, get, accept, request, code } =
    await gate(t);
  await send();
  await accept();
  const college = (await db.run((ctx) => ctx.db.get(programId))).institutionId;
  const second = await db.mutation(internal.portals.addProgram, {
    institutionId: college,
    name: "Dental Hygiene",
    code: "dental-hygiene",
  });
  const { id, revision } = (await get()).rows[0];
  const manage = (operation, version, program = programId, client = owner) =>
    client.mutation(internal.admin.manage, {
      id,
      revision: version,
      operation,
      programId: program,
      role: "program_director",
    });
  assert.equal(admin.manage.isInternal, true);
  await assert.rejects(manage("add", revision, second), /Publish requirements/);
  const sample = {
    programId: second,
    revision: 0,
    requirements: [
      {
        title: "Required course",
        evidence: "Transcript",
        kind: "document",
        due: "application",
        conditional: false,
      },
    ],
    criteria: [
      {
        title: "Hours",
        mode: "add",
        proof: "Signed letter",
        bands: [{ label: "Service", points: 1 }],
        maximum: 1,
      },
    ],
  };
  await owner.mutation(internal.staff.ownerSaveRules, sample);
  await owner.mutation(internal.staff.ownerConfirmRules, {
    programId: second,
    revision: 1,
  });
  const { session } = await (await request({ op: "open", code })).json();
  const refresh = async () => {
    const r = await request({ op: "directory", session });
    assert.equal(r.status, 200);
    return r.json();
  };
  const write = async (args) => {
    const response = await request({ op: "manage", session, args });
    assert.equal(response.status, 200);
  };
  const before = await refresh();
  const add = {
    operation: "add",
    id,
    revision,
    programId: second,
    role: "program_director",
  };
  assert.deepEqual(
    choices(before.programs, before.rows).map((p) => p.id),
    [second],
  );
  await saveAccess(add, before, refresh, write);
  const saved = await refresh();
  const current = saved.rows.find((r) => r.id === id);
  assert.equal(current.role, invitee.role);
  assert.deepEqual(pathwayNames(saved.programs, current).sort(), [
    "Generic ADN",
    "LVN to RN",
  ]);
  assert.equal(assignments(saved.rows, current).length, 2);
  assert.deepEqual(choices(saved.programs, saved.rows), []);
  const added = saved.rows.find((r) => r.programId === second);
  assert.equal(added.state, "active");
  assert.equal(added.role, add.role);
  assert.equal(added.email, current.email);
  await assert.rejects(saveAccess(add, before, refresh, write), /changed/);
  await assert.rejects(manage("add", revision, second));
  const change = { ...add, operation: "role", programId };
  await saveAccess(change, saved, refresh, write);
  await assert.rejects(saveAccess(change, saved, refresh, write), /changed/);
  await assert.rejects(manage("pause", revision), /changed/);
  await saveAccess(
    { ...change, operation: "pause", revision: revision + 1 },
    await refresh(),
    refresh,
    write,
  );
  const paused = await refresh();
  assert.equal(paused.rows.find((r) => r.id === id).state, "paused");
  assert.deepEqual(
    paused.rows.find((r) => r.id === added.id),
    added,
  );
  assert.deepEqual(choices(paused.programs, paused.rows), []);
  await assert.rejects(staff.query(api.staff.board, { programId }));
  assert.ok(await staff.query(api.staff.board, { programId: second }));
  assert.equal(
    (await staff.query(api.portals.session, {})).workspaces.length,
    1,
  );
  await saveAccess(
    { ...change, operation: "resume", revision: revision + 2 },
    paused,
    refresh,
    write,
  );
  assert.equal(
    (await staff.query(api.portals.workspace, { programId })).role,
    "program_director",
  );
  const events = (await owner.query(internal.staff.ownerBoard, { programId }))
    .events;
  assert.ok(
    events.some((e) => e.actor === "owner" && e.action.includes("Revoked")),
  );
  assert.doesNotMatch(JSON.stringify(events), /@college|inv_Example/);
});

test("owner confirms the ADN configuration, newer drafts leave the active version intact", async (t) => {
  const { owner, staff, programId, send, accept } = await setup(t);
  await send();
  await accept();
  const read = () => staff.query(api.staff.board, { programId });
  const { rules } = await owner.query(internal.staff.ownerBoard, { programId });
  assert.equal(rules.criteria.length, 11);
  assert.equal(rules.requirements.length, 15);
  const args = { programId, revision: rules.revision };
  await assert.rejects(staff.mutation(api.staff.confirmRules, args));
  await owner.mutation(internal.staff.ownerConfirmRules, args);
  await owner.mutation(internal.staff.ownerSaveRules, {
    ...args,
    requirements: rules.requirements,
    criteria: rules.criteria.slice(0, 2),
  });
  await assert.rejects(
    owner.mutation(internal.staff.ownerConfirmRules, args),
    /changed/,
  );
  const settings = { ...seed(0).cohorts[0].settings };
  await owner.mutation(internal.staff.saveCohort, {
    settings,
    revision: 0,
    ruleRevision: rules.revision,
    programId,
  });
  const edited = await read();
  assert.equal(edited.rules.criteria.length, 11);
  assert.equal(edited.rules.library.length, 0);
  assert.equal(
    (await owner.query(internal.staff.ownerBoard, { programId })).rules.criteria
      .length,
    2,
  );
  assert.equal(edited.cohorts[0].snapshot.criteria.length, 11);
  assert.equal(edited.activeRevision, rules.revision);
});

test("offline owner preview simulates acceptance, access changes and old snapshot protection", async () => {
  let boards = [seed(0), seed(1)],
    rows = initialEntries(boards),
    opened;
  const ui = () =>
    syntheticDirectory(
      boards,
      rows,
      (next) => {
        rows = next;
      },
      (entry) => (opened = entry),
    );
  await ui().invite({ ...invitee, programId: "adn" });
  const row = rows[0];
  ui().preview.accept(row);
  assert.equal(opened.state, "active");
  assert.throws(() => ui().preview.accept(row));
  await ui().manage({ ...opened, operation: "pause" });
  assert.equal(rows[0].state, "paused");
  const cmd = () => demoCommands(boards[0], (next) => (boards[0] = next));
  await cmd().confirmRules(0);
  const { rules } = boards[0];
  await cmd().saveRules({
    revision: 0,
    requirements: rules.requirements,
    criteria: rules.criteria.slice(0, 2),
  });
  await cmd().saveCohort({
    revision: 0,
    ruleRevision: 0,
    settings: { ...boards[0].cohorts[0].settings, name: "Pilot" },
  });
  assert.equal(boards[0].cohorts[0].snapshot.criteria.length, 11);
});

test("development sends only to the configured mailbox, with no provider requests on incomplete setup", async (t) => {
  const { send, mock, fields, get } = await setup(t);
  await assert.rejects(
    send({ ...fields, email: "elsewhere@college.example" }),
    /test recipient/,
  );
  for (const key of [
    "STAFF_EMAIL_TEST_TO",
    "RESEND_API_KEY",
    "STAFF_EMAIL_FROM",
  ]) {
    const prior = process.env[key];
    delete process.env[key];
    assert.equal((await get()).canSend, false);
    await assert.rejects(send(), /unavailable/);
    process.env[key] = prior;
  }
  assert.equal(mock.posted.length + mock.mail.length, 0);
});
test("an unconfirmed Resend send disables and cancels the ticket", async (t) => {
  const { send, mock, get, accept } = await setup(t);
  mock.failMail = true;
  await assert.rejects(send(), /could not be confirmed/);
  assert.equal(mock.revokes, 1);
  assert.equal((await get()).rows[0].state, "failed");
  assert.equal(await accept(), false);
});
test("an unexpected Clerk URL never reaches email", async (t) => {
  const { send, mock, get } = await setup(t);
  mock.url = "https://untrusted.example/verify";
  await assert.rejects(send(), /could not be confirmed/);
  assert.equal(mock.revokes, 1);
  assert.equal(mock.mail.length, 0);
  assert.equal((await get()).rows[0].state, "failed");
});
test("only reviewed pathways in the same college can be granted and inactive pathways prevent partial acceptance", async (t) => {
  const { db, owner, programId, fields, send, staff, accept, mock, get } =
    await setup(t);
  const school = await db.mutation(internal.portals.addInstitution, {
    code: "other",
    name: "Example College",
  });
  const other = await db.mutation(internal.portals.addProgram, {
    institutionId: school,
    code: "adn",
    name: "Generic ADN",
  });
  assert.equal(await owner.mutation(internal.admin.setupPilot, {}), programId);
  assert.equal((await get()).programs.length, 3);
  await assert.rejects(
    send({ ...fields, pathwayIds: [programId] }),
    /Pathways changed/,
  );
  await assert.rejects(
    send({ ...fields, pathwayIds: [programId, other] }),
    /Pathways changed/,
  );
  assert.equal(mock.posted.length, 0);
  await send();
  const sibling = fields.pathwayIds.find((id) => id !== programId);
  await db.run((ctx) => ctx.db.patch(sibling, { active: false }));
  await assert.rejects(accept(), /active program/);
  assert.equal((await staff.query(api.portals.session, {})).kind, "unlinked");
  await db.run((ctx) => ctx.db.patch(sibling, { active: true }));
  assert.equal(await accept(), true);
  await assert.rejects(staff.query(api.staff.board, { programId: other }));
  assert.equal(
    (await staff.query(api.staff.board, { programId: sibling })).name,
    "LVN to RN",
  );
  const row = (await get()).rows[0];
  const manage = (operation, revision) =>
    owner.mutation(internal.admin.manage, {
      operation,
      role: "counselor",
      id: row.id,
      programId,
      revision,
    });
  await manage("role", 1);
  assert.ok(
    (await staff.query(api.portals.session, {})).workspaces.every(
      (w) => w.role === "counselor",
    ),
  );
  await manage("pause", 2);
  for (const id of fields.pathwayIds)
    await assert.rejects(staff.query(api.staff.board, { programId: id }));
  await manage("resume", 3);
  assert.equal(
    (await staff.query(api.portals.session, {})).workspaces.length,
    2,
  );
});
test("the preview renders an escaped invitation with no usable link", async () => {
  const { staffEmail } = await import("../convex/staffEmail.ts");
  const preview = staffEmail({
    firstName: "<img src=x>",
    role: "program_administrator",
    school: "A & B College",
    department: "Nursing",
    pathways: ["Generic ADN", "LVN to RN"],
  });
  assert.match(preview.html, /&lt;img src=x&gt;/);
  assert.match(preview.html, /A &amp; B/);
  assert.doesNotMatch(preview.html, /<img|href=|http:/);
  assert.match(preview.text, /7 days/);
});

test("a previously registered development owner keeps their existing student record and never becomes staff", async (t) => {
  const { db, owner, as, send, fields, mock } = await setup(t);
  const email = "owner@continua.example";
  const id = await db.run((ctx) =>
    ctx.db.insert("users", {
      tokenIdentifier: issuer + "|user_Owner",
      clerkUserId: "user_Owner",
      email,
      role: "student",
      status: "active",
      createdAt: 1,
      updatedAt: 1,
    }),
  );
  const student = as("user_Owner", { email });
  assert.deepEqual(await student.query(api.portals.session, {}), {
    kind: "student",
  });
  assert.deepEqual(await student.query(api.users.me, {}), { createdAt: 1 });
  await assert.rejects(
    student.query(api.staff.board, { programId: fields.programId }),
  );
  process.env.STAFF_EMAIL_TEST_TO = email;
  await assert.rejects(send({ ...fields, email }), /separate staff email/);
  assert.equal(mock.posted.length, 0);
  assert.equal((await db.run((ctx) => ctx.db.get(id))).role, "student");
  await db.run((ctx) => ctx.db.patch(id, { status: "suspended" }));
  assert.deepEqual(await student.query(api.portals.session, {}), {
    kind: "blocked",
  });
});
test("development setup checks the code verifier and never reads a Clerk owner profile", async (t) => {
  const { db } = await setup(t);
  const check = () => db.action(internal.admin.developmentStatus, {});
  globalThis.fetch = async () => assert.fail("unexpected provider call");
  assert.deepEqual(await check(), {
    ownerVerified: true,
    mailConfigured: true,
  });
  delete process.env.CONTINUA_OWNER_CODE_HASH;
  await assert.rejects(check(), /admin code/);
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  await assert.rejects(check(), /Only available/);
});

test("a failed Resend delivery can be revoked again if Clerk was temporarily unavailable", async (t) => {
  const { send, accept, mock, owner, get } = await setup(t);
  mock.failMail = mock.failRevoke = true;
  await assert.rejects(send(), /Resend delivery/);
  const [row] = (await get()).rows;
  assert.equal(row.revocationPending, true);
  assert.equal(row.state, "failed");
  assert.equal(await accept(), false);
  mock.failRevoke = false;
  assert.equal(await owner.action(internal.admin.cancel, { id: row.id }), true);
  assert.equal((await get()).rows[0].revocationPending, false);
  assert.equal(mock.revokes, 2);
  assert.equal(mock.mail.length, 1);
});

test("cancelling during provider creation blocks access and allows provider cancellation to be retried", async (t) => {
  const { owner, db, fields, get } = await setup(t);
  const { id } = await owner.mutation(internal.admin.reserve, fields);
  await owner.action(internal.admin.cancel, { id });
  assert.equal(
    await db.mutation(internal.admin.delivered, {
      id,
      providerId: "inv_Example",
      sent: true,
    }),
    false,
  );
  const [r] = (await get()).rows;
  assert.equal(r.state, "revoked");
  assert.equal(r.revocationPending, true);
  assert.equal(await owner.action(internal.admin.cancel, { id }), true);
  assert.equal((await get()).rows[0].revocationPending, false);
});

test("the published director revision drives the live guide, intake, points and future cohorts together", async (t) => {
  const { db, owner, programId, send, fields, accept, staff, get } =
    await setup(t);
  const { publish } = await import("../scripts/import-guide.mjs");
  const { compareSaved } = await import("../src/onboarding/estimate.ts");
  const { reviewEstimate } =
    await import("../src/onboarding/reviewEstimate.ts");
  const { generic, lbccId, selectedPlans } =
    await import("../convex/intake.ts");
  const { releasedPlans } = await import("../convex/onboarding.ts");
  const { missingEvidence } = await import("../convex/evidence.ts");
  await publish(db);
  const guide = () => db.query(api.guides.get, { slug: "lbcc/adn" });
  const path = async () => (await guide()).program.paths[0];
  const score = async () => {
    const { program, guidance } = await guide();
    const saved = compareSaved(
      program.paths[0],
      [
        {
          reading: {
            clues: [],
            record: {
              kind: "teas",
              courses: [],
              exams: [{ page: 1, date: "2026-09-04", score: 95 }],
            },
          },
          confirmedAt: 10,
        },
      ],
      [],
      {
        guidance,
        school: program.school,
        pathName: program.paths[0].name,
        index: {},
      },
    );
    return reviewEstimate(saved, []);
  };
  const plans = () => db.run((ctx) => releasedPlans(ctx, [lbccId]));
  const selection = { schools: [lbccId], pathways: [generic] };
  const bridge = () => db.query(api.guides.bridge, {});
  const baseline = await bridge();
  assert.equal(baseline.criteria.length, 0);
  assert.equal(
    baseline.requirements.find((r) => r.sourceKey === "anatomy").years,
    7,
  );
  assert.equal(
    baseline.requirements.some((r) => r.kind === "exam"),
    false,
  );
  assert.equal((await get()).rows.length, 0);
  assert.equal((await score()).documented, 30);
  const old = await path();
  await send({ ...fields, role: "program_director" });
  assert.equal(await accept(), true);
  const board = () => staff.query(api.staff.board, { programId });
  const { rules } = await board();
  assert.equal(rules.criteria.length, 11);
  assert.equal(rules.revision, 0);
  const settings = { ...seed(0).cohorts[0].settings };
  await owner.mutation(internal.staff.saveCohort, {
    programId,
    settings,
    revision: 0,
    ruleRevision: 0,
  });
  const teas = rules.criteria.find((c) => c.sourceKey === "points-teas");
  teas.bands[0].points = 24;
  teas.maximum = 26;
  teas.title = "TEAS assessment";
  rules.requirements.find((r) => r.sourceKey === "science-biology").years = 4;
  rules.requirements.push({
    title: "Clinical experience record",
    due: "application",
    kind: "document",
    evidence: "Provide a service statement.",
    conditional: false,
  });
  const draft = {
    programId,
    revision: 0,
    criteria: rules.criteria,
    requirements: rules.requirements,
  };
  await staff.mutation(api.staff.saveRules, draft);
  assert.deepEqual(await path(), old);
  assert.equal((await score()).documented, 30);
  assert.equal(
    selectedPlans(selection, await plans())[0].required.includes(
      "Clinical experience record",
    ),
    false,
  );
  await assert.rejects(
    owner.mutation(internal.staff.ownerSaveRules, draft),
    /changed/,
  );
  await staff.mutation(api.staff.confirmRules, { programId, revision: 1 });
  const current = await path();
  assert.notEqual(current.digest, old.digest);
  assert.equal(
    current.entries.find((e) => e.key === "science-biology").value.years,
    4,
  );
  assert.equal(
    current.entries.find((e) => e.key === "points-teas").title,
    "TEAS assessment",
  );
  assert.equal(
    current.entries.find((e) => e.key === "selection").value.maxPoints,
    96,
  );
  assert.equal((await score()).documented, 24);
  assert.equal((await score()).maximum, 96);
  const promoted = await plans();
  assert.ok(
    selectedPlans(selection, promoted)[0].required.includes(
      "Clinical experience record",
    ),
  );
  assert.ok(
    missingEvidence(selection, [], [], undefined, promoted).some((e) =>
      e.message.includes("Clinical experience record"),
    ),
  );
  assert.deepEqual(await bridge(), baseline);
  await db.mutation(internal.admin.initializePrograms, {});
  assert.deepEqual(await path(), current);
  assert.equal(
    (await board()).cohorts[0].snapshot.criteria.find(
      (c) => c.sourceKey === "points-teas",
    ).maximum,
    30,
  );
  await owner.mutation(internal.staff.saveCohort, {
    programId,
    settings: { ...settings, name: "Next class" },
    revision: 0,
    ruleRevision: 1,
  });
  assert.equal(
    (await board()).cohorts
      .find((c) => c.ruleRevision === 1)
      .snapshot.criteria.find((c) => c.sourceKey === "points-teas").maximum,
    26,
  );
  const [active] = (await get()).rows;
  await owner.mutation(internal.admin.manage, {
    id: active.id,
    revision: active.revision,
    operation: "role",
    role: "program_administrator",
    programId: active.programId,
  });
  await assert.rejects(
    staff.mutation(api.staff.saveRules, { ...draft, revision: 1 }),
    /director/,
  );
  await assert.rejects(
    staff.mutation(api.staff.confirmRules, { programId, revision: 1 }),
    /director/,
  );
  assert.equal(
    (await board()).rules.criteria.find((c) => c.sourceKey === "points-teas")
      .maximum,
    26,
  );
});

test("production setup verifies the live owner and guide, is idempotent, and never creates a test staff account", async (t) => {
  const { db } = await setup(t);
  const prepare = () => db.action(internal.admin.prepareProduction, {});
  await assert.rejects(prepare(), /production/);
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  process.env.CLERK_JWT_ISSUER_DOMAIN = "https://clerk.continua.sh";
  process.env.CLERK_SECRET_KEY = "sk_live_synthetic";
  await assert.rejects(prepare(), /production/);
  delete process.env.STAFF_EMAIL_TEST_TO;
  globalThis.fetch = async () => assert.fail("no owner lookup");
  await assert.rejects(prepare(), /sender/);
  process.env.STAFF_EMAIL_FROM = "staff@mail.continua.sh";
  await assert.rejects(prepare(), /public.*guide|published LBCC/);
  const { publish } = await import("../scripts/import-guide.mjs");
  await publish(db);
  assert.deepEqual(await prepare(), { ready: true });
  assert.deepEqual(await prepare(), { ready: true });
  const counts = await db.run(async (ctx) =>
    Promise.all(
      [
        "users",
        "programs",
        "programRuleVersions",
        "staffInvitations",
        "programMemberships",
      ].map(async (table) => (await ctx.db.query(table).collect()).length),
    ),
  );
  assert.deepEqual(counts, [0, 2, 2, 0, 0]);
});

async function gate(t) {
  const setupData = await setup(t);
  const { db } = setupData;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code = Array.from(randomBytes(16), (b) => alphabet[b % 32]).join("");
  const configure = (value) =>
    (process.env.CONTINUA_OWNER_CODE_HASH = createHash("sha256")
      .update("continua-owner-v1:" + process.env.CONVEX_CLOUD_URL + ":" + value)
      .digest("hex"));
  configure(code);
  const request = (body, origin = "http://localhost:3000", method = "POST") =>
    db.fetch("/admin", {
      method,
      headers: { Origin: origin, "Content-Type": "application/json" },
      ...(method === "POST" ? { body: JSON.stringify(body) } : {}),
    });
  return { ...setupData, code, configure, request };
}

test("college brand kit protects public files, scopes changes and live sessions by college, and releases replaced assets", async (t) => {
  const {
    db,
    request,
    code,
    fields: { programId },
  } = await gate(t);
  const { institutionId } = await db.run((ctx) => ctx.db.get(programId));
  const other = await db.mutation(internal.portals.addInstitution, {
    code: "another-college",
    name: "Another College",
  });
  const second = await db.mutation(internal.portals.addProgram, {
    institutionId: other,
    code: "nursing",
    name: "Nursing",
  });
  const create = async (programId, token) => {
    const sessionId = await db.mutation(internal.infoSessions.save, {
      programId,
      revision: 0,
      details: {
        date: "2027-04-21",
        start: "15:30",
        end: "17:30",
        mode: "In person",
        place: "Room 1",
        link: "",
      },
    });
    await db.mutation(internal.infoSessions.change, {
      programId,
      sessionId,
      revision: 1,
      command: "activate",
      token,
    });
    return () => db.query(api.collegeBrands.forSession, { token });
  };
  const a = await create(programId, "a".repeat(32)),
    b = await create(second, "b".repeat(32));
  assert.equal(await a(), null);
  assert.equal(
    await db.query(api.collegeBrands.forSession, { token: "invalid" }),
    null,
  );
  const { session } = await (await request({ op: "open", code })).json();
  const read = async () =>
    (
      await request({ session, op: "brandKit", args: { institutionId } })
    ).json();
  const save = (args) =>
    db.fetch("/admin?brand=1", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3026",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ session, op: "saveBrandKit", args }),
    });
  const base = {
    institutionId,
    revision: 0,
    focusX: 70,
    focusY: 30,
    headline: "Future nurses",
    color: "#bb2211",
  };
  for (const op of ["brandKit", "saveBrandKit"])
    assert.equal((await request({ op, args: base })).status, 401);
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const original = await loadImage("public/clinical-path.webp");
  const art = createCanvas(original.width, original.height);
  art.getContext("2d").drawImage(original, 0, 0);
  const photo = art.toDataURL("image/jpeg", 0.9),
    logo = createCanvas(120, 120).toDataURL("image/png");
  assert.ok(photo.length > 300000 && photo.length <= 1100000);
  // Only the authenticated image upload route gets the larger body limit.
  assert.equal(
    (await request({ session, op: "saveBrandKit", args: { ...base, photo } }))
      .status,
    413,
  );
  assert.equal(
    (
      await db.fetch("/admin?brand=1", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3026",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session,
          op: "brandKit",
          args: { ...base, photo },
        }),
      })
    ).status,
    413,
  );
  const inventory = () =>
    db.run(
      async (ctx) => (await ctx.db.system.query("_storage").collect()).length,
    );
  const count = await inventory();
  for (const change of [
    { color: "url(x)" },
    { focusY: 101 },
    { photo: "data:image/svg+xml;base64,AAAA" },
    { photo: "data:image/jpeg;base64,AAAA" },
    { photo: "https://example.com/logo" },
    { logo: photo },
    { photo, logo: "file-id" },
    { headline: "A".repeat(73) },
  ])
    assert.ok(!(await save({ ...base, ...change })).ok);
  assert.equal(await inventory(), count);
  assert.equal((await read()).revision, 0);
  const response = await save({ ...base, photo, logo });
  assert.equal(response.status, 200, await response.text());
  const saved = await read();
  assert.equal(saved.revision, 1);
  assert.match(saved.photo, /https:/);
  assert.match(saved.logo, /https:/);
  const { revision, updatedAt, photos, ...appearance } = saved;
  assert.equal(photos[0].url, saved.photo);
  assert.deepEqual(await a(), appearance);
  assert.equal(await b(), null);
  assert.equal((await save({ ...base, photo })).status, 409);
  assert.equal(await inventory(), count + 2);
  assert.ok((await save({ ...base, revision: 1, headline: "Revised" })).ok);
  assert.equal((await a()).photo, saved.photo);
  assert.equal((await a()).headline, "Revised");
  assert.ok((await save({ ...base, revision: 2, photo: null, logo: null })).ok);
  assert.equal(await inventory(), count + 1);
  assert.equal((await read()).photos.length, 1);
  assert.ok((await save({ ...base, revision: 3, removeChoice: 0 })).ok);
  assert.equal(await inventory(), count);
  assert.equal((await a()).photo, null);
  assert.equal(await b(), null);
});
test("brand photos switch by college and revision, retain individual crops and keep alternatives private", async (t) => {
  const {
    db,
    fields: { programId },
  } = await gate(t);
  const { institutionId } = await db.run((ctx) => ctx.db.get(programId));
  const other = await db.mutation(internal.portals.addInstitution, {
    code: "other-school",
    name: "Other School",
  });
  const token = "c".repeat(32);
  const sessionId = await db.mutation(internal.infoSessions.save, {
    programId,
    revision: 0,
    details: {
      date: "2027-04-22",
      start: "15:30",
      end: "17:00",
      mode: "In person",
      place: "Main",
      link: "",
    },
  });
  await db.mutation(internal.infoSessions.change, {
    programId,
    sessionId,
    revision: 1,
    command: "activate",
    token,
  });
  const show = () => db.query(api.collegeBrands.forSession, { token });
  const { createCanvas } = await import("@napi-rs/canvas");
  const first = createCanvas(300, 200).toDataURL("image/jpeg");
  const second = createCanvas(301, 200).toDataURL("image/jpeg");
  const read = () => db.query(internal.collegeBrands.read, { institutionId });
  const save = (revision, fields) =>
    db.action(internal.collegeBrands.save, {
      institutionId,
      revision,
      color: "#da291c",
      headline: "",
      focusX: 20,
      focusY: 50,
      ...fields,
    });
  const count = () =>
    db.run(
      async (ctx) => (await ctx.db.system.query("_storage").collect()).length,
    );
  const before = await count();
  const one = await save(0, { photo: first });
  // Simulate a previously published kit from before photo choices existed.
  await db.run(async (ctx) =>
    ctx.db.patch((await ctx.db.query("collegeBrands").unique())._id, {
      photos: undefined,
    }),
  );
  assert.equal((await read()).photos[0].url, one.photo);
  const both = await save(1, {
    choice: 0,
    photo: second,
    photoName: "Campus portrait",
    uploadName: "Clinical training",
  });
  assert.equal(both.photo, one.photo);
  assert.deepEqual(
    both.photos.map((p) => p.name),
    ["Campus portrait", "Clinical training"],
  );
  assert.equal((await show()).photo, one.photo);
  assert.equal("photos" in (await show()), false);
  assert.equal(await count(), before + 2);
  for (const patch of [
    { choice: -1 },
    { choice: 2 },
    { choice: 0.5 },
    { choice: 0, removeChoice: 0 },
    { choice: 1, photo: null },
    { choice: 0, photoName: "   " },
  ]) {
    await assert.rejects(save(2, patch));
  }
  await assert.rejects(save(0, { choice: 0, institutionId: other }));
  assert.equal(await save(1, { choice: 1 }), null);
  const next = await save(2, { choice: 1, focusX: 68, focusY: 44 });
  assert.equal((await show()).photo, both.photos[1].url);
  assert.equal(next.photos[0].focusX, 20);
  assert.equal(next.photos[1].focusX, 68);
  const again = await save(3, { choice: 0 });
  assert.equal(again.photo, one.photo);
  assert.equal(again.photos[1].focusY, 44);
  assert.equal(await count(), before + 2);
  const clean = await save(4, { removeChoice: 1 });
  assert.equal(clean.photos.length, 1);
  assert.equal(clean.photo, one.photo);
  assert.equal(await count(), before + 1);
  assert.equal((await read()).revision, 5);
});
test("admin can save a photo without publishing and delete the live or last photo safely", async (t) => {
  const {
    db,
    fields: { programId },
    code,
    request,
  } = await gate(t);
  const { institutionId } = await db.run((ctx) => ctx.db.get(programId));
  const { session } = await (await request({ op: "open", code })).json();
  const read = () => db.query(internal.collegeBrands.read, { institutionId });
  const save = async (revision, patch) =>
    db.fetch("/admin?brand=1", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3026",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session,
        op: "saveBrandKit",
        args: {
          institutionId,
          revision,
          color: "#da291c",
          headline: "",
          focusX: 20,
          focusY: 50,
          ...patch,
        },
      }),
    });
  const { createCanvas } = await import("@napi-rs/canvas");
  const photo = createCanvas(310, 200).toDataURL("image/jpeg");
  const positions = {
    flyer: { x: 77, y: 30, zoom: 114 },
    qr: { x: 3, y: 80, zoom: 109 },
    form: { x: 65, y: 51, zoom: 145 },
  };
  const inventory = () =>
    db.run(
      async (ctx) => (await ctx.db.system.query("_storage").collect()).length,
    );
  const before = await inventory();
  const add = { libraryOnly: true, photo, positions, uploadName: "Campus" };
  assert.equal((await save(0, add)).status, 200);
  const first = await read();
  assert.equal(first.photo, null);
  assert.deepEqual(first.photos[0].positions, positions);
  assert.equal(first.photos[0].name, "Campus");
  assert.equal(
    (await save(1, { choice: 0, positions, headline: "Nursing" })).status,
    200,
  );
  const live = await read();
  assert.equal(live.photo, first.photos[0].url);
  assert.equal(
    (
      await save(2, {
        ...add,
        uploadName: "Clinical",
        color: "#000000",
        headline: "Draft",
        positions: { ...positions, qr: { x: 6, y: 10, zoom: 135 } },
      })
    ).status,
    200,
  );
  const two = await read();
  for (const key of [
    "photo",
    "color",
    "headline",
    "focusX",
    "focusY",
    "positions",
  ])
    assert.deepEqual(two[key], live[key]);
  assert.equal(two.photos.length, 2);
  assert.equal((await save(2, { photo: null, removeChoice: 0 })).status, 409);
  assert.ok(!(await save(3, { ...add, removeChoice: 0 })).ok);
  assert.ok(!(await save(3, { removeChoice: 0 })).ok);
  assert.equal(await inventory(), before + 2);
  assert.equal((await save(3, { removeChoice: 0, photo: null })).status, 200);
  const removed = await read();
  assert.equal(removed.photo, null);
  assert.equal(removed.photos[0].name, "Clinical");
  assert.equal(await inventory(), before + 1);
  assert.equal((await save(4, { removeChoice: 0 })).status, 200);
  assert.equal((await read()).photos.length, 0);
  assert.equal(await inventory(), before);
});

test("brand kit saves three framings per photo atomically and publishes only the active set", async (t) => {
  const {
    db,
    fields: { programId },
  } = await gate(t);
  const { institutionId } = await db.run((ctx) => ctx.db.get(programId));
  const token = "d".repeat(32);
  const sessionId = await db.mutation(internal.infoSessions.save, {
    programId,
    revision: 0,
    details: {
      date: "2027-04-22",
      start: "15:30",
      end: "17:00",
      mode: "In person",
      place: "Main",
      link: "",
    },
  });
  await db.mutation(internal.infoSessions.change, {
    programId,
    sessionId,
    revision: 1,
    command: "activate",
    token,
  });
  const read = () => db.query(internal.collegeBrands.read, { institutionId });
  const show = () => db.query(api.collegeBrands.forSession, { token });
  const save = (revision, patch) =>
    db.action(internal.collegeBrands.save, {
      institutionId,
      revision,
      color: "#da291c",
      headline: "",
      focusX: 20,
      focusY: 50,
      ...patch,
    });
  const { createCanvas } = await import("@napi-rs/canvas");
  const jpeg = (width) => createCanvas(width, 200).toDataURL("image/jpeg");
  const campus = {
    flyer: { x: 23, y: 25, zoom: 116 },
    qr: { x: 82, y: 37, zoom: 150 },
    form: { x: 0, y: 100, zoom: 200 },
  };
  const clinical = {
    flyer: { x: 59, y: 35, zoom: 100 },
    qr: { x: 44, y: 99, zoom: 136 },
    form: { x: 89, y: 75, zoom: 104 },
  };
  const one = await save(0, { photo: jpeg(300), positions: campus });
  assert.deepEqual((await show()).positions, campus);
  assert.equal(one.focusX, 23);
  const revised = { ...campus, qr: { ...campus.qr, x: 7 } };
  const both = await save(1, {
    photo: jpeg(301),
    positions: clinical,
    positionEdits: [{ choice: 0, positions: revised }],
  });
  assert.deepEqual(
    (await read()).photos.map((p) => p.positions),
    [revised, clinical],
  );
  assert.deepEqual((await show()).positions, clinical);
  assert.equal((await show()).photo, both.photo);
  assert.equal("photos" in (await show()), false);
  assert.equal(await save(1, { choice: 0, positions: campus }), null);
  const edit = { choice: 0, positions: campus };
  for (const patch of [
    { positions: { ...clinical, form: { ...clinical.form, x: -1 } } },
    { positions: { ...clinical, qr: { ...clinical.qr, y: 1.5 } } },
    { positions: { ...clinical, flyer: { ...clinical.flyer, zoom: 99 } } },
    { positions: { ...clinical, qr: { ...clinical.qr, zoom: 201 } } },
    { positions: { flyer: campus.flyer } },
    { positionEdits: [edit, edit] },
    { positionEdits: [{ ...edit, choice: 2 }] },
    { positionEdits: [{ ...edit, choice: 1 }] },
    { positionEdits: [edit], removeChoice: 0 },
    { positions: clinical, photo: null },
  ])
    await assert.rejects(save(2, patch));
  assert.deepEqual(await read(), both);
  await save(2, { choice: 0, positions: revised });
  assert.deepEqual((await show()).positions, revised);
  // Older clients can change the legacy focus without erasing the new settings.
  await save(3, { focusX: 12, focusY: 34 });
  assert.deepEqual((await show()).positions, {
    ...revised,
    flyer: { ...revised.flyer, x: 12, y: 34 },
  });
  await save(4, { photo: null });
  assert.equal((await show()).positions, undefined);
  await save(5, { choice: 1, positions: clinical, removeChoice: 0 });
  assert.deepEqual(
    (await read()).photos.map((p) => p.positions),
    [clinical],
  );
  assert.deepEqual((await show()).positions, clinical);
});

test("the existing owner endpoints support work email checks during a rolling release", async (t) => {
  const { request, code, fields, send, accept, mock } = await gate(t);
  const { session } = await (await request({ op: "open", code })).json();
  const unknown = await request({ op: "unsupportedOperation", session });
  assert.equal(unknown.status, 400);
  assert.equal(await unknown.json(), null);
  const check = async () => {
    const { rows } = await (await request({ op: "directory", session })).json();
    const accounts = await (
      await request({
        op: "searchAccounts",
        session,
        args: { text: fields.email, cursor: null },
      })
    ).json();
    return directoryInviteCheck(
      fields.email,
      rows.map(({ accountId, ...row }) => row),
      accounts,
      Date.now(),
    );
  };
  assert.deepEqual(await check(), { kind: "available" });
  await send();
  assert.equal((await check()).kind, "pending");
  await accept();
  const match = await check();
  assert.equal(match.kind, "staff");
  assert.equal(match.name, "Nora Vale");
  assert.equal(mock.mail.length, 1);
  assert.equal(
    directoryInviteCheck(
      fields.email,
      [],
      { rows: [], next: "more" },
      Date.now(),
    ).kind,
    "ambiguous",
  );
  assert.equal(
    directoryInviteCheck(
      fields.email,
      [],
      {
        rows: [{ status: "active", role: "student", email: fields.email }],
        next: null,
      },
      Date.now(),
    ).kind,
    "student",
  );
});
test("only an unlocked admin can check work email and manage the matching staff identity", async (t) => {
  const { request, code, fields, send, accept, get, mock, db, staff } =
    await gate(t);
  const args = { email: " " + fields.email.toUpperCase() + " " };
  const op = "checkInvite";
  assert.equal((await request({ op, args })).status, 401);
  const { session } = await (await request({ op: "open", code })).json();
  const check = async () => (await request({ op, session, args })).json();
  assert.equal(
    (await request({ op, session, args: { email: "nora@" } })).status,
    409,
  );
  assert.deepEqual(await check(), { kind: "available" });
  assert.equal(mock.posted.length, 0);
  await send();
  const pending = (await get()).rows[0];
  assert.deepEqual(await check(), {
    kind: "pending",
    expiresAt: pending.expiresAt,
  });
  await assert.rejects(send(), /outstanding/);
  assert.equal(mock.mail.length, 1);
  await accept();
  const row = (await get()).rows[0];
  const match = { kind: "staff", id: row.id, name: row.name };
  assert.deepEqual(await check(), match);
  assert.equal((await staff.query(api.portals.session, {})).tester, undefined);
  await db.run((ctx) => ctx.db.patch(row.accountId, { tester: true }));
  assert.equal((await staff.query(api.portals.session, {})).tester, true);
  await db.mutation(internal.admin.manage, {
    id: row.id,
    programId: row.programId,
    role: row.role,
    revision: row.revision,
    operation: "pause",
  });
  assert.deepEqual(await check(), match);
  await assert.rejects(send(), /Already on staff/);
  assert.equal(mock.mail.length, 1);
  const other = { ...row, id: "other", accountId: "different" };
  assert.deepEqual(assignments([row, other], row), [row]);
  await db.run(async (ctx) => {
    const user = await ctx.db.get(row.accountId);
    assert.ok(user);
    await ctx.db.insert("users", {
      tokenIdentifier: issuer + "|user_Other",
      clerkUserId: "user_Other",
      status: "active",
      role: "staff",
      email: user.email,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  });
  assert.deepEqual(await check(), { kind: "ambiguous" });
  await assert.rejects(send(), /existing account/);
  await request({ op: "lock", session });
  assert.equal((await request({ op, session, args })).status, 401);
});

test("reservation, revocation, cooldown and expiration determine whether the address can be reused", async (t) => {
  const { db, fields, mock } = await setup(t);
  const lookup = () =>
    db.query(internal.admin.checkInvite, { email: fields.email });
  const { id } = await db.mutation(internal.admin.reserve, fields);
  const patch = (changes) => db.run((ctx) => ctx.db.patch(id, changes));
  assert.deepEqual(await lookup(), { kind: "sending" });
  await assert.rejects(
    db.mutation(internal.admin.reserve, fields),
    /outstanding/,
  );
  await patch({ state: "revoked", revocationPending: true });
  assert.deepEqual(await lookup(), { kind: "revoking" });
  await patch({ revocationPending: false });
  assert.equal((await lookup()).kind, "cooldown");
  await patch({ createdAt: Date.now() - 60000 });
  assert.deepEqual(await lookup(), { kind: "available" });
  await patch({ state: "pending", expiresAt: Date.now() - 1 });
  assert.deepEqual(await lookup(), { kind: "available" });
  assert.equal(mock.posted.length, 0);
});

test("Tester status follows the signed-in account and never changes a student into staff", async (t) => {
  const { as, db, fields, send } = await setup(t);
  const student = as("user_Student");
  const id = await db.run((ctx) =>
    ctx.db.insert("users", {
      clerkUserId: "user_Student",
      tokenIdentifier: issuer + "|user_Student",
      email: fields.email,
      role: "student",
      status: "active",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
  const read = () => student.query(api.portals.session, {});
  const lookup = () =>
    db.query(internal.admin.checkInvite, { email: fields.email });
  assert.deepEqual(await read(), { kind: "student" });
  await db.run((ctx) => ctx.db.patch(id, { tester: true }));
  assert.deepEqual(await read(), { kind: "student", tester: true });
  assert.deepEqual(await lookup(), { kind: "student" });
  await assert.rejects(send(), /separate staff email/);
  await db.run((ctx) => ctx.db.patch(id, { tester: false }));
  assert.deepEqual(await read(), { kind: "student" });
  await db.run((ctx) =>
    ctx.db.patch(id, { tokenIdentifier: "other|user_Student" }),
  );
  assert.deepEqual(await lookup(), { kind: "blocked" });
});

test("one admin sign-in authorizes writes until revocation, including the actual invite", async (t) => {
  const { request, code, fields, mock, db } = await gate(t);
  assert.equal(
    (await request({ op: "open", code }, "https://continua.sh")).status,
    403,
  );
  assert.equal(
    (await request({ op: "open", code }, "http://localhost:3000", "OPTIONS"))
      .status,
    204,
  );
  assert.equal((await request({ op: "directory" })).status, 401);
  const opened = await request({
    op: "open",
    code: code.match(/.{4}/g).join("-").toLowerCase(),
  });
  assert.equal(opened.status, 200);
  assert.equal(opened.headers.get("cache-control"), "private, no-store");
  const { session, lifetime } = await opened.json();
  assert.equal(session.length, 64);
  assert.equal(lifetime, 3600000);
  const row = await db.run((ctx) => ctx.db.query("ownerAccess").unique());
  assert.ok(
    !JSON.stringify(row).includes(session) &&
      !JSON.stringify(row).includes(code),
  );
  assert.equal(
    (await (await request({ op: "directory", session })).json()).programs
      .length,
    2,
  );
  assert.equal(
    (
      await (
        await request({
          op: "board",
          args: { programId: fields.programId },
          session,
        })
      ).json()
    ).me,
    "owner",
  );
  for (const op of [
    "invite",
    "cancel",
    "manage",
    "saveCohort",
    "confirmRules",
    "saveRules",
    "updateCheck",
    "setupPilot",
  ]) {
    assert.equal((await request({ op, args: fields })).status, 401);
    assert.equal(
      (await request({ op, session: "0".repeat(64), args: fields })).status,
      401,
    );
    assert.equal((await request({ op: "pool", session, code })).status, 400);
  }
  assert.equal(mock.posted.length, 0);
  assert.equal(
    (await request({ op: "invite", session, args: fields })).status,
    200,
  );
  assert.equal(mock.mail.length, 1);
  assert.match(mock.mail[0].body.from, /no-reply@continua.example/);
  assert.equal((await request({ op: "lock", session })).status, 200);
  assert.equal((await request({ op: "directory", session })).status, 401);
});
test("owner code rotation, replacement, expiration, bad attempts and missing configuration fail closed", async (t) => {
  const { request, code, configure, db } = await gate(t);
  const open = async () => (await request({ op: "open", code })).json();
  const one = await open(),
    two = await open();
  const read = ({ session }) => request({ op: "directory", session });
  assert.equal((await read(one)).status, 401);
  assert.equal((await read(two)).status, 200);
  await db.run(async (ctx) =>
    ctx.db.patch((await ctx.db.query("ownerAccess").unique())._id, {
      expiresAt: Date.now() - 1,
    }),
  );
  assert.equal((await read(two)).status, 401);
  const three = await open();
  configure("rotated");
  assert.equal((await read(three)).status, 401);
  configure(code);
  for (let i = 0; i < 5; i++)
    assert.equal((await request({ op: "open", code: "wrong" })).status, 403);
  assert.equal((await request({ op: "open", code })).status, 429);
  delete process.env.CONTINUA_OWNER_CODE_HASH;
  assert.equal((await request({ op: "open", code })).status, 503);
});

test("release checks only the two LBCC pathways when a different college also offers ADN", async (t) => {
  const { pilotPathways } = await import("../scripts/owner-pathways.mjs");
  const { db, request, code } = await gate(t);
  const institutionId = await db.mutation(internal.portals.addInstitution, {
    code: "another-college",
    name: "Another college",
  });
  await db.mutation(internal.portals.addProgram, {
    code: "adn",
    name: "ADN",
    institutionId,
  });
  const { session } = await (await request({ op: "open", code })).json();
  const { programs } = await (
    await request({ op: "directory", session })
  ).json();
  assert.equal(programs.length, 3);
  const paths = pilotPathways(programs);
  assert.equal(paths.length, 2);
  assert.throws(() =>
    pilotPathways(programs.filter((p) => p.code !== "lvn-rn")),
  );
  for (const p of paths) {
    const r = await (
      await request({ op: "board", session, args: { programId: p.id } })
    ).json();
    assert.equal(r.me, "owner");
    assert.ok(r.activeRules.requirements.length);
  }
});

test("the production browser probe reaches both handlers without opening a session or consuming an attempt", async (t) => {
  const { verifyOwnerRoute } =
    await import("../scripts/verify-owner-route.mjs");
  const { db } = await gate(t);
  const target = "kindred-shark-107";
  process.env.CONVEX_CLOUD_URL = "https://" + target + ".convex.cloud";
  const methods = [];
  await verifyOwnerRoute(target, async (url, init) => {
    assert.equal(url, "https://kindred-shark-107.convex.site/owner");
    assert.equal(init.headers.Origin, "https://continua.sh");
    if (init.method === "POST")
      assert.deepEqual(JSON.parse(init.body), { op: "directory" });
    methods.push(init.method);
    return db.fetch("/owner", init);
  });
  assert.deepEqual(methods, ["OPTIONS", "POST"]);
  assert.equal(
    await db.run((ctx) => ctx.db.query("ownerAccess").unique()),
    null,
  );
});

test("published changes control estimates, windows and questions for the owning pathway only", async (t) => {
  const { db, owner, programId } = await setup(t);
  const { publish } = await import("../scripts/import-guide.mjs");
  const { publishedProgram } = await import("../convex/programRelease.ts");
  const { releasedPlans } = await import("../convex/onboarding.ts");
  const { lbccId, generic, selectedPlans } =
    await import("../convex/intake.ts");
  const { compareSaved } = await import("../src/onboarding/estimate.ts");
  const { reviewEstimate } =
    await import("../src/onboarding/reviewEstimate.ts");
  await publish(db);
  const read = () => db.query(api.guides.get, { slug: "lbcc/adn" });
  const intake = async () =>
    selectedPlans(
      { schools: [lbccId], pathways: [generic, lbccId + ":lvn-rn"] },
      await db.run((ctx) => releasedPlans(ctx, [lbccId])),
    );
  const score = async () => {
    const { program, guidance } = await read();
    const choices = ["course-3"];
    const files = [
      {
        uploadedAt: 1,
        reading: {
          clues: [],
          record: {
            kind: "teas",
            courses: [],
            exams: [{ date: "2026-09-01", score: 95, page: 1 }],
          },
        },
      },
    ];
    return reviewEstimate(
      compareSaved(program.paths[0], files, choices, {
        guidance,
        index: {},
        school: program.school,
      }),
      choices,
    );
  };
  const create = (revision, name, opens, closes) =>
    owner.mutation(internal.staff.saveCohort, {
      programId,
      revision: 0,
      ruleRevision: revision,
      settings: {
        ...seed(0).cohorts[0].settings,
        name,
        opens,
        closes,
        confirmBy: "",
        session: false,
        sessionDate: "",
        location: "",
      },
    });
  await create(0, "Earlier intake", "2027-03-01", "2027-03-04");
  const [before, bridge] = await intake();
  assert.equal(before.window.closes, "2027-03-04");
  assert.equal((await score()).documented, 30);
  const { rules } = await owner.query(internal.staff.ownerBoard, { programId });
  const courses = rules.criteria.find((c) => c.sourceKey === "points-courses");
  courses.bands.find((b) => b.label === "Developmental psychology").points = 3;
  courses.bands.reverse();
  courses.policy.minimumGrade = "B";
  rules.criteria.find((c) => c.sourceKey === "points-degree").policy.fields =
    "Any field";
  const science = rules.criteria.find((c) => c.sourceKey === "points-science");
  science.policy.included = "ANATOMY 1";
  const overall = rules.criteria.find((c) => c.sourceKey === "points-overall");
  overall.title = "Academic preparation";
  rules.criteria = rules.criteria.filter(
    (c) => c.sourceKey !== "points-language",
  );
  await owner.mutation(internal.staff.ownerSaveRules, {
    programId,
    revision: 0,
    requirements: rules.requirements,
    criteria: rules.criteria,
  });
  assert.equal((await score()).projected, 32);
  assert.deepEqual((await intake())[0], before);
  await owner.mutation(internal.staff.ownerConfirmRules, {
    programId,
    revision: 1,
  });
  await create(1, "Later intake", "2031-08-01", "2031-08-03");
  await create(1, "Next intake", "2030-06-01", "2030-06-04");
  const [now, other] = await intake();
  const details = (await read()).program.paths[0];
  assert.deepEqual(other, bridge);
  assert.equal(other.guideSlug, undefined);
  assert.equal(other.teas, false);
  assert.deepEqual(now.window, {
    name: "Next intake",
    opens: "2030-06-01",
    closes: "2030-06-04",
  });
  assert.equal(now.guideSlug, "lbcc/adn");
  assert.equal(now.digest, details.digest);
  const values = (k) => details.entries.find((e) => e.key === k).value;
  assert.equal(values("points-courses").minimumGrade, "B");
  assert.equal(values("points-degree").awardScope, "anyField");
  assert.deepEqual(values("points-science").gpaCourseKeys, ["science-anatomy"]);
  assert.equal(details.cohort, now.window.name);
  assert.equal(
    details.entries.find((e) => e.value.kind === "window").value.closesOn,
    now.window.closes,
  );
  const choices = now.questions.flatMap((q) => q.options);
  assert.equal(choices.find((o) => o.id === "course-3").points, 3);
  assert.equal(
    choices.some((o) => o.id === "language"),
    false,
  );
  const result = await score();
  assert.equal(result.documented, 0, "exam outside the new cohort window");
  assert.equal(result.projected, 3);
  assert.equal(
    result.rows.find((r) => r.key === "points-overall").title,
    overall.title,
  );
  const historical = await db.run((ctx) =>
    publishedProgram(ctx, lbccId, "adn", undefined, "Earlier intake"),
  );
  assert.equal(historical.revision, 0);
  assert.equal(historical.window.closes, "2027-03-04");
  assert.equal(
    historical.rules.criteria
      .find((c) => c.sourceKey === "points-courses")
      .bands.find((b) => b.label === "Developmental psychology").points,
    2,
  );
  assert.equal(
    await db.run((ctx) =>
      publishedProgram(ctx, lbccId, "lvn-rn", undefined, "Earlier intake"),
    ),
    null,
  );
  await db.run(async (ctx) => {
    const record = await ctx.db
      .query("programCohorts")
      .withIndex("by_program_term", (q) =>
        q.eq("programId", programId).eq("termKey", "next intake"),
      )
      .unique();
    await ctx.db.patch(record._id, {
      snapshot: JSON.stringify({ ...rules, criteria: [] }),
    });
  });
  assert.equal((await intake())[0].window.name, "Later intake");
  assert.equal(
    await db.run((ctx) =>
      publishedProgram(ctx, lbccId, "adn", undefined, "Next intake"),
    ),
    null,
  );
  await db.run((ctx) => ctx.db.patch(programId, { active: false }));
  assert.equal(await read(), null);
  assert.equal((await intake())[0].guideSlug, undefined);
});

test("only the owner sees aggregated onboarding and pseudonymous process costs, and saving pricing requires confirmation", async (t) => {
  const { db, request, code } = await gate(t);
  const { session } = await (await request({ op: "open", code })).json();
  const overview = (days = 30) =>
    request({ op: "metrics", session, args: { days } });
  assert.equal(
    (await request({ op: "metrics", args: { days: 30 } })).status,
    401,
  );
  assert.equal((await overview(999)).status, 400);
  const empty = await (await overview()).json();
  assert.equal(empty.students.total, 0);
  assert.deepEqual(empty.usage.rate, { unit: "page", usd: 0.01 });
  assert.equal(empty.usage.provisional, true);
  assert.equal(empty.usage.total.runs, 0);
  assert.deepEqual(attention(empty), []);
  await db.run(async (ctx) => {
    for (let i = 0; i < 106; i++) {
      const userId = await ctx.db.insert("users", {
        tokenIdentifier: "sample-" + i,
        clerkUserId: "example-" + i,
        role: "student",
        status: "active",
        createdAt: 1,
        updatedAt: 1,
      });
      await ctx.db.insert("students", {
        userId,
        schemaVersion: 3,
        revision: 1,
        contactConsent: false,
        firstName: "Private",
        ...(i < 10
          ? { completedAt: Date.now() }
          : { currentStep: i % 2 ? "schools" : "documents" }),
      });
    }
  });
  for (const [student, process, pages, credits] of [
    ["sampleA", "school", 2, 1],
    ["sampleA", "school", 3, 2],
    ["sampleB", "school", 6, undefined],
    ["sampleA", "teas", 2, 0],
    ["sampleB", "syllabus", undefined, undefined],
  ])
    await db.mutation(internal.metrics.record, {
      student,
      process,
      pages,
      credits,
      failed: pages == null,
      duration: 800,
      cleanupFailed: !credits,
    });
  const rate = { op: "saveRate", session, args: { unit: "page", usd: 0.25 } };
  assert.equal((await request({ ...rate, session: undefined })).status, 401);
  assert.equal(
    (await request({ ...rate, code, args: { unit: "page", usd: -1 } })).status,
    409,
  );
  assert.equal((await request(rate)).status, 200);
  const report = await (await overview(7)).json();
  assert.equal(report.usage.provisional, false);
  assert.equal(report.students.total, 106);
  assert.equal(report.students.completed, 10);
  assert.equal(
    report.students.steps.find((s) => s.step === "colleges").count,
    48,
  );
  assert.doesNotMatch(
    JSON.stringify(report),
    /Private|example-|userId|studentId|tokenIdentifier|_creationTime/,
  );
  const { total, students, processes, breakdown } = report.usage;
  assert.equal(students, 2);
  assert.equal(total.runs, 5);
  assert.equal(total.failed, 1);
  assert.equal(total.usd, 3.25);
  assert.deepEqual(attention(report), [
    { kind: "failed", count: 1, outOf: 5 },
    { kind: "colleges", count: 48, outOf: 96 },
    { kind: "documents", count: 48, outOf: 96 },
    { kind: "cleanupIssues", count: 3, outOf: 5 },
  ]);
  assert.deepEqual(affectedReads(report.usage, "failed"), [
    {
      process: "syllabus",
      count: 1,
      attempts: 1,
      unlinked: 0,
      codes: [{ student: "sampleB", count: 1, attempts: 1 }],
    },
  ]);
  await db.run(async (ctx) => {
    const rows = await ctx.db.query("students").collect();
    for (const row of rows.filter((s) => s.currentStep === "schools"))
      await ctx.db.patch(row._id, { completedAt: Date.now() });
  });
  const updated = await (await overview(7)).json();
  assert.deepEqual(
    attention(updated).map((item) => item.kind),
    ["failed", "documents", "cleanupIssues"],
  );
  assert.equal(attention(updated)[1].outOf, 48);
  assert.equal(total.priced, 4);
  assert.equal(processes.find((r) => r.process === "school").students, 2);
  assert.equal(
    breakdown.find((r) => r.student === "sampleA" && r.process === "school")
      .usd,
    1.25,
  );
  assert.equal(
    (await request({ ...rate, code, args: { unit: "credit", usd: 0.5 } }))
      .status,
    200,
  );
  const repriced = (await (await overview()).json()).usage;
  assert.equal(repriced.total.priced, 3);
  assert.equal(repriced.total.usd, 1.5);
  await request({ op: "lock", session });
  assert.equal((await overview()).status, 401);
});

test("historical reads keep original dates and survive replacement without duplicating recent attempts", async (t) => {
  const { db, request, code } = await gate(t);
  const { session } = await (await request({ op: "open", code })).json();
  const report = async (days = 0) => {
    const r = await request({ op: "metrics", session, args: { days } });
    assert.equal(r.status, 200);
    return r.json();
  };
  const old = Date.now() - 120 * 86400000,
    recent = Date.now() - 86400000;
  const { studentId, documentId } = await db.run(async (ctx) => {
    const ids = [];
    for (const [i, status] of [
      "active",
      "suspended",
      "pending_deletion",
      "active",
    ].entries()) {
      const userId = await ctx.db.insert("users", {
        tokenIdentifier: "historical-" + i,
        clerkUserId: "account-" + i,
        role: i === 3 ? "staff" : "student",
        status,
        createdAt: 1,
        updatedAt: 1,
      });
      ids.push(
        await ctx.db.insert("students", {
          userId,
          schemaVersion: 3,
          revision: 1,
          contactConsent: true,
          currentStep: "review",
        }),
      );
    }
    const studentId = ids[0];
    const file = async (pages, uploadedAt = old, method = "reducto") => ({
      storageId: await ctx.storage.store(new Blob(["synthetic"])),
      uploadedAt,
      reading: { method, pages, clues: [] },
      name: "private.pdf",
      size: 9,
    });
    // Cross an import page boundary. Empty and local-only slots are not reads.
    for (let i = 0; i < 101; i++)
      await ctx.db.insert("transcripts", { studentId, school: "Sample " + i });
    const documentId = await ctx.db.insert("transcripts", {
      studentId,
      school: "Example",
      file: await file(7),
    });
    await ctx.db.insert("transcripts", {
      studentId,
      school: "Local",
      file: await file(25, old, "text"),
    });
    await ctx.db.insert("teasTranscripts", {
      studentId,
      file: await file(3, recent),
    });
    await ctx.db.insert("supplementalDocuments", {
      studentId,
      label: "Example",
      file: await file(2),
    });
    await ctx.db.insert("courseSyllabi", {
      studentId,
      anchor: "sample",
      code: "A",
      term: "Winter",
      school: "Sample",
      consentAt: old - 1,
      uploadedAt: old,
      storageId: await ctx.storage.store(new Blob(["example"])),
      size: 7,
    });
    return { studentId, documentId };
  });
  const student = createHash("sha256")
    .update("reader-usage-v1:" + studentId)
    .digest("hex")
    .slice(0, 12);
  await db.mutation(internal.metrics.record, {
    student,
    process: "school",
    pages: 4,
    credits: 1,
    failed: false,
    duration: 1800,
    cleanupFailed: false,
  });
  // Same school file table, but this upload has already been metered.
  await db.run(async (ctx) => {
    const { file } = await ctx.db.get(documentId);
    await ctx.db.insert("transcripts", {
      studentId,
      school: "Latest",
      file: {
        ...file,
        uploadedAt: Date.now(),
        storageId: await ctx.storage.store(new Blob(["new"])),
      },
    });
  });
  await db.mutation(internal.metrics.recover, {});
  const first = await report();
  assert.equal(first.students.total, 1);
  assert.equal(first.usage.total.historical, 4);
  assert.equal(first.usage.total.runs, 5);
  assert.equal(first.usage.total.measured, 1);
  assert.equal(first.usage.total.duration, 1800);
  assert.equal(first.usage.total.pages, 16);
  assert.equal(first.usage.total.priced, 4);
  assert.equal(first.usage.total.usd, 0.16);
  assert.equal(first.usage.students, 1);
  assert.equal(
    first.usage.breakdown.find((r) => r.process === "school").runs,
    2,
  );
  assert.equal(
    first.usage.breakdown.find((r) => r.process === "syllabus").priced,
    0,
  );
  assert.doesNotMatch(
    JSON.stringify(first),
    /private\.pdf|historical-|Example|Sample|storageId|account-/,
  );
  const lastWeek = await report(7);
  assert.equal(lastWeek.usage.total.runs, 2);
  assert.equal(lastWeek.usage.total.pages, 7);
  await db.run((ctx) => ctx.db.delete(documentId));
  assert.deepEqual((await report()).usage, first.usage);
  assert.equal(
    (await db.run((ctx) => ctx.db.query("readerUsage").collect())).length,
    5,
  );
});

test("only an authenticated admin may publish, share and close a QR under its own school and program", async (t) => {
  const {
    request,
    code,
    fields: { programId, pathwayIds },
    db,
  } = await gate(t);
  const { session } = await (await request({ op: "open", code })).json();
  const send = (op, args) =>
    request({
      op,
      session,
      args: { programId, ...args },
    });
  const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const draft = {
    revision: 0,
    details: {
      date,
      start: "16:00",
      end: "18:00",
      mode: "Online",
      place: "Zoom",
      link: "https://example.test/meeting",
    },
  };
  assert.equal(
    (await request({ op: "infoSessions", args: { programId } })).status,
    401,
  );
  assert.equal((await request({ op: "saveSession", args: draft })).status, 401);
  assert.equal(
    (
      await send(
        "saveSession",
        { ...draft, details: { ...draft.details, link: "javascript:void(0)" } },
        true,
      )
    ).status,
    409,
  );
  const sessionId = await (await send("saveSession", draft, true)).json();
  const list = async () => (await send("infoSessions", {})).json();
  assert.equal((await list())[0].token, null);
  const activate = { sessionId, revision: 1, command: "activate" };
  assert.equal(
    (await request({ op: "changeSession", args: activate })).status,
    401,
  );
  const other = pathwayIds.find((p) => p !== programId);
  assert.equal(
    (await send("changeSession", { ...activate, programId: other }, true))
      .status,
    409,
  );
  assert.equal((await send("changeSession", activate, true)).status, 200);
  const [{ token }] = await list();
  assert.match(token, /^[a-f0-9]{32}$/);
  const show = () => db.query(api.infoSessions.show, { token });
  const publicView = await show();
  assert.equal(publicView.closed, false);
  assert.ok(publicView.excluded);
  assert.ok(!JSON.stringify(publicView).includes("example.test"));
  const edit = {
    sessionId,
    revision: 2,
    details: {
      ...draft.details,
      place: "Teams",
      name: "New title",
      link: "https://example.test/teams",
    },
  };
  assert.equal((await request({ op: "saveSession", args: edit })).status, 401);
  assert.equal(
    (await send("saveSession", { ...edit, programId: other }, true)).status,
    409,
  );
  assert.equal((await send("saveSession", edit, true)).status, 200);
  assert.equal((await show()).place, "Teams");
  assert.equal((await show()).name, "New title");
  assert.equal((await list())[0].token, token);
  assert.equal((await send("saveSession", edit, true)).status, 409);
  assert.equal((await send("changeSession", activate, true)).status, 409);
  assert.equal(
    (
      await send(
        "changeSession",
        { sessionId, command: "close", revision: 3 },
        true,
      )
    ).status,
    200,
  );
  assert.equal((await show()).closed, true);
  assert.equal(
    (await send("saveSession", { ...edit, revision: 4 }, true)).status,
    409,
  );
  assert.equal(await db.query(api.infoSessions.show, { token: "x" }), null);
  assert.deepEqual(
    await (await send("infoSessions", { programId: other })).json(),
    [],
  );
});

test("owner opens and reopens, verifies email before creating a student, searches repeat visits and tracks outcomes", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let now = Date.parse("2027-01-13T18:05:00Z");
  t.mock.method(Date, "now", () => now);
  const {
    db,
    request,
    code,
    fields: { programId, pathwayIds },
    mock,
  } = await gate(t);
  assert.equal(
    (await request({ op: "open" }, "http://localhost:3016", "OPTIONS")).status,
    204,
  );
  assert.equal(
    (await request({ op: "open" }, "http://localhost:3017", "OPTIONS")).status,
    403,
  );
  let { session } = await (await request({ op: "open", code })).json();
  const send = (op, args) => request({ op, args, session });
  const details = {
    date: "2027-01-13",
    start: "10:00",
    end: "11:30",
    mode: "In person",
    place: "Room 10",
    link: "",
  };
  const create = async (date, name) => {
    const id = await (
      await send(
        "saveSession",
        { programId, details: { ...details, date, name }, revision: 0 },
        true,
      )
    ).json();
    assert.equal(
      (
        await send(
          "changeSession",
          { sessionId: id, programId, revision: 1, command: "activate" },
          true,
        )
      ).status,
      200,
    );
    return id;
  };
  const id = await create(details.date, "Winter ADN");
  const second = await create("2027-01-14", "Thursday ADN");
  const open = { programId, sessionId: id, revision: 2, command: "open" };
  assert.equal(
    (await request({ op: "changeSession", args: open })).status,
    401,
  );
  assert.equal(
    (await send("changeSession", { ...open, sessionId: second }, true)).status,
    409,
  );
  assert.equal((await send("changeSession", open, true)).status, 200);
  assert.equal((await send("changeSession", open, true)).status, 409);
  const list = async () => (await send("infoSessions", { programId })).json();
  const first = (await list()).find((r) => r.id === id);
  const show = () => db.query(api.infoSessions.show, { token: first.token });
  assert.ok(Math.abs((await show()).openedAt - now) < 1000);
  const input = {
    programId,
    sessionId: id,
    revision: 3,
    interestProgramId: programId,
    email: " SAMPLE+CLERK_TEST@EXAMPLE.COM ",
    firstName: " mAyA ",
    lastName: "TEST",
    phone: "3105550132",
  };
  const start = (args) => send("beginAttendance", args, true);
  const finish = (data, otp, form = input) =>
    send("confirmAttendance", { ...data, otp, input: form });
  const issued = () => mock.mail.at(-1).body.text.match(/\b[0-9]{6}\b/)[0];
  const add = async (args) => {
    now += 61_000;
    const response = await start(args);
    assert.equal(response.status, 200);
    return finish(await response.json(), issued(), args);
  };
  assert.equal((await send("addAttendee", input, true)).status, 400);
  assert.equal(
    (await request({ op: "beginAttendance", args: input })).status,
    401,
  );
  assert.equal(
    (await start({ ...input, sessionId: second, revision: 2 })).status,
    409,
  );
  assert.equal((await start({ ...input, phone: "bad" })).status, 409);
  assert.equal(
    (await start({ ...input, email: "uncontrolled@example.test" })).status,
    409,
  );
  assert.equal(mock.mail.length, 0);
  mock.failMail = true;
  assert.equal((await start(input)).status, 409);
  mock.failMail = false;
  const challenge = await (await start(input)).json();
  assert.ok(challenge.id);
  assert.deepEqual(mock.mail.at(-1).body.to, [invitee.email]);
  const valid = issued(),
    invalid = valid === "999999" ? "000000" : "999999";
  assert.equal((await start(input)).status, 409);
  assert.equal(
    (await finish(challenge, valid, { ...input, firstName: "Other" })).status,
    409,
  );
  assert.equal((await finish(challenge, invalid)).status, 409);
  assert.equal(mock.created, undefined);
  await db.run(async (ctx) => {
    assert.equal((await ctx.db.query("programAttendance").collect()).length, 0);
    assert.equal((await ctx.db.query("users").collect()).length, 0);
    const saved = await ctx.db.query("attendanceChallenges").unique();
    assert.equal(saved.attempts, 1);
    assert.ok(!JSON.stringify(saved).includes("example.com"));
    assert.equal(saved.otp, undefined);
  });
  now += 61000;
  const secondChallenge = await (await start(input)).json();
  assert.equal((await finish(challenge, valid)).status, 409);
  const correct = issued();
  for (let i = 0; i < 5; i++)
    assert.equal(
      (
        await finish(
          secondChallenge,
          correct === "000000" ? "111111" : "000000",
        )
      ).status,
      409,
    );
  assert.equal((await finish(secondChallenge, correct)).status, 409);
  now += 61000;
  const stale = await (await start(input)).json();
  now += 600001;
  assert.equal((await finish(stale, issued())).status, 409);
  const ready = await (await start(input)).json();
  const reply = await finish(ready, issued());
  const saved = await reply.json();
  assert.equal(reply.status, 200, JSON.stringify(saved));
  assert.equal((await finish(ready, issued())).status, 409);
  assert.equal(saved.duplicate, false);
  assert.equal(saved.person.source, "Manual");
  assert.match(saved.person.code, /^[0-9A-F]{4}(-[0-9A-F]{4}){2}$/);
  const again = await (await add(input)).json();
  assert.equal(again.duplicate, true);
  assert.equal(again.person.code, saved.person.code);
  assert.equal(
    (await db.run((ctx) => ctx.db.query("users").collect())).length,
    1,
  );
  const roster = { programId, sessionId: id };
  assert.equal(
    (await request({ op: "sessionRoster", args: roster })).status,
    401,
  );
  assert.equal(
    (
      await send("sessionRoster", {
        ...roster,
        programId: pathwayIds.find((p) => p !== programId),
      })
    ).status,
    409,
  );
  assert.equal(
    (await request({ op: "sessionExport", args: roster })).status,
    401,
  );
  const workbook = await (await send("sessionExport", roster)).json();
  const historyArgs = { ...roster, cursor: null };
  assert.equal(
    (await request({ op: "sessionExportHistory", args: historyArgs })).status,
    401,
  );
  const history = async () =>
    (await (await send("sessionExportHistory", historyArgs)).json()).entries;
  const pendingExport = await history();
  assert.equal(pendingExport.length, 1);
  assert.equal(pendingExport[0].actor, "Continua admin");
  assert.equal(pendingExport[0].participants, 1);
  assert.equal(pendingExport[0].startedAt, undefined);
  assert.ok(!JSON.stringify(pendingExport).includes(workbook.people[0].email));
  assert.equal(
    (
      await send("sessionExportStarted", {
        ...roster,
        exportId: workbook.exportId,
      })
    ).status,
    200,
  );
  assert.ok((await history())[0].startedAt);
  assert.equal(workbook.people.length, 1);
  assert.equal(workbook.people[0].source, "Manual");
  assert.equal(workbook.people[0].snapshot, true);
  assert.equal(workbook.people[0].email, input.email.trim().toLowerCase());
  assert.equal(workbook.people[0].phone, "(310) 555-0132");
  assert.doesNotMatch(
    JSON.stringify(workbook),
    /confirmation|studentId|token|clerkUserId/,
  );
  const read = async () => (await send("sessionRoster", roster)).json();
  assert.equal((await read()).length, 1);
  const search = {
    code: " " + saved.person.code.toLowerCase().replaceAll("-", "‑") + " ",
  };
  const find = async () => (await send("findSessionCode", search)).json();
  assert.equal(
    (await request({ op: "findSessionCode", args: search })).status,
    401,
  );
  assert.equal((await find()).event.title, "Winter ADN");
  assert.equal((await send("findSessionCode", { code: "1234" })).status, 409);
  assert.equal(
    await (await send("findSessionCode", { code: "FFFF-FFFF-FFFF" })).json(),
    null,
  );
  assert.equal(
    (
      await send(
        "changeSession",
        { ...open, command: "close", revision: 3 },
        true,
      )
    ).status,
    200,
  );
  assert.equal((await show()).closed, true);
  assert.equal((await show()).name, "Winter ADN");
  assert.doesNotMatch(
    JSON.stringify(await show()),
    /example\.test|confirmation|phone/,
  );
  assert.equal(
    (
      await send(
        "changeSession",
        { ...open, revision: 4, command: "reopen" },
        true,
      )
    ).status,
    200,
  );
  assert.equal((await show()).closed, false);
  assert.equal(
    (
      await send(
        "changeSession",
        { ...open, revision: 5, command: "reopen" },
        true,
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await send(
        "changeSession",
        { ...open, revision: 5, command: "close" },
        true,
      )
    ).status,
    200,
  );
  now = Date.parse("2027-01-14T19:02:00Z");
  ({ session } = await (await request({ op: "open", code })).json());
  assert.equal(
    (
      await send(
        "changeSession",
        { ...open, revision: 6, command: "reopen" },
        true,
      )
    ).status,
    409,
  );
  const conversion = async () =>
    (await send("sessionConversion", roster)).json();
  assert.deepEqual(await conversion(), {
    attendees: 1,
    started: 0,
    submitted: 0,
    offered: 0,
  });
  const sid = await db.run(
    async (ctx) => (await ctx.db.query("students").unique())._id,
  );
  const app = (status, cohort, program = programId, submittedAt = now) =>
    db.run((ctx) =>
      ctx.db.insert("applicationProgress", {
        studentId: sid,
        programId: program,
        cohort,
        step: status === "Draft" ? 1 : 4,
        revision: 1,
        status,
        ...(status !== "Draft" ? { submittedAt } : {}),
      }),
    );
  await app(
    "Accepted",
    "Other",
    pathwayIds.find((id) => id !== programId),
  );
  assert.equal((await conversion()).offered, 0);
  await app("Draft", "Fall");
  assert.deepEqual(await conversion(), {
    attendees: 1,
    started: 1,
    submitted: 0,
    offered: 0,
  });
  await app("Submitted", "Spring");
  assert.deepEqual(await conversion(), {
    attendees: 1,
    started: 1,
    submitted: 1,
    offered: 0,
  });
  await app("Offer declined", "Fall again");
  assert.deepEqual(await conversion(), {
    attendees: 1,
    started: 1,
    submitted: 1,
    offered: 1,
  });
  await assert.rejects(
    db.query(api.infoSessions.directorConversions, { programId }),
    /Sign in/,
  );
  await db.mutation(internal.users.assignStaff, {
    programId,
    clerkUserId: "user_Director",
    role: "program_director",
  });
  const director = db.withIdentity({
    issuer,
    subject: "user_Director",
    emailVerified: true,
    email: "director@example.test",
  });
  const report = await director.query(api.infoSessions.directorConversions, {
    programId,
  });
  assert.equal(report.length, 1);
  assert.deepEqual(report[0].counts, await conversion());
  assert.doesNotMatch(
    JSON.stringify(report),
    /email|phone|token|confirmation|example|studentId/i,
  );
  await assert.rejects(
    director.query(api.infoSessions.directorConversions, {
      programId: pathwayIds.find((id) => id !== programId),
    }),
  );
  const secondScope = { programId, sessionId: second };
  const empty = await (await send("sessionExport", secondScope)).json();
  assert.equal(empty.people.length, 0);
  const next = await (
    await add({ ...input, sessionId: second, revision: 2 })
  ).json();
  assert.notEqual(next.person.code, saved.person.code);
  const later = await (await send("sessionExport", secondScope)).json();
  assert.equal(later.people.length, 1);
  const snapshots = await (
    await send("sessionExportHistory", { ...secondScope, cursor: null })
  ).json();
  assert.deepEqual(
    snapshots.entries.map((item) => [item.id, item.participants]),
    [
      [later.exportId, 1],
      [empty.exportId, 0],
    ],
  );
  assert.equal((await history()).length, 1);
  assert.equal((await history())[0].id, workbook.exportId);
  assert.equal((await find()).others[0].title, "Thursday ADN");
  const signup = {
    clerkUserId: "user_ManualClaim",
    email: "sample+clerk_test@example.com",
    created: now,
    updated: now,
    signedIn: now,
  };
  await db.mutation(internal.clerkSync.provisionMissing, { records: [signup] });
  const linked = await find();
  assert.equal(linked.person.code, saved.person.code);
  assert.equal(linked.person.email, signup.email);
  assert.equal(linked.person.phone, "(310) 555-0132");
  assert.equal(linked.person.source, "Manual");
  assert.equal(linked.others.length, 1);
  assert.equal((await read())[0].ref, linked.person.ref);
  const student = db.withIdentity({
    issuer,
    subject: signup.clerkUserId,
    email: signup.email,
    emailVerified: true,
  });
  const mine = await student.query(api.infoSessions.mine, {
    token: first.token,
  });
  assert.equal(mine.receipt.code, saved.person.code.replaceAll("-", ""));
  assert.equal(mine.receipt.attendedOn, details.date);
  const third = await create("2027-01-14", "Another meeting");
  const existing = await (
    await add({
      ...input,
      sessionId: third,
      revision: 2,
      firstName: "",
      lastName: "",
      phone: "",
    })
  ).json();
  assert.equal(existing.person.source, "Manual");
  assert.equal((await find()).others.length, 2);
  assert.equal(
    (await (await add({ ...input, revision: 6 })).json()).person.code,
    saved.person.code,
  );
  await db.run(async (ctx) => {
    assert.equal((await ctx.db.query("pendingAttendance").collect()).length, 0);
    assert.equal((await ctx.db.query("programAttendance").collect()).length, 3);
    assert.equal((await ctx.db.query("recordShares").collect()).length, 0);
    assert.equal(
      (await ctx.db.query("students").unique()).contactConsent,
      false,
    );
  });
});
test("admin export history pages through a program without skipping older entries", async (t) => {
  const {
    db,
    fields: { programId },
  } = await setup(t);
  const sessionId = await db.mutation(internal.infoSessions.save, {
    programId,
    revision: 0,
    details: {
      date: "2027-02-08",
      start: "17:00",
      end: "19:00",
      mode: "In person",
      place: "Room 20",
      link: "",
    },
  });
  const scope = { programId, sessionId };
  await db.mutation(internal.infoSessions.change, {
    ...scope,
    command: "activate",
    token: "9".repeat(32),
    revision: 1,
  });
  const ids = [];
  for (let i = 0; i < 27; i++) {
    const { exportId } = await db.mutation(
      internal.collegeAttendance.adminExport,
      scope,
    );
    ids.unshift(exportId);
  }
  const page = (cursor) =>
    db.query(internal.collegeAttendance.exportHistory, { programId, cursor });
  const recent = await page(null);
  assert.equal(recent.entries.length, 25);
  assert.ok(recent.cursor);
  const older = await page(recent.cursor);
  assert.equal(older.cursor, null);
  assert.deepEqual(
    [...recent.entries, ...older.entries].map((row) => row.id),
    ids,
  );
});
test("the owner session extends on activity, never on polling, and stops after eight hours", async (t) => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const { request, code } = await gate(t);
  const open = async () => (await request({ op: "open", code })).json();
  const { session, lifetime } = await open();
  now += lifetime - 500;
  assert.equal((await request({ op: "directory", session })).status, 200);
  now += 501;
  assert.equal((await request({ op: "extend", session })).status, 401);
  const fresh = await open();
  for (let i = 1; i < 16; i++) {
    now += lifetime / 2;
    assert.equal(
      (await request({ op: "extend", session: fresh.session })).status,
      200,
    );
  }
  now += lifetime / 2;
  assert.equal(
    (await request({ op: "directory", session: fresh.session })).status,
    401,
  );
});

test("access choices distinguish colleges, ignore invitations and stop a stale or unconfirmed grant", async () => {
  const programs = [
    {
      id: "a",
      institutionId: "one",
      school: "College One",
      department: "Nursing",
      name: "Generic ADN",
    },
    {
      id: "b",
      institutionId: "one",
      school: "College One",
      department: "Nursing",
      name: "LVN to RN",
    },
    {
      id: "c",
      institutionId: "two",
      school: "College Two",
      department: "Nursing",
      name: "Generic ADN",
    },
  ];
  const row = {
    id: "primary",
    programId: "a",
    pathwayIds: ["a", "b"],
    email: "user@college.example",
    state: "active",
    revision: 1,
    role: "counselor",
  };
  const rows = [
    row,
    { ...row, id: "pending", programId: "c", state: "pending" },
    { ...row, id: "other", programId: "c", email: "other@college.example" },
  ];
  assert.deepEqual(assignments(rows, row), [row]);
  assert.equal(
    assignments(
      rows.map((r) => ({ ...r, email: "" })),
      { ...row, email: "" },
    ).length,
    1,
  );
  assert.deepEqual(choices(programs, assignments(rows, row)), [programs[2]]);
  const add = {
    id: row.id,
    revision: 1,
    programId: "c",
    operation: "add",
    role: "program_director",
  };
  const current = { programs, rows };
  const extra = { ...programs[2], id: "d", name: "Bridge" };
  let writes = 0;
  const write = async () => {
    writes++;
  };
  for (const snapshot of [
    undefined,
    { rows, programs: [...programs, extra] },
    { rows: [], programs },
    { rows, programs: programs.slice(0, 2) },
  ])
    await assert.rejects(
      saveAccess(add, current, async () => snapshot, write),
      /changed|refresh/,
    );
  assert.equal(writes, 0);
  await assert.rejects(
    saveAccess(add, current, async () => current, write),
    /changed/,
  );
  assert.equal(writes, 1);
  let reads = 0;
  await assert.rejects(
    saveAccess(
      add,
      current,
      async () => (++reads === 1 ? current : undefined),
      write,
    ),
    /Change saved/,
  );
  assert.equal(writes, 2);
});

test("provider cleanup is admin-only, paged, read-only and redacted", async (t) => {
  const { db, request, code } = await gate(t);
  const op = "providerCleanup",
    args = { cursor: null };
  assert.equal((await request({ op, args })).status, 401);
  const { session } = await (await request({ op: "open", code })).json();
  const deployment = process.env.CONVEX_CLOUD_URL;
  await db.run(async (ctx) => {
    for (let i = 0; i < 101; i++)
      await ctx.db.insert("deletionTasks", {
        owner: "private-owner",
        handle: "private-handle",
        deployment: i ? deployment : "other",
        kind: i % 2 ? "job" : "upload",
        state: "review",
        attempts: 0,
        generation: 1,
        checking: false,
      });
  });
  const read = async (cursor) => {
    const r = await request({ op, args: { cursor }, session });
    assert.equal(r.status, 200);
    assert.match(r.headers.get("cache-control"), /no-store/);
    const result = await r.json();
    assert.doesNotMatch(
      JSON.stringify(result),
      /private-|convex.cloud|generation|handle|owner/i,
    );
    return result;
  };
  const first = await read(null);
  assert.ok(first.next);
  const second = await read(first.next);
  assert.equal(second.next, null);
  const all = [...first.rows, ...second.rows];
  assert.equal(all.length, 101);
  assert.equal(all.filter((r) => !r.local).length, 1);
  assert.ok(
    all.every(
      (r) =>
        !r.receipt && r.issue === null && r.hasReference && r.ref.length === 8,
    ),
  );
  assert.equal(
    (await request({ op, session, args: { ...args, retry: true } })).status,
    400,
  );
  assert.equal(
    (await db.run((ctx) => ctx.db.query("deletionTasks").collect())).length,
    101,
  );
  await request({ op: "lock", session });
  assert.equal((await request({ op, args, session })).status, 401);
});
test("Admin approval is tied to the exact account, current impact, code and session", async (t) => {
  const { db, request, code } = await gate(t);
  const email = "closure@example.test",
    subject = "user_AdminFixture";
  const userId = await db.run((ctx) =>
    ctx.db.insert("users", {
      email,
      role: "student",
      status: "active",
      tokenIdentifier: issuer + "|" + subject,
      clerkUserId: subject,
      createdAt: 2,
      updatedAt: 2,
    }),
  );
  const open = async () =>
    (await (await request({ op: "open", code })).json()).session;
  let session = await open();
  const read = async () =>
    await (
      await request({ op: "previewDeletion", args: { email }, session })
    ).json();
  const submit = (p, secret = code, extra = {}) =>
    request({
      op: "confirmDeletion",
      args: {
        email,
        approval: p.approval,
        expires: p.expires,
        confirmation: "DELETE " + email,
        ...extra,
      },
      code: secret,
      session,
    });
  for (const op of ["previewDeletion", "confirmDeletion", "recentDeletions"])
    assert.equal((await request({ op, args: { email }, code })).status, 401);
  const preview = await read();
  assert.equal(preview.email, email);
  assert.equal(preview.profile, false);
  assert.ok(!JSON.stringify(preview).includes(subject));
  assert.equal((await submit(preview, "")).status, 403);
  assert.equal(
    (await submit(preview, code, { confirmation: "DELETE" })).status,
    409,
  );
  assert.equal(
    (await submit(preview, code, { clerkUserId: subject })).status,
    400,
  );
  session = await open();
  assert.equal((await submit(preview)).status, 409);
  const fresh = await read();
  await db.run((ctx) =>
    ctx.db.insert("students", {
      userId,
      schemaVersion: 3,
      revision: 0,
      contactConsent: false,
    }),
  );
  assert.equal((await submit(fresh)).status, 409);
  await db.run((ctx) => ctx.db.patch(userId, { deletionHold: true }));
  const held = await read();
  assert.match(held.blocked, /hold/);
  assert.equal((await submit(held)).status, 409);
  assert.equal((await db.run((ctx) => ctx.db.get(userId))).status, "active");
  await db.run((ctx) => ctx.db.patch(userId, { deletionHold: false }));
  const valid = await read();
  let currentEmail = "different@example.test";
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://api.clerk.com/v1/users/" + subject);
    assert.equal(init.redirect, "error");
    return Response.json({
      id: subject,
      primary_email_address_id: "primary",
      email_addresses: [
        {
          id: "primary",
          email_address: currentEmail,
          verification: { status: "verified" },
        },
      ],
    });
  };
  assert.equal((await submit(valid)).status, 409);
  assert.equal((await db.run((ctx) => ctx.db.get(userId))).status, "active");
  currentEmail = email;
  const result = await submit(valid);
  assert.equal(result.status, 200);
  const { receipt } = await result.json();
  assert.equal((await submit(valid)).status, 409);
  assert.equal(
    (await db.run((ctx) => ctx.db.get(userId))).status,
    "pending_deletion",
  );
  const history = await (
    await request({ op: "recentDeletions", session })
  ).json();
  assert.equal(history.length, 1);
  assert.equal(history[0].receipt, receipt);
  assert.ok(!JSON.stringify(history).includes(email));
  assert.ok(!JSON.stringify(history).includes(subject));
});

test("production account search lists every local identity, including repeated emails across pages, without returning private profile fields", async (t) => {
  const { db, request, code, configure, programId } = await gate(t);
  const live = "https://clerk.continua.sh";
  const origin = "https://continua.sh";
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  process.env.CLERK_JWT_ISSUER_DOMAIN = live;
  process.env.CLERK_SECRET_KEY = "sk_live_synthetic";
  configure(code);
  const email = "shared@college.example";
  const create = async (subject, role = "student", domain = live) =>
    db.run((ctx) =>
      ctx.db.insert("users", {
        email,
        role,
        status: "active",
        clerkUserId: subject,
        tokenIdentifier: domain + "|" + subject,
        createdAt: 5,
        updatedAt: 5,
      }),
    );
  const foreign = await create("user_Foreign", "student", issuer);
  const first = await create("user_First");
  await db.run((ctx) =>
    ctx.db.insert("students", {
      userId: first,
      schemaVersion: 3,
      revision: 1,
      contactConsent: true,
      firstName: "Amélie",
      lastName: "O’Neil",
      preferredFirstName: "Emmy",
      otherNames: [{ firstName: "Mary", lastName: "García" }],
      phone: "(202) 555-0123",
      dateOfBirth: "2000-02-03",
      mailing: {
        street: "100 Sample Lane",
        city: "Long Beach",
        state: "CA",
        zip: "90806",
      },
      physical: {
        street: "200 Example St",
        city: "Lakewood",
        state: "CA",
        zip: "90711",
      },
    }),
  );
  for (let i = 0; i < 13; i++) await create("user_Shared" + i);
  const last = await create("user_Last", "staff");
  await db.run((ctx) =>
    ctx.db.insert("programMemberships", {
      userId: last,
      programId,
      displayName: "River Smith",
      role: "program_director",
      updatedAt: 8,
    }),
  );
  const session = (await (await request({ op: "open", code }, origin)).json())
    .session;
  assert.ok(session);
  const op = "searchAccounts",
    args = { text: email, cursor: null };
  assert.equal((await request({ op, args }, origin)).status, 401);
  assert.equal((await request({ op, args, session })).status, 403);
  assert.equal(
    (
      await request(
        { op, args: { ...args, environment: "Development" }, session },
        origin,
      )
    ).status,
    400,
  );
  assert.equal(
    (await request({ op, args: { ...args, text: "  " }, session }, origin))
      .status,
    409,
  );
  async function search(text) {
    let cursor = null;
    const hits = [];
    do {
      const res = await request(
        { op, args: { text, cursor }, session },
        origin,
      );
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("cache-control"), "private, no-store");
      const page = await res.json();
      assert.equal(page.environment, "Production");
      hits.push(...page.rows);
      cursor = page.next;
    } while (cursor);
    return hits;
  }
  const matches = await search(" SHARED@COLLEGE.EXAMPLE ");
  assert.equal(matches.length, 15);
  assert.equal(new Set(matches.map((r) => r.userId)).size, 15);
  assert.equal(
    matches.some((r) => r.userId === foreign),
    false,
  );
  const student = matches.find((r) => r.userId === first);
  assert.equal(student.phoneLast4, "0123");
  assert.doesNotMatch(
    JSON.stringify(matches),
    /2000-02-03|100 Sample|Lakewood|user_First|tokenIdentifier|clerkUserId|555-0123|approval/,
  );
  for (const term of [
    "Amelie",
    "O'Neil, Amelie",
    "emmy oneil",
    "Garcia Mary",
    "2025550123",
    "+1 (202) 555-0123",
    "0123",
    "2000-02-03",
    "2/3/2000",
    "90806",
    "Lakewood",
    "100 Sample",
    "Long Beach",
    student.continuaId,
    "#" + student.ref,
  ]) {
    assert.deepEqual(
      (await search(term)).map((x) => x.userId),
      [first],
      term,
    );
  }
  assert.equal((await search("shared")).length, 15);
  assert.equal((await search("Emmy García")).length, 0);
  assert.deepEqual(
    (await search("river smith")).map((x) => x.userId),
    [last],
  );
  const read = async (userId) =>
    (
      await request(
        { op: "previewDeletion", args: { email, userId }, session },
        origin,
      )
    ).json();
  assert.equal(await read(foreign), null);
  assert.equal((await read(first)).shared, true);
  process.env.CLERK_JWT_ISSUER_DOMAIN = issuer;
  assert.equal((await request({ op, args, session }, origin)).status, 409);
});

test("same-email account review verifies the specific row, typed reference and current Clerk subject", async (t) => {
  const { db, request, code } = await gate(t);
  const email = "duplicate@college.example";
  const create = (id) =>
    db.run((ctx) =>
      ctx.db.insert("users", {
        email,
        role: "student",
        status: "active",
        tokenIdentifier: issuer + "|" + id,
        clerkUserId: id,
        createdAt: 1,
        updatedAt: 1,
      }),
    );
  const a = await create("user_One"),
    b = await create("user_Two");
  const { session } = await (await request({ op: "open", code })).json();
  const preview = async (userId) =>
    request({ op: "previewDeletion", session, args: { userId, email } });
  assert.equal((await preview()).status, 409);
  const selected = await (await preview(b)).json();
  assert.equal(selected.userId, b);
  const submit = (userId, confirmation) =>
    request({
      op: "confirmDeletion",
      session,
      code,
      args: {
        email,
        userId,
        approval: selected.approval,
        expires: selected.expires,
        confirmation,
      },
    });
  const phrase = "DELETE " + email + " #" + selected.reference;
  assert.equal((await submit(a, phrase)).status, 409);
  assert.equal((await submit(b, "DELETE " + email)).status, 409);
  assert.equal(
    (await submit(b, "DELETE " + email + " #" + a.slice(-8).toUpperCase()))
      .status,
    409,
  );
  globalThis.fetch = async (url) => {
    assert.equal(url, "https://api.clerk.com/v1/users/user_Two");
    return Response.json({
      id: "user_Two",
      primary_email_address_id: "verified",
      email_addresses: [
        {
          id: "verified",
          email_address: email,
          verification: { status: "verified" },
        },
      ],
    });
  };
  assert.equal((await submit(b, phrase)).status, 200);
  assert.equal((await db.run((ctx) => ctx.db.get(a))).status, "active");
  assert.equal(
    (await db.run((ctx) => ctx.db.get(b))).status,
    "pending_deletion",
  );
});

test("every admin tab round-trips, including session analytics and old bookmarks", async () => {
  const { adminHash, adminTab } = await import("../src/staff/adminRoute.ts");
  for (const tab of [
    "Overview",
    "Staff",
    "Accounts",
    "Provider cleanup",
    "Program rules",
    "Cohorts",
    "Info sessions",
    "Brand kit",
  ]) {
    assert.equal(adminTab(adminHash(tab)), tab);
  }
  assert.equal(adminTab("#activity"), "Overview");
  assert.equal(adminHash("Activity"), "#overview");
  assert.equal(adminHash("Accounts"), "#accounts");
  assert.equal(adminTab("#info-sessions/analytics"), "Info sessions");
  assert.equal(adminTab("#info-sessions-fake"), "Overview");
  assert.equal(adminTab(""), "Overview");
});

async function testerFixture(t) {
  const { db, request, code, programId } = await gate(t);
  const { session } = await (await request({ op: "open", code })).json();
  const email = "tester@college.example";
  const create = (id, role = "student", domain = issuer) =>
    db.run((ctx) =>
      ctx.db.insert("users", {
        email,
        role,
        status: "active",
        tokenIdentifier: domain + "|" + id,
        clerkUserId: id,
        createdAt: 1,
        updatedAt: 1,
      }),
    );
  const userId = await create("user_Tester");
  const studentId = await db.run((ctx) =>
    ctx.db.insert("students", {
      userId,
      schemaVersion: 3,
      revision: 8,
      contactConsent: true,
      firstName: "Taylor",
      completedAt: 1,
    }),
  );
  const change = (enabled, version, id = userId, auth = code) =>
    request({
      op: "setTester",
      args: { userId: id, email, enabled, version },
      session,
      code: auth,
    });
  const review = async (id = userId) => {
    const result = await request({
      op: "previewDeletion",
      session,
      args: { email, userId: id },
    });
    assert.equal(result.status, 200);
    const { approval, expires, reference } = await result.json();
    return {
      email,
      userId: id,
      approval,
      expires,
      confirmation: "RESET #" + reference,
    };
  };
  const reset = (args, auth = code) =>
    request({ op: "resetTestAccount", args, code: auth, session });
  const rows = (name) => db.run((ctx) => ctx.db.query(name).collect());
  const get = (id) => db.run((ctx) => ctx.db.get(id));
  const verify = async (url, init) => {
    assert.equal(url, "https://api.clerk.com/v1/users/user_Tester");
    assert.notEqual(init.method, "DELETE");
    return Response.json({
      id: "user_Tester",
      primary_email_address_id: "primary",
      email_addresses: [
        {
          id: "primary",
          email_address: email,
          verification: { status: "verified" },
        },
      ],
    });
  };
  globalThis.fetch = verify;
  return {
    db,
    request,
    session,
    code,
    programId,
    email,
    userId,
    studentId,
    review,
    change,
    reset,
    rows,
    create,
    get,
    verify,
  };
}

test("Testers only lists local staff and students by identity and refreshes after grant and removal", async (t) => {
  const { db, request, session, email, userId, create, change, programId } =
    await testerFixture(t);
  const op = "searchAccounts";
  const args = { text: "", cursor: null, testersOnly: true };
  const query = async (text = "") => {
    const res = await request({ op, session, args: { ...args, text } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "private, no-store");
    return (await res.json()).rows;
  };
  assert.equal((await request({ op, args })).status, 401);
  assert.equal(
    (await request({ op, session, args: { ...args, testersOnly: false } }))
      .status,
    409,
  );
  assert.equal(
    (await request({ op, session, args: { ...args, text: "a" } })).status,
    409,
  );
  assert.equal(
    (await (await request({ op: "directory", session })).json())
      .testerFilterAvailable,
    true,
  );
  assert.deepEqual(await query(), []);
  const foreign = await create(
    "user_ForeignTest",
    "student",
    "https://other.example",
  );
  await db.run((ctx) => ctx.db.patch(foreign, { tester: true }));
  const staff = await create("user_TesterStaff", "staff");
  await db.run((ctx) =>
    ctx.db.insert("programMemberships", {
      userId: staff,
      role: "counselor",
      programId,
      displayName: "Test Counselor",
      updatedAt: 1,
    }),
  );
  await create("user_Ordinary");
  assert.equal((await change(true, 0)).status, 200);
  assert.equal((await change(true, 0, staff)).status, 200);
  const expected = [userId, staff].sort();
  for (const term of ["", "  ", email.toUpperCase(), "college.example"]) {
    const results = await query(term);
    assert.deepEqual(results.map((r) => r.userId).sort(), expected);
    assert.ok(results.every((r) => r.tester));
    assert.doesNotMatch(
      JSON.stringify(results),
      /tokenIdentifier|clerkUserId|user_Tester|approval/,
    );
  }
  assert.deepEqual(
    (await query("taylor")).map((r) => r.userId),
    [userId],
  );
  assert.deepEqual(
    (await query("counselor")).map((r) => r.userId),
    [staff],
  );
  assert.equal((await change(false, 1)).status, 200);
  assert.deepEqual(
    (await query()).map((r) => r.userId),
    [staff],
  );
  assert.deepEqual(await query("taylor"), []);
  assert.equal((await change(false, 1, staff)).status, 200);
  assert.deepEqual(await query(), []);
  assert.equal(
    (
      await (
        await request({ op, session, args: { text: email, cursor: null } })
      ).json()
    ).rows.length,
    3,
  );
});

test("the Tester list paginates over flagged identities even when email or profile details are missing", async (t) => {
  const { db, request, session, create, email } = await testerFixture(t);
  const ids = [];
  for (let i = 0; i < 14; i++) {
    const id = await create("user_Sample" + i);
    await db.run((ctx) =>
      ctx.db.patch(id, { tester: true, email: i === 0 ? undefined : email }),
    );
    ids.push(id);
  }
  for (const text of ["", email]) {
    const found = [];
    let cursor = null,
      pages = 0;
    do {
      const res = await request({
        op: "searchAccounts",
        session,
        args: { text, cursor, testersOnly: true },
      });
      assert.equal(res.status, 200);
      const page = await res.json();
      pages++;
      assert.ok(page.rows.length <= 12);
      found.push(...page.rows.map((r) => r.userId));
      cursor = page.next;
    } while (cursor);
    assert.ok(pages > 1);
    assert.deepEqual(found.sort(), ids.slice(text ? 1 : 0).sort());
  }
  await request({ op: "lock", session });
  assert.equal(
    (
      await request({
        op: "searchAccounts",
        session,
        args: { text: "", cursor: null, testersOnly: true },
      })
    ).status,
    401,
  );
});

test("Tester reset reuses a verified login and atomically removes only the selected profile's private data", async (t) => {
  const {
    db,
    request,
    session,
    code,
    userId,
    studentId,
    email,
    programId,
    review,
    change,
    reset,
    rows,
    create,
    get,
  } = await testerFixture(t);
  const other = await create("user_Other");
  const store = await db.run(async (ctx) => {
    const second = await ctx.db.insert("students", {
      userId: other,
      revision: 1,
      contactConsent: false,
      schemaVersion: 3,
    });
    const pdf = () =>
      ctx.storage.store(new Blob(["test"], { type: "application/pdf" }));
    const own = await pdf(),
      shared = await pdf();
    const file = (storageId) => ({
      storageId,
      name: "test.pdf",
      size: 4,
      uploadedAt: 1,
    });
    await ctx.db.insert("teasTranscripts", { studentId, file: file(own) });
    await ctx.db.insert("transcripts", {
      studentId,
      school: "Test",
      file: file(shared),
    });
    await ctx.db.insert("transcripts", {
      studentId: second,
      school: "Other",
      file: file(shared),
    });
    await ctx.db.insert("applicationProgress", {
      studentId,
      programId,
      cohort: "test",
      status: "Draft",
      step: 1,
      revision: 0,
    });
    await ctx.db.insert("programAttendance", {
      studentId,
      programId,
      attendedOn: "2026-12-01",
    });
    await ctx.db.insert("recordShares", {
      studentId,
      programId,
      pathway: "example",
      sharedAt: 1,
    });
    await ctx.db.insert("studentEmails", {
      studentId,
      kind: "reminder",
      channel: "preview",
      status: "pending",
      attempts: 0,
      dueAt: 1000,
    });
    return { own, shared, second };
  });
  assert.equal(
    (await request({ op: "resetTestAccount", code, args: await review() }))
      .status,
    401,
  );
  assert.equal((await reset(await review())).status, 409);
  assert.equal((await change(true, 0, userId, "")).status, 403);
  assert.equal((await change(true, 0)).status, 200);
  assert.equal((await change(true, 0)).status, 409);
  const result = await (
    await request({
      op: "searchAccounts",
      session,
      args: { text: email, cursor: null },
    })
  ).json();
  assert.deepEqual(
    result.rows.filter((r) => r.tester).map((r) => r.userId),
    [userId],
  );
  const counts = () =>
    db.query(internal.metrics.studentPage, {
      cursor: null,
      since: 0,
      asOf: Date.now() + 10000,
    });
  assert.equal((await counts()).result.total, 1);
  await db.mutation(internal.metrics.record, {
    studentId,
    student: "test",
    process: "school",
    pages: 2,
    failed: false,
    cleanupFailed: false,
    duration: 40,
  });
  const approved = await review();
  assert.equal((await reset(approved, "")).status, 403);
  assert.equal(
    (await reset({ ...approved, confirmation: "RESET" })).status,
    409,
  );
  assert.equal((await reset({ ...approved, userId: other })).status, 409);
  assert.equal((await reset(approved)).status, 200);
  assert.equal((await reset(approved)).status, 409);
  assert.equal(await get(studentId), null);
  assert.equal((await get(userId)).clerkUserId, "user_Tester");
  assert.equal((await get(userId)).tester, true);
  assert.equal((await get(other)).tester, undefined);
  const fresh = (await rows("students")).find((x) => x.userId === userId);
  assert.equal(fresh.currentStep, "personal-information");
  assert.equal(fresh.revision, 9);
  assert.equal(fresh.contactConsent, false);
  assert.equal(fresh.firstName, undefined);
  for (const table of [
    "teasTranscripts",
    "applicationProgress",
    "recordShares",
    "studentEmails",
    "programAttendance",
    "deletionRequests",
  ])
    assert.equal((await rows(table)).length, 0, table);
  assert.deepEqual(
    (await rows("transcripts")).map((x) => x.studentId),
    [store.second],
  );
  assert.equal(
    await db.run((ctx) => ctx.db.system.get("_storage", store.own)),
    null,
  );
  assert.ok(await db.run((ctx) => ctx.db.system.get("_storage", store.shared)));
  assert.equal((await change(false, 2)).status, 200);
  assert.equal((await counts()).result.total, 2);
  const usage = await db.query(internal.metrics.usage, {
    since: 0,
    asOf: Date.now() + 10000,
  });
  assert.equal(usage.total.runs, 0);
  assert.equal(usage.testing.usd, 0.02);
  const events = await rows("testerEvents");
  assert.deepEqual(
    events.map((e) => e.action),
    ["grant", "reset", "revoke"],
  );
  for (const value of [email, code, session, userId, "user_Tester"])
    assert.ok(!JSON.stringify(events).includes(value));
});

test("Tester status respects deployment, live staff roles and inactive identities. Missing users never appear as blocked staff", async (t) => {
  const { db, change, create, review, reset, get, programId } =
    await testerFixture(t);
  const foreign = await create(
    "user_Foreign",
    "student",
    "https://other.example",
  );
  assert.equal((await change(true, 0, foreign)).status, 409);
  const staff = await create("user_Staff", "staff");
  const membership = await db.run((ctx) =>
    ctx.db.insert("programMemberships", {
      userId: staff,
      programId,
      displayName: "Staff example",
      role: "counselor",
      updatedAt: 10,
    }),
  );
  const directory = () => db.query(internal.admin.directory, {});
  assert.equal((await change(true, 0, staff)).status, 200);
  assert.equal((await get(staff)).role, "staff");
  assert.equal((await get(membership)).role, "counselor");
  assert.equal((await reset(await review(staff))).status, 409);
  await db.run((ctx) => ctx.db.patch(staff, { status: "suspended" }));
  assert.equal((await change(false, 1, staff)).status, 409);
  assert.equal((await directory()).rows[0].state, "blocked");
  await db.run((ctx) => ctx.db.delete(staff));
  assert.equal((await directory()).rows.length, 0);
  assert.equal((await directory()).missingStaffLinks, 1);
  assert.ok(await get(membership));
  assert.equal(
    (await db.query(internal.staff.ownerBoard, { programId })).members.length,
    0,
  );
});

test("Tester reset refuses stale reviews, holds, changed Clerk identity and submitted applications", async (t) => {
  const {
    db,
    userId,
    studentId,
    programId,
    review,
    change,
    reset,
    get,
    verify,
  } = await testerFixture(t);
  assert.equal((await change(true, 0)).status, 200);
  const approval = await review();
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal((await reset(approval)).status, 409);
  globalThis.fetch = verify;
  await db.run((ctx) => ctx.db.patch(studentId, { revision: 12 }));
  assert.equal((await reset(approval)).status, 409);
  await db.run((ctx) => ctx.db.patch(userId, { deletionHold: true }));
  assert.equal((await reset(await review())).status, 409);
  await db.run(async (ctx) => {
    await ctx.db.patch(userId, { deletionHold: undefined });
    await ctx.db.insert("applicationProgress", {
      studentId,
      programId,
      cohort: "test",
      status: "Submitted",
      submittedAt: 10,
      step: 1,
      revision: 0,
    });
  });
  assert.equal((await reset(await review())).status, 409);
  assert.equal((await get(studentId)).firstName, "Taylor");
});

test("PDF health is session-only and shows the first passing check after an incident", async (t) => {
  const { db, request, code } = await gate(t);
  const op = "pdfUploadHealth";
  assert.equal((await request({ op })).status, 401);
  const { session } = await (await request({ op: "open", code })).json();
  async function status() {
    const response = await request({ op, session });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    return response.json();
  }
  assert.deepEqual(Object.keys(await status()), ["asOf"]);
  const record = (startedAt, failed = []) =>
    db.mutation(internal.pdfMonitor.record, { startedAt, failed });
  await record(1);
  const pass = await status();
  assert.equal(pass.checkedAt, pass.lastPassedAt);
  await record(2, ["pdfJs"]);
  const first = await status();
  await record(3, ["pdfJs", "fallback"]);
  await record(2);
  const latest = await status();
  assert.equal(latest.incident.since, first.incident.since);
  assert.equal(latest.lastPassedAt, pass.lastPassedAt);
  assert.equal(latest.incident.count, 2);
  assert.deepEqual(latest.incident.failed, ["pdfJs", "fallback"]);
  assert.equal(latest.incident.recoveredAt, undefined);
  await record(4);
  const recovered = await status();
  assert.equal(recovered.incident.recoveredAt, recovered.checkedAt);
  await record(5);
  assert.deepEqual((await status()).incident, recovered.incident);
  await record(6, ["onePage"]);
  assert.equal((await status()).incident.count, 1);
  await assert.rejects(record(7, ["private error"]));
  assert.equal(
    (await db.run((ctx) => ctx.db.query("pdfUploadStatus").collect())).length,
    1,
  );
  await request({ op: "lock", session });
  assert.equal((await request({ op, session })).status, 401);
});
