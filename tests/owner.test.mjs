import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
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
    STAFF_EMAIL_FROM: "no-reply@continua.example",
    RESEND_API_KEY: "re_test_stub",
    STAFF_EMAIL_TEST_TO: invitee.email,
    CONTINUA_OWNER_CLERK_ID: "user_Owner",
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
      "admin",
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
  const owner = as("user_Owner", { email: "owner@continua.example" });
  const programId = await owner.mutation(api.admin.setupPilot, {});
  const directory = await owner.query(api.admin.directory, {});
  const pathwayIds = directory.programs.map((p) => p.id);
  const fields = { ...invitee, programId, pathwayIds };
  const staff = as("user_Staff");
  const get = () => owner.query(api.admin.directory, {});
  const send = (a = fields) => owner.action(api.admin.invite, a);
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

test("only the configured verified owner can see staff or grant access, with no automatic applicant access", async (t) => {
  const { db, owner, as, programId, get, fields, mock } = await setup(t);
  assert.deepEqual(await owner.query(api.portals.session, {}), {
    kind: "owner",
  });
  assert.equal((await get()).programs[0].id, programId);
  await assert.rejects(
    owner.query(api.staff.pool, {
      programId,
      paginationOpts: { numItems: 5, cursor: null },
    }),
    /Program access/,
  );
  for (const actor of [
    db,
    as("user_Unknown", { role: "owner", email: "owner@continua.example" }),
    as("user_Owner", { emailVerified: false }),
    as("user_Owner", { issuer: "https://wrong.example" }),
  ]) {
    await assert.rejects(actor.query(api.admin.directory, {}));
    await assert.rejects(actor.action(api.admin.invite, fields));
    await assert.rejects(actor.mutation(api.admin.setupPilot, {}));
  }
  assert.equal(mock.posted.length, 0);
  delete process.env.CONTINUA_OWNER_CLERK_ID;
  await assert.rejects(get());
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
  await assert.rejects(staff.query(api.admin.directory, {}));
  await assert.rejects(staff.mutation(api.users.ensure, {}));
  await assert.rejects(owner.action(api.admin.cancel, { id: row.id }));
  await assert.rejects(send(), /Already on staff/);
});

test("revocation takes effect before delivery provider cancellation and remains retryable", async (t) => {
  const { mock, send, owner, get, accept, staff } = await setup(t);
  await send();
  const { id } = (await get()).rows[0];
  mock.failRevoke = true;
  await assert.rejects(staff.action(api.admin.cancel, { id }));
  assert.equal(await owner.action(api.admin.cancel, { id }), false);
  assert.equal((await get()).rows[0].revocationPending, true);
  assert.equal(await accept(), false);
  mock.failRevoke = false;
  assert.equal(await owner.action(api.admin.cancel, { id }), true);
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
  const { owner, staff, programId, db, send, get, accept } = await setup(t);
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
    client.mutation(api.admin.manage, {
      id,
      revision: version,
      operation,
      programId: program,
      role: "program_director",
    });
  await assert.rejects(manage("add", revision, second, staff));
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
  await owner.mutation(api.staff.saveRules, sample);
  await owner.mutation(api.staff.confirmRules, {
    programId: second,
    revision: 1,
  });
  await manage("add", revision, second);
  await assert.rejects(manage("add", revision, second));
  await manage("role", revision);
  await assert.rejects(manage("pause", revision), /changed/);
  await manage("pause", revision + 1);
  await assert.rejects(staff.query(api.staff.board, { programId }));
  assert.ok(await staff.query(api.staff.board, { programId: second }));
  assert.equal(
    (await staff.query(api.portals.session, {})).workspaces.length,
    1,
  );
  await manage("resume", revision + 2);
  assert.equal(
    (await staff.query(api.portals.workspace, { programId })).role,
    "program_director",
  );
  const events = (await owner.query(api.staff.board, { programId })).events;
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
  const { rules } = await owner.query(api.staff.board, { programId });
  assert.equal(rules.criteria.length, 11);
  assert.equal(rules.requirements.length, 15);
  const args = { programId, revision: rules.revision };
  await assert.rejects(staff.mutation(api.staff.confirmRules, args));
  await owner.mutation(api.staff.confirmRules, args);
  await owner.mutation(api.staff.saveRules, {
    ...args,
    requirements: rules.requirements,
    criteria: rules.criteria.slice(0, 2),
  });
  await assert.rejects(owner.mutation(api.staff.confirmRules, args), /changed/);
  const settings = { ...seed(0).cohorts[0].settings };
  await owner.mutation(api.staff.saveCohort, {
    settings,
    revision: 0,
    ruleRevision: rules.revision,
    programId,
  });
  const edited = await read();
  assert.equal(edited.rules.criteria.length, 11);
  assert.equal(edited.rules.library.length, 0);
  assert.equal(
    (await owner.query(api.staff.board, { programId })).rules.criteria.length,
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
  assert.equal(await owner.mutation(api.admin.setupPilot, {}), programId);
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
    owner.mutation(api.admin.manage, {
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
  assert.deepEqual(await owner.query(api.portals.session, {}), {
    kind: "owner",
    ownStudentProfile: true,
  });
  assert.deepEqual(await owner.query(api.users.me, {}), { createdAt: 1 });
  await assert.rejects(
    as("user_Different", { email }).query(api.admin.directory, {}),
  );
  process.env.STAFF_EMAIL_TEST_TO = email;
  await assert.rejects(send({ ...fields, email }), /separate work address/);
  assert.equal(mock.posted.length, 0);
  assert.equal((await db.run((ctx) => ctx.db.get(id))).role, "student");
  await db.run((ctx) => ctx.db.patch(id, { status: "suspended" }));
  await assert.rejects(owner.query(api.admin.directory, {}));
});

test("development setup checks the actual verified Clerk subject and refuses other deployments without sending", async (t) => {
  const { db } = await setup(t);
  const check = () => db.action(internal.admin.developmentStatus, {});
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(url, "https://api.clerk.com/v1/users/user_Owner");
    assert.equal(options.headers.Authorization, "Bearer sk_test_stub");
    return Response.json({
      id: "user_Owner",
      primary_email_address_id: "email_primary",
      email_addresses: [
        {
          id: "email_primary",
          email_address: "owner@continua.example",
          verification: { status: "verified" },
        },
      ],
    });
  };
  assert.deepEqual(await check(), {
    ownerVerified: true,
    mailConfigured: true,
  });
  process.env.STAFF_EMAIL_TEST_TO = "owner@continua.example";
  await assert.rejects(check(), /separate address/);
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  await assert.rejects(check(), /Only available/);
  assert.equal(calls, 2);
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
  assert.equal(await owner.action(api.admin.cancel, { id: row.id }), true);
  assert.equal((await get()).rows[0].revocationPending, false);
  assert.equal(mock.revokes, 2);
  assert.equal(mock.mail.length, 1);
});

test("cancelling during provider creation blocks access and allows provider cancellation to be retried", async (t) => {
  const { owner, db, fields, get } = await setup(t);
  const { id } = await owner.mutation(internal.admin.reserve, fields);
  await owner.action(api.admin.cancel, { id });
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
  assert.equal(await owner.action(api.admin.cancel, { id }), true);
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
  await owner.mutation(api.staff.saveCohort, {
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
  await assert.rejects(owner.mutation(api.staff.saveRules, draft), /changed/);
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
  await owner.mutation(api.staff.saveCohort, {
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
  await owner.mutation(api.admin.manage, {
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
  globalThis.fetch = async (url, opts) => {
    assert.equal(url, "https://api.clerk.com/v1/users/user_Owner");
    assert.equal(opts.headers.Authorization, "Bearer sk_live_synthetic");
    return Response.json({
      id: "user_Owner",
      primary_email_address_id: "primary",
      email_addresses: [
        {
          id: "primary",
          email_address: "owner@college.example",
          verification: { status: "verified" },
        },
      ],
    });
  };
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
