import { test } from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import { Webhook } from "svix";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import { readerCode } from "../convex/metricSummary.ts";
import {
  audit,
  auditPage,
  relationships,
  independent,
} from "../scripts/account-audit.mjs";
import { revokeGrant } from "../convex/poolInterests.ts";
import { remember } from "../convex/providerCleanup.ts";
import { releaseUpload } from "../convex/fileRelease.ts";

const issuer = "https://known-platypus-9562.clerk.accounts.dev",
  deployment = "https://abundant-crocodile-963.convex.cloud";
const instance = "ins_synthetic",
  subject = "user_Fictional",
  email = "test@example.test";
const secret = "whsec_" + btoa("fictional-signature-key-for-tests");
const clock = 1800000000000;
const register = (clerkUserId = subject) => ({
  clerkUserId,
  email,
  created: clock,
  updated: clock,
  signedIn: clock,
});
function setup(t) {
  const env = {
    CLERK_JWT_ISSUER_DOMAIN: issuer,
    CONVEX_CLOUD_URL: deployment,
    CLERK_SECRET_KEY: "sk_test_fake",
    CLERK_INSTANCE_ID: instance,
    CLERK_WEBHOOK_SIGNING_SECRET: secret,
    REDUCTO_API_KEY: "synthetic",
    STUDENT_EMAIL_MODE: "off",
  };
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: clock });
  const before = { ...process.env },
    network = globalThis.fetch;
  Object.assign(process.env, env);
  globalThis.fetch = async () => {
    throw Error("No live service access");
  };
  t.after(() => {
    for (const k in env)
      if (before[k] === undefined) delete process.env[k];
      else process.env[k] = before[k];
    globalThis.fetch = network;
  });
  const db = convexTest(
    schema,
    Object.fromEntries(
      [
        "accountDeletion",
        "providerTasks",
        "providerCleanup",
        "http",
        "users",
        "portals",
        "students",
        "applications",
        "clerkSync",
        "mail",
        "onboarding",
        "metrics",
        "staff",
        "admin",
        "_generated/server.js",
      ].map((f) => {
        const path = "../convex/" + f + (f.endsWith(".js") ? "" : ".ts");
        return [path, () => import(path)];
      }),
    ),
  );
  const auth = (id = subject) =>
    db.withIdentity({ subject: id, issuer, email, emailVerified: true });
  const rows = (table) => db.run((ctx) => ctx.db.query(table).collect());
  const scan = () => {
    t.mock.timers.tick(100);
    return audit((input) => db.run((ctx) => auditPage(ctx, input)));
  };
  const drain = () =>
    db.finishAllScheduledFunctions(() => t.mock.timers.tick(10), 300);
  const deleted = (id = subject) =>
    db.mutation(internal.accountDeletion.clerkDeleted, {
      instance,
      subject: id,
    });
  async function create() {
    await db.mutation(internal.clerkSync.provisionMissing, {
      records: [register()],
    });
    const s = (await rows("students"))[0];
    return { studentId: s._id, userId: s.userId };
  }
  return { db, auth, rows, scan, drain, deleted, create };
}
async function school(ctx, studentId) {
  const institutionId = await ctx.db.insert("institutions", {
    active: true,
    code: "sample",
    name: "Example",
  });
  const programId = await ctx.db.insert("programs", {
    institutionId,
    active: true,
    code: "adn",
    name: "ADN",
  });
  const staffId = await ctx.db.insert("users", {
    tokenIdentifier: issuer + "|user_Staff",
    clerkUserId: "user_Staff",
    email: "staff@example.test",
    role: "staff",
    status: "active",
    createdAt: clock,
    updatedAt: clock,
  });
  const member = await ctx.db.insert("programMemberships", {
    programId,
    userId: staffId,
    role: "program_director",
    displayName: "Fictional reviewer",
    updatedAt: clock,
  });
  const share = await ctx.db.insert("recordShares", {
    studentId,
    programId,
    pathway: "sample:adn",
    sharedAt: clock,
  });
  await ctx.db.insert("applicantReviews", {
    share,
    member,
    reviewer: "Fictional reviewer",
    role: "program_director",
    row: "synthetic",
    cohort: "Fall",
    revision: 1,
    version: "1",
    science: [],
    relevant: [],
    included: [],
    values: [],
    at: clock,
  });
  await ctx.db.insert("applicantDownloads", {
    shareId: share,
    member,
    key: "test",
    at: clock,
  });
  return { institutionId, programId, member, share, staffId };
}
const file = (storageId) => ({
  storageId,
  name: "fictional.pdf",
  uploadedAt: clock,
  size: 4,
});
const pdf = (ctx) =>
  ctx.storage.store(new Blob(["test"], { type: "application/pdf" }));
test("read-only audit covers schema, detects missing parents and objects, counts each stored byte once and leaks no join keys", async (t) => {
  const { db, scan, create } = setup(t);
  assert.deepEqual(
    Object.keys(schema.tables).sort(),
    [
      ...Object.keys(relationships).filter((x) => x !== "_storage"),
      ...independent,
    ].sort(),
  );
  const { studentId, userId } = await create();
  await db.run(async (ctx) => {
    const stored = await pdf(ctx),
      missing = await pdf(ctx);
    await pdf(ctx);
    await ctx.db.insert("teasTranscripts", { studentId, file: file(stored) });
    await ctx.db.insert("supplementalDocuments", {
      studentId,
      label: "test",
      file: file(stored),
    });
    await ctx.db.insert("transcripts", {
      studentId,
      school: "test",
      file: file(missing),
    });
    await ctx.storage.delete(missing);
    await ctx.db.delete(userId);
  });
  const before = await db.run((ctx) => ctx.db.query("students").collect());
  const report = await scan();
  assert.equal(report.inventory.objects, 2);
  assert.equal(report.inventory.bytes, 8);
  assert.equal(report.inventory.unreferencedBytes, 4);
  assert.equal(report.inventory.missingFiles, 1);
  assert.equal(report.inventory.sharedObjects, 1);
  assert.equal(report.inventory.detachedOnly, 1);
  assert.equal(report.issues["students.userId"].count, 1);
  for (const value of [
    studentId,
    userId,
    email,
    subject,
    "fictional.pdf",
    "salt",
  ])
    assert.ok(!JSON.stringify(report).includes(value));
  assert.deepEqual(
    before,
    await db.run((ctx) => ctx.db.query("students").collect()),
  );
  assert.deepEqual((await scan()).issues, report.issues);
});

test("a verified Clerk deletion removes private rows, every visit, drafts and revoked-grant history without affecting other accounts", async (t) => {
  const { db, auth, rows, scan, create, drain, deleted } = setup(t);
  const { studentId, userId } = await create();
  const { privatePdf, shared, other } = await db.run(async (ctx) => {
    const { programId, share } = await school(ctx, studentId);
    await revokeGrant(ctx, await ctx.db.get(share));
    const other = await ctx.db.insert("students", {
      userId: await ctx.db.insert("users", {
        tokenIdentifier: issuer + "|user_Other",
        clerkUserId: "user_Other",
        role: "student",
        status: "active",
        createdAt: clock,
        updatedAt: clock,
      }),
      contactConsent: false,
      schemaVersion: 3,
      revision: 0,
    });
    const privatePdf = await pdf(ctx),
      shared = await pdf(ctx);
    await ctx.db.insert("teasTranscripts", {
      studentId,
      file: file(privatePdf),
    });
    await ctx.db.insert("supplementalDocuments", {
      studentId,
      file: file(shared),
      label: "other",
    });
    await ctx.db.insert("transcripts", {
      studentId,
      school: "Test",
      file: file(privatePdf),
    });
    await ctx.db.insert("courseSyllabi", {
      studentId,
      school: "Test",
      term: "Fall",
      code: "101",
      storageId: await pdf(ctx),
      size: 4,
      anchor: "test",
      uploadedAt: clock,
      consentAt: clock,
    });
    await ctx.db.insert("transcripts", {
      studentId: other,
      school: "Test",
      file: file(shared),
    });
    const progressId = await ctx.db.insert("applicationProgress", {
      studentId,
      programId,
      status: "Draft",
      step: 0,
      revision: 1,
      cohort: "Fall",
    });
    await ctx.db.insert("applicationAcademics", {
      progressId,
      snapshot: "private",
    });
    await ctx.db.insert("applicationFiles", {
      progressId,
      storageId: privatePdf,
      file: file(privatePdf),
      key: "one",
      hash: "test",
    });
    const manualId = await ctx.db.insert("recordCourses", {
      studentId,
      school: "Test",
      course: {
        collegeId: "1",
        code: "101",
        units: 1,
        grade: "B",
        unitSystem: "semester",
        term: "Fall",
        status: "Completed",
        title: "Test",
        lab: "Online",
      },
      updatedAt: clock,
    });
    for (let i = 0; i < 21; i++)
      await ctx.db.insert("recordHistory", {
        studentId,
        actorId: userId,
        source: { manualId },
        at: clock,
        action: "Added",
        before: {},
        after: {},
      });
    const sessionId = await ctx.db.insert("infoSessions", {
      programId,
      details: {
        date: "2026-01-01",
        start: "10:00",
        end: "11:00",
        mode: "Online",
        place: "",
        link: "",
      },
      startsAt: clock,
      endsAt: clock,
      revision: 0,
      closed: true,
    });
    for (let i = 0; i < 12; i++)
      await ctx.db.insert("programAttendance", {
        studentId,
        sessionId,
        manual: i % 2 === 0,
        programId,
        attendedOn: "2026-02-01",
      });
    await ctx.db.insert("collegeInterests", {
      studentId,
      schoolCode: "sample",
      listed: true,
    });
    await ctx.db.insert("studentEmails", {
      studentId,
      kind: "welcome",
      channel: "preview",
      status: "pending",
      dueAt: clock,
      attempts: 0,
    });
    await ctx.db.insert("readerUsage", {
      student: await readerCode(studentId),
      process: "school",
      at: clock,
      historical: true,
      pages: 3,
    });
    return { privatePdf, shared, other };
  });
  assert.deepEqual((await scan()).issues, {});
  const id = await deleted();
  assert.equal(await deleted(), id);
  assert.equal((await auth().query(api.portals.session, {})).kind, "blocked");
  await assert.rejects(auth().mutation(api.students.ensure, {}));
  assert.equal(
    await db.mutation(internal.clerkSync.applyVerified, {
      records: [
        {
          clerkUserId: subject,
          email: "new@example.test",
          updated: clock + 1,
          signedIn: clock,
        },
      ],
    }),
    0,
  );
  await drain();
  assert.equal(
    (await db.query(internal.accountDeletion.status, { id })).state,
    "closed",
  );
  for (const name of [
    "recordHistory",
    "recordCourses",
    "recordShares",
    "revokedGrants",
    "applicantReviews",
    "applicantDownloads",
    "courseSyllabi",
    "teasTranscripts",
    "supplementalDocuments",
    "studentEmails",
    "applicationFiles",
    "applicationAcademics",
    "applicationProgress",
    "programAttendance",
    "collegeInterests",
  ])
    assert.deepEqual(await rows(name), [], name);
  assert.equal((await rows("students"))[0]._id, other);
  assert.equal((await rows("infoSessions")).length, 1);
  assert.equal(
    (await db.query(internal.accountDeletion.status, { id })).legacyReader,
    true,
  );
  assert.equal((await rows("readerUsage"))[0].student, "");
  assert.equal((await rows("readerUsage"))[0].pages, 3);
  assert.equal(await db.run((ctx) => ctx.storage.get(privatePdf)), null);
  assert.equal(
    (await db.run((ctx) => ctx.db.system.get("_storage", shared))).size,
    4,
  );
  assert.deepEqual((await scan()).issues, {});
  assert.equal(await deleted(), id);
  assert.equal(
    await db.mutation(internal.clerkSync.provisionMissing, {
      records: [register(), register("user_New")],
    }),
    1,
  );
  assert.equal((await auth().query(api.portals.session, {})).kind, "blocked");
  assert.notEqual(
    (await auth("user_New").query(api.students.me, {})).id,
    studentId,
  );
});

test("signature, timestamp, deployment and instance are mandatory, including deletion before provisioning", async (t) => {
  const { db, rows } = setup(t);
  const webhook = new Webhook(secret);
  const send = (instance_id, signature, at = clock) => {
    const body = JSON.stringify({
      instance_id,
      type: "user.deleted",
      object: "event",
      data: { id: subject, deleted: true },
    });
    return db.fetch("/clerk/events", {
      method: "POST",
      body,
      headers: {
        "svix-id": "msg_test",
        "svix-timestamp": String(at / 1000),
        "svix-signature":
          signature ?? webhook.sign("msg_test", new Date(at), body),
      },
    });
  };
  assert.equal((await send(instance, "v1,invalid")).status, 400);
  assert.equal((await send(instance, undefined, clock - 600000)).status, 400);
  assert.equal((await send("ins_other")).status, 403);
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  assert.equal((await send(instance)).status, 503);
  process.env.CONVEX_CLOUD_URL = deployment;
  assert.equal((await rows("deletionRequests")).length, 0);
  assert.equal((await send(instance)).status, 204);
  assert.equal((await send(instance)).status, 204);
  assert.equal((await rows("deletionRequests")).length, 1);
  assert.equal(
    await db.mutation(internal.clerkSync.provisionMissing, {
      records: [register()],
    }),
    0,
  );
  assert.equal((await rows("users")).length, 0);
});

test("Clerk transient failure blocks access and protects data until a confirmed retry. Old generations become harmless", async (t) => {
  const { db, create, rows, auth, drain } = setup(t);
  const { userId } = await create();
  let attempts = 0;
  globalThis.fetch = async (url, opts) => {
    if (url === "https://api.clerk.com/v1/instance")
      return Response.json({ id: instance, environment_type: "development" });
    assert.equal(url, "https://api.clerk.com/v1/users/" + subject);
    assert.equal(opts.method, "DELETE");
    attempts++;
    return attempts === 1
      ? new Response(null, { status: 503 })
      : Response.json({ id: subject, deleted: true });
  };
  const args = { deployment, userId, clerkUserId: subject };
  for (const invalid of [
    { ...args, clerkUserId: "user_Other" },
    { ...args, deployment: "another" },
  ])
    await assert.rejects(
      db.mutation(internal.accountDeletion.request, invalid),
    );
  const id = await db.mutation(internal.accountDeletion.request, args);
  assert.equal(await db.mutation(internal.accountDeletion.request, args), id);
  await drain();
  assert.equal(attempts, 1);
  assert.equal(await auth().query(api.users.access, {}), "blocked");
  assert.equal((await rows("students")).length, 1);
  t.mock.timers.tick(61000);
  await db.mutation(internal.accountDeletion.sweep, {});
  await drain();
  assert.equal(attempts, 2);
  assert.equal((await rows("users")).length, 0);
  await db.mutation(internal.accountDeletion.batch, { id, generation: 1 });
  assert.equal((await rows("deletionRequests")).length, 1);
  t.mock.timers.tick(31 * 86400000);
  await db.mutation(internal.accountDeletion.sweep, {});
  await drain();
  assert.equal((await rows("deletionRequests")).length, 0);
});

test("an approved program can still retrieve signed evidence and the seat count is unchanged after closure", async (t) => {
  const { db, create, rows, deleted, drain, auth, scan } = setup(t);
  const { studentId } = await create();
  const { storageId, progressId, cohortId } = await db.run(async (ctx) => {
    const { programId, member } = await school(ctx, studentId);
    const storageId = await pdf(ctx);
    const settings = {
      name: "Fall",
      opens: "2027-02-01",
      closes: "2027-02-03",
      seats: 10,
      confirmBy: "",
      session: false,
      sessionDate: "",
      location: "",
    };
    const cohortId = await ctx.db.insert("programCohorts", {
      settings,
      programId,
      termKey: "fall",
      revision: 1,
      ruleRevision: 1,
      snapshot: "{}",
      held: 1,
      editor: member,
      updatedAt: clock,
    });
    const progressId = await ctx.db.insert("applicationProgress", {
      programId,
      studentId,
      status: "Seat confirmed",
      step: 5,
      revision: 1,
      cohort: "Fall",
      submittedAt: clock,
      offeredAt: clock,
    });
    await ctx.db.insert("applicationProgress", {
      programId,
      studentId,
      status: "Draft",
      step: 1,
      revision: 1,
      cohort: "Spring",
    });
    const packet = {
      program: "ADN",
      college: "Example",
      pathway: "sample:adn",
      cohort: "Fall",
      opens: settings.opens,
      closes: settings.closes,
      zone: "PT",
      deadlineRevision: 1,
      ruleRevision: 1,
      applicant: { name: "Synthetic applicant", email, phone: "", mailing: "" },
      form: { studentNumber: "", attendedOn: "", extras: [] },
      questions: [],
      responses: [],
      conditions: [],
      notices: [],
      score: null,
      files: [{ key: "one", name: "test", title: "file", uploadedAt: clock }],
    };
    await ctx.db.insert("applicationPackets", {
      progressId,
      programId,
      studentId,
      cohortId,
      signature: "Synthetic applicant",
      signedAt: clock,
      packet,
      attestation: "test",
      version: "1",
    });
    await ctx.db.insert("transcripts", {
      studentId,
      file: file(storageId),
      school: "Example",
    });
    await ctx.db.insert("applicationFiles", {
      progressId,
      key: "one",
      file: file(storageId),
      storageId,
      hash: (await ctx.db.system.get("_storage", storageId)).sha256,
    });
    await ctx.db.insert("applicantDownloads", {
      progressId,
      member,
      key: "one",
      at: clock,
    });
    await ctx.db.patch(studentId, {
      firstName: "Private",
      phone: "555",
      contactConsent: true,
    });
    return { storageId, progressId, cohortId };
  });
  const id = await deleted();
  await drain();
  const job = await db.query(internal.accountDeletion.status, { id });
  assert.equal(job.state, "closed");
  assert.equal(job.retained, true);
  const [anchor] = await rows("students");
  assert.equal(anchor.userId, null);
  assert.equal(anchor.firstName, undefined);
  assert.equal(anchor.phone, undefined);
  assert.equal((await rows("transcripts")).length, 0);
  assert.equal((await rows("applicationProgress")).length, 1);
  assert.equal((await rows("applicantDownloads")).length, 1);
  assert.equal((await db.run((ctx) => ctx.db.get(cohortId))).held, 1);
  assert.deepEqual((await scan()).issues, {});
  await assert.rejects(
    auth().query(api.applications.submitted, { progressId }),
  );
  const staff = auth("user_Staff");
  assert.equal(
    (
      await staff.query(api.applications.submitted, {
        progressId,
        asStaff: true,
      })
    ).signature,
    "Synthetic applicant",
  );
  assert.equal(
    (
      await staff.action(api.applications.download, {
        progressId,
        key: "one",
        asStaff: true,
      })
    ).byteLength,
    4,
  );
  await db.run(async (ctx) => {
    const row = await ctx.db.query("applicationFiles").unique();
    await ctx.db.delete(row._id);
    await releaseUpload(ctx, storageId);
    await releaseUpload(ctx, storageId);
  });
  assert.equal(
    await db.run((ctx) => ctx.db.system.get("_storage", storageId)),
    null,
  );
});

test("staff closure strips both memberships and accepted invitation, retains actor references and transfers checks", async (t) => {
  const { db, create, rows, deleted, drain, auth, scan } = setup(t);
  const { studentId } = await create();
  const { staffId, programId, other } = await db.run(async (ctx) => {
    const { member, programId, staffId, institutionId } = await school(
      ctx,
      studentId,
    );
    const other = await ctx.db.insert("programs", {
      institutionId,
      code: "B",
      name: "B",
      active: true,
    });
    await ctx.db.insert("programMemberships", {
      programId: other,
      role: "counselor",
      userId: staffId,
      displayName: "Private",
      updatedAt: clock,
    });
    await ctx.db.insert("staffInvitations", {
      programId,
      member,
      email: "staff@example.test",
      firstName: "Private",
      lastName: "Example",
      role: "program_director",
      state: "accepted",
      createdAt: clock,
      updatedAt: clock,
      expiresAt: clock + 1000,
    });
    await ctx.db.insert("staffEvents", {
      programId,
      member,
      actor: member,
      at: clock,
      action: "Added",
    });
    await ctx.db.insert("programChecks", {
      programId,
      owner: member,
      revision: 1,
      updatedAt: clock,
      reference: "",
      item: "sample",
      state: "open",
    });
    return { staffId, programId, other };
  });
  const staff = auth("user_Staff");
  await db.mutation(internal.portals.revoke, {
    userId: staffId,
    programId: other,
  });
  assert.equal(
    (await staff.query(api.portals.session, {})).workspaces.length,
    1,
  );
  await deleted("user_Staff");
  await assert.rejects(staff.query(api.portals.workspace, { programId }));
  await drain();
  assert.equal((await rows("students")).length, 1);
  assert.equal((await rows("staffEvents")).length, 2);
  assert.equal((await rows("staffInvitations")).length, 0);
  assert.equal((await rows("programChecks"))[0].owner, "owner");
  assert.equal((await rows("applicantReviews"))[0].reviewer, undefined);
  assert.ok(
    (await rows("programMemberships")).every(
      (m) => m.userId === null && m.paused && !m.displayName,
    ),
  );
  assert.equal(await db.run((ctx) => ctx.db.get(staffId)), null);
  await assert.rejects(
    db.mutation(internal.users.assignStaff, {
      programId,
      role: "counselor",
      clerkUserId: "user_Staff",
    }),
  );
  assert.deepEqual((await scan()).issues, {});
});

test("a recorded hold closes access but stops destructive processing until explicitly released", async (t) => {
  const { db, create, deleted, rows, drain, auth } = setup(t);
  const { userId } = await create();
  await db.mutation(internal.accountDeletion.setHold, {
    userId,
    clerkUserId: subject,
    deployment,
    held: true,
  });
  const id = await deleted();
  await drain();
  assert.equal(
    (await db.query(internal.accountDeletion.status, { id })).issue,
    "hold",
  );
  assert.equal(await auth().query(api.users.access, {}), "blocked");
  assert.equal((await rows("students")).length, 1);
  await db.mutation(internal.accountDeletion.setHold, {
    userId,
    clerkUserId: subject,
    deployment,
    held: false,
  });
  await db.mutation(internal.accountDeletion.retry, { id, deployment });
  await drain();
  assert.deepEqual(await rows("users"), []);
});

test("provider cleanup survives closure, keeps encrypted handles, retries uploads, polls jobs to 410 and escalates 422", async (t) => {
  const { db, create, rows, drain, deleted } = setup(t);
  const { studentId } = await create();
  await db.run((ctx) =>
    ctx.db.patch(studentId, {
      documentConsent: true,
      documentConsentAt: clock,
    }),
  );
  const reserve = (kind) =>
    db.mutation(internal.providerTasks.reserve, {
      studentId,
      consentAt: clock,
      kind,
    });
  const plan = async (kind, handle) => {
    const id = await reserve(kind);
    await remember(
      { runMutation: (fn, args) => db.mutation(fn, args) },
      id,
      kind,
      handle,
    );
    return id;
  };
  const job = await plan("job", "job-sample");
  const upload = await plan("upload", "reducto://test-source");
  const rejected = await plan("upload", "reducto://denied.pdf");
  const unknown = await reserve("upload");
  const sealed = JSON.stringify(await rows("deletionTasks"));
  for (const raw of [
    "reducto://",
    "job-sample",
    "test-source",
    studentId,
    subject,
    email,
  ])
    assert.ok(!sealed.includes(raw));
  const id = await deleted();
  await assert.rejects(reserve("upload"));
  await drain();
  const state = () => db.query(internal.accountDeletion.status, { id });
  assert.equal((await state()).state, "closed");
  assert.equal((await state()).vendor, "unresolved");
  let uploads = 0,
    polls = 0;
  globalThis.fetch = async (url, opts) => {
    assert.equal(opts.redirect, "error");
    const path = new URL(url).pathname;
    if (path === "/upload/reducto%3A%2F%2Ftest-source") {
      uploads++;
      return uploads === 1
        ? new Response(null, { status: 503 })
        : Response.json({ file_id: "reducto://test-source" });
    }
    if (path === "/upload/reducto%3A%2F%2Fdenied.pdf")
      return new Response(null, { status: 422 });
    assert.equal(path, "/job/job-sample");
    if (opts.method === "DELETE")
      return Response.json({ job_id: "job-sample" }, { status: 202 });
    polls++;
    return new Response(null, { status: polls === 1 ? 409 : 410 });
  };
  const run = async () => {
    t.mock.timers.tick(11 * 60000);
    await db.mutation(internal.providerTasks.sweep, {});
    await drain();
  };
  await run();
  const task = (id) => db.run((ctx) => ctx.db.get(id));
  assert.equal((await task(rejected)).state, "review");
  assert.equal((await task(unknown)).state, "review");
  const dashboard = () =>
    db.query(internal.providerTasks.dashboard, { cursor: null });
  const first = await dashboard();
  assert.equal(first.rows.length, 4);
  assert.equal(first.rows.filter((r) => r.hasReference).length, 3);
  assert.ok(
    first.rows.every((r) => r.deleted && r.local && r.receipt === id.slice(-8)),
  );
  assert.equal(
    first.rows.find((r) => r.state === "review" && r.hasReference).issue,
    "rejected",
  );
  assert.equal(
    first.rows.find((r) => r.kind === "upload" && r.state === "pending").issue,
    "temporary",
  );
  assert.equal(first.rows.find((r) => r.kind === "job").checking, true);
  await db.mutation(internal.providerTasks.result, {
    id: rejected,
    generation: 0,
    outcome: "done",
  });
  assert.equal((await task(rejected)).issue, "rejected");
  assert.equal((await task(job)).checking, true);
  assert.equal((await task(upload)).state, "pending");
  await run();
  assert.equal(await task(upload), null);
  assert.equal((await task(job)).checking, true);
  await run();
  assert.equal(await task(job), null);
  assert.equal((await state()).vendor, "unresolved");
  assert.equal(uploads, 2);
  assert.equal(polls, 2);
  const remaining = await dashboard();
  assert.equal(remaining.rows.length, 2);
  assert.ok(remaining.rows.every((r) => r.state === "review"));
});

test("an unrelated Clerk instance and a missing remote identity never authorize a private cascade", async (t) => {
  const { db, drain, create, rows, deleted } = setup(t);
  const { userId } = await create();
  let checks = 0,
    deletes = 0;
  globalThis.fetch = async (url) => {
    if (url.endsWith("/instance")) {
      checks++;
      return Response.json({
        id: checks === 1 ? "ins_unrelated" : instance,
        environment_type: "development",
      });
    }
    deletes++;
    return new Response(null, { status: 404 });
  };
  const id = await db.mutation(internal.accountDeletion.request, {
    userId,
    deployment,
    clerkUserId: subject,
  });
  await drain();
  assert.equal(deletes, 0);
  for (let i = 0; i < 6; i++) {
    t.mock.timers.tick(3600000);
    await db.mutation(internal.accountDeletion.sweep, {});
    await drain();
  }
  assert.equal(deletes, 5);
  assert.equal((await rows("students")).length, 1);
  assert.equal(
    (await db.query(internal.accountDeletion.status, { id })).issue,
    "provider",
  );
  await deleted();
  await drain();
  assert.equal(
    (await db.query(internal.accountDeletion.status, { id })).state,
    "closed",
  );
  assert.equal((await rows("students")).length, 0);
});

test("the audit handles more than one page and accounts for all storage paths", async (t) => {
  const { db, scan, create } = setup(t);
  const { studentId } = await create();
  await db.run(async (ctx) => {
    const institutionId = await ctx.db.insert("institutions", {
      code: "brand-audit",
      name: "Example College",
      active: true,
    });
    await ctx.db.insert("collegeBrands", {
      institutionId,
      revision: 1,
      updatedAt: clock,
      color: "#223344",
      headline: "",
      focusX: 50,
      focusY: 50,
      logo: await ctx.storage.store(new Blob(["logo"], { type: "image/png" })),
      photo: await ctx.storage.store(
        new Blob(["photo"], { type: "image/jpeg" }),
      ),
      photos: [
        {
          file: await ctx.storage.store(
            new Blob(["other"], { type: "image/jpeg" }),
          ),
          name: "Alternate",
          focusX: 55,
          focusY: 50,
        },
      ],
    });
    for (let i = 0; i < 170; i++)
      await ctx.db.insert("collegeInterests", {
        studentId,
        schoolCode: "synthetic" + i,
        listed: false,
      });
  });
  t.mock.timers.tick(500);
  const result = await scan();
  assert.equal(result.totals.collegeInterests, 170);
  assert.equal(result.totals.collegeBrands, 1);
  assert.equal(result.inventory.objects, 3);
  assert.equal(result.inventory.unreferenced, 0);
  assert.equal(result.inventory.detachedOnly, 0);
  assert.equal(result.inventory.missingFiles, 0);
  assert.equal(result.issues["collegeBrands.conflictingFileIds"], undefined);
  const paths = [];
  function walk(validator, path) {
    if (validator.type === "id" && validator.tableName === "_storage")
      paths.push(path);
    if (validator.type === "object")
      for (const [key, field] of Object.entries(validator.value))
        walk(field.fieldType, path + "." + key);
    if (validator.type === "union")
      for (const member of validator.value) walk(member, path);
    if (validator.type === "array") walk(validator.value, path + "[]");
  }
  for (const [table, spec] of Object.entries(schema.tables))
    walk(spec.validator.json, table);
  assert.deepEqual(paths.sort(), [
    "applicationFiles.file.storageId",
    "applicationFiles.storageId",
    "collegeBrands.logo",
    "collegeBrands.photo",
    "collegeBrands.photos[].file",
    "courseSyllabi.storageId",
    "supplementalDocuments.file.storageId",
    "teasTranscripts.file.storageId",
    "transcripts.file.storageId",
  ]);
});
