import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import { renderStudentEmail } from "../convex/emailTemplates.ts";
import { steps } from "../convex/setup.ts";
import { recordProgress } from "../convex/emailQueue.ts";
const hour = 3600000;
const issuer = "https://clerk.continua.sh";
const student = {
  email: "student@example.test",
  emailVerified: true,
  subject: "user_Synthetic",
  issuer,
};
const config = {
  STUDENT_EMAIL_MODE: "preview",
  CLERK_JWT_ISSUER_DOMAIN: issuer,
  CONVEX_CLOUD_URL: "https://kindred-shark-107.convex.cloud",
  RESEND_API_KEY: "stub",
  STUDENT_EMAIL_FROM: "hello@continua.sh",
  CLERK_SECRET_KEY: "sk_live_" + "stub",
};
function setup(t, mode = "preview", override = {}) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1800000000000 });
  const vars = { ...config, STUDENT_EMAIL_MODE: mode, ...override };
  const old = { ...process.env };
  Object.assign(process.env, vars);
  t.after(() => {
    for (const k of Object.keys(vars)) {
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
    }
  });
  const db = convexTest(
    schema,
    Object.fromEntries(
      [
        "users",
        "portals",
        "students",
        "clerkSync",
        "onboarding",
        "transcripts",
        "mail",
        "mailTest",
        "_generated/server.js",
      ]
        .map((n) => (n.endsWith("js") ? n : n + ".ts"))
        .map((n) => ["../convex/" + n, () => import("../convex/" + n)]),
    ),
  );
  const sent = [];
  let primary = student.email;
  let status = 200;
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = previousFetch;
  });
  globalThis.fetch = async (url, opts) => {
    if (String(url).startsWith("https://api.clerk.com/"))
      return Response.json([
        {
          id: student.subject,
          primary_email_address_id: "one",
          email_addresses: [
            {
              id: "one",
              verification: { status: "verified" },
              email_address: primary,
            },
          ],
        },
      ]);
    assert.equal(url, "https://api.resend.com/emails");
    sent.push({
      body: JSON.parse(opts.body),
      key: opts.headers["Idempotency-Key"],
    });
    return new Response("{}", { status });
  };
  const auth = db.withIdentity({
    ...student,
    issuer: vars.CLERK_JWT_ISSUER_DOMAIN,
  });
  const jobs = () => db.run((ctx) => ctx.db.query("studentEmails").collect());
  const advance = async (ms) => {
    t.mock.timers.tick(ms);
    await db.finishInProgressScheduledFunctions();
  };
  return {
    db,
    auth,
    jobs,
    sent,
    advance,
    create: async () => {
      await db.mutation(internal.clerkSync.provisionMissing, {
        records: [
          {
            clerkUserId: student.subject,
            email: student.email,
            created: Date.now(),
            updated: Date.now(),
            signedIn: Date.now(),
          },
        ],
      });
      return auth.mutation(api.students.ensure, {});
    },
    changeEmail: (v) => (primary = v),
    response: (v) => (status = v),
  };
}
test("all three messages render accessible HTML and text with a single account link", () => {
  const welcome = renderStudentEmail("welcome");
  assert.match(welcome.text, /Before you apply/);
  assert.match(welcome.text, /nursing school/);
  assert.doesNotMatch(welcome.text, /checklist|1\./i);
  const first = renderStudentEmail("checklist");
  assert.doesNotMatch(first.text, /skip schools|skip.*uploads/i);
  for (const email of [welcome, first]) {
    assert.equal((email.html.match(/<a href=/g) || []).length, 1);
    assert.ok(email.text.includes("https://continua.sh/student"));
  }
  for (const term of [
    "addresses",
    "schools",
    "Generic ADN",
    "LVN to RN",
    "TEAS",
    "later",
    "doesn’t submit",
  ])
    assert.ok(first.text.includes(term));
  const versions = new Set();
  for (const step of steps) {
    const mail = renderStudentEmail("reminder", step);
    versions.add(mail.text);
    const reward = mail.text.split("What you’ll get\n")[1].split("\n")[0];
    assert.ok(first.text.includes(reward));
    assert.ok(mail.html.includes(reward));
    assert.match(mail.text, /https:\/\/continua.sh\/student/);
    assert.equal((mail.html.match(/<a href=/g) || []).length, 1);
    assert.ok(!mail.text.includes("undefined"));
  }
  assert.equal(versions.size, steps.length);
});
test("no jobs by default, even when a key exists", async (t) => {
  const m = setup(t, "");
  await m.create();
  assert.deepEqual(await m.jobs(), []);
});
test("a live flag on development cannot enable delivery", async (t) => {
  const m = setup(t, "live", {
    CONVEX_CLOUD_URL: "https://example.convex.cloud",
  });
  await m.create();
  assert.deepEqual(await m.jobs(), []);
});
test("verified profile and signup recovery converge on one sequence, no outbound email", async (t) => {
  const m = setup(t);
  const record = {
    clerkUserId: student.subject,
    email: student.email,
    created: Date.now() - 400,
    updated: Date.now(),
    signedIn: Date.now(),
  };
  await m.db.mutation(internal.clerkSync.provisionMissing, {
    records: [record, record],
  });
  await m.create();
  await m.create();
  await m.advance(20);
  const jobs = await m.jobs();
  assert.deepEqual(
    jobs.map((j) => j.kind),
    ["welcome", "checklist", "reminder"],
  );
  assert.equal(jobs[0].status, "previewed");
  assert.ok(!JSON.stringify(jobs).includes(student.email));
  await m.advance(48 * hour);
  assert.equal((await m.jobs())[2].status, "skipped");
  assert.equal(m.sent.length, 0);
});
test("staff and unverified users cannot queue student emails", async (t) => {
  const m = setup(t);
  await assert.rejects(
    m.db
      .withIdentity({ ...student, emailVerified: false })
      .mutation(api.students.ensure, {}),
  );
  const institutionId = await m.db.mutation(internal.portals.addInstitution, {
    code: "college",
    name: "Example College",
  });
  const programId = await m.db.mutation(internal.portals.addProgram, {
    institutionId,
    code: "nursing",
    name: "Nursing",
  });
  await assert.rejects(
    m.db.mutation(internal.users.assignStaff, {
      clerkUserId: student.subject,
      role: "counselor",
      programId,
    }),
    /Publish program requirements/,
  );
  await m.db.run((ctx) =>
    ctx.db.patch(programId, {
      activeRevision: 0,
      activeRules: JSON.stringify({
        criteria: [],
        requirements: [
          {
            kind: "document",
            title: "Transcript",
            evidence: "College transcript",
            due: "application",
            conditional: false,
          },
        ],
      }),
    }),
  );
  await m.db.mutation(internal.users.assignStaff, {
    clerkUserId: student.subject,
    role: "counselor",
    programId,
  });
  await assert.rejects(m.create());
  assert.equal((await m.jobs()).length, 0);
});
test("one reminder follows the latest saved step and waits for 48 hours without changes", async (t) => {
  const m = setup(t);
  const id = await m.create();
  await m.advance(20 * hour);
  await m.db.run(async (ctx) => {
    await ctx.db.patch(id, { currentStep: "documents", contactConsent: true });
    await recordProgress(ctx, id);
  });
  await m.advance(9 * hour);
  await m.db.run((ctx) =>
    ctx.db.insert("collegeDirectory", {
      name: "Example College",
      unit: "111111",
      search: "Example College",
    }),
  );
  await m.auth.mutation(api.transcripts.addSchool, {
    collegeId: "111111",
  });
  await m.advance(40 * hour);
  assert.equal((await m.jobs())[2].status, "pending");
  await m.advance(9 * hour);
  const reminder = (await m.jobs())[2];
  assert.equal(reminder.status, "previewed");
  assert.equal(reminder.step, "documents");
  assert.equal(m.sent.length, 0);
});
for (const [label, stage] of [
  ["finished", { completedAt: 1, contactConsent: true }],
  ["permission withdrawn", { contactConsent: false }],
  ["suspended", {}],
]) {
  test("reminder suppressed when " + label, async (t) => {
    const m = setup(t);
    const id = await m.create();
    await m.advance(1000);
    await m.db.run(async (ctx) => {
      await ctx.db.patch(id, { contactConsent: true, ...stage });
      if (label === "suspended")
        await ctx.db.patch((await ctx.db.get(id)).userId, {
          status: "suspended",
        });
    });
    await m.advance(49 * hour);
    assert.equal((await m.jobs())[2].status, "skipped");
    assert.equal(m.sent.length, 0);
  });
}
test("a changed Clerk address blocks the provider call", async (t) => {
  const m = setup(t, "live");
  m.changeEmail("changed@example.test");
  await m.create();
  await m.advance(20);
  await m.advance(20);
  assert.equal(m.sent.length, 0);
  assert.equal((await m.jobs())[0].status, "skipped");
});
test("provider retries reuse a single key, acceptance ends retries", async (t) => {
  const m = setup(t, "live");
  m.response(429);
  await m.create();
  await m.advance(10);
  await m.advance(10);
  assert.equal(m.sent.length, 1);
  m.response(200);
  await m.advance(61000);
  await m.advance(10);
  assert.equal(m.sent.length, 2);
  assert.equal(m.sent[0].key, m.sent[1].key);
  assert.deepEqual(m.sent[0].body, m.sent[1].body);
  assert.deepEqual(m.sent[0].body.to, [student.email]);
  assert.equal((await m.jobs())[0].status, "accepted");
  await m.advance(30 * 60000);
  assert.equal(m.sent.length, 2);
});
test("preview jobs cannot become real deliveries when the mode changes", async (t) => {
  const m = setup(t);
  await m.create();
  process.env.STUDENT_EMAIL_MODE = "live";
  await m.advance(100);
  await m.advance(100);
  assert.equal((await m.jobs())[0].status, "skipped");
  assert.equal(m.sent.length, 0);
});
test("a permanent provider error does not trigger retries", async (t) => {
  const m = setup(t, "live");
  m.response(403);
  await m.create();
  await m.advance(10);
  await m.advance(10);
  await m.advance(61000);
  await m.advance(10);
  assert.equal(m.sent.length, 1);
  assert.equal((await m.jobs())[0].status, "failed");
});

const previewEnv = {
  RESEND_API_KEY: "re_" + "localtest",
  STUDENT_EMAIL_TEST_TO: "operator@example.test",
  CONVEX_CLOUD_URL: "https://abundant-crocodile-963.convex.cloud",
  CLERK_JWT_ISSUER_DOMAIN: "https://known-platypus-9562.clerk.accounts.dev",
};
const assets = {
  campus: readFileSync(
    new URL("../public/email/campus.jpg", import.meta.url),
    "base64",
  ),
  logo: readFileSync(
    new URL("../public/email/continua.png", import.meta.url),
    "base64",
  ),
};
const testRun = { ...assets, sendRun: "local-qa" };
test("test email readiness and signups make no network calls when the dev key is set", async (t) => {
  const m = setup(t, "preview", previewEnv);
  const status = await m.db.action(internal.mailTest.testSequence, assets);
  assert.deepEqual(status, {
    mode: "preview",
    hasKey: true,
    hasRecipient: true,
    sent: 0,
  });
  await m.create();
  await m.advance(1500);
  assert.equal((await m.jobs())[0].status, "previewed");
  assert.equal(m.sent.length, 0);
});
test("private smoke test sends only the three fixed samples to the configured account", async (t) => {
  const m = setup(t, "preview", previewEnv);
  assert.deepEqual(await m.db.action(internal.mailTest.testSequence, testRun), {
    accepted: ["welcome", "checklist", "reminder"],
  });
  assert.equal(m.sent.length, 3);
  assert.equal(new Set(m.sent.map((s) => s.key)).size, 3);
  assert.equal((await m.jobs()).length, 0);
  assert.notEqual(m.sent[0].key, m.sent[1].key);
  for (const { body } of m.sent) {
    assert.deepEqual(body.to, [previewEnv.STUDENT_EMAIL_TEST_TO]);
    assert.equal(body.from, "Continua Preview <preview@mail.continua.sh>");
    assert.match(body.subject, /^Preview only — /);
    assert.match(body.html, /href="http:\/\/localhost:3000\/student"/);
    assert.doesNotMatch(
      body.html + body.text,
      /https:\/\/continua.sh|student@example.test/,
    );
    assert.equal(body.attachments.length, 2);
    for (const part of body.attachments)
      assert.ok(body.html.includes("cid:" + part.content_id));
  }
  assert.match(m.sent[1].body.subject, /checklist/i);
  assert.match(m.sent[2].body.text, /transcripts and test scores/i);
  m.response(403);
  const retry = await m.db.action(internal.mailTest.testSequence, testRun);
  assert.deepEqual(retry, { accepted: [], stoppedAt: "welcome", status: 403 });
  assert.equal(m.sent.length, 4);
  assert.equal(m.sent[3].key, m.sent[0].key);
});
test("production rejects the test sequence even when set to preview", async (t) => {
  const m = setup(t, "preview", {
    ...previewEnv,
    CONVEX_CLOUD_URL: config.CONVEX_CLOUD_URL,
  });
  await assert.rejects(
    m.db.action(internal.mailTest.testSequence, testRun),
    /Only available/,
  );
  assert.equal(m.sent.length, 0);
});
test("only preview mode accepts operator tests", async (t) => {
  const m = setup(t, "live", previewEnv);
  await assert.rejects(
    m.db.action(internal.mailTest.testSequence, testRun),
    /Only available/,
  );
  assert.equal(m.sent.length, 0);
});
test("a caller cannot supply an email address or a list of recipients", async (t) => {
  const m = setup(t, "preview", {
    ...previewEnv,
    STUDENT_EMAIL_TEST_TO: "a@example.test,b@example.test",
  });
  await assert.rejects(
    m.db.action(internal.mailTest.testSequence, {
      ...testRun,
      to: "customer@example.test",
    }),
  );
  await assert.rejects(
    m.db.action(internal.mailTest.testSequence, testRun),
    /STUDENT_EMAIL_TEST_TO/,
  );
  assert.equal(m.sent.length, 0);
});

const minute = 60_000;
test("the one-time checklist keeps its signup deadline across saves without contact permission", async (t) => {
  const m = setup(t);
  const id = await m.create();
  const at = Date.now();
  await m.advance(10);
  await m.advance(4 * minute);
  await m.db.run((ctx) => recordProgress(ctx, id));
  await m.create();
  await m.advance(minute - 11);
  const jobs = await m.jobs();
  assert.equal(jobs.length, 3);
  assert.equal(jobs[1].status, "pending");
  assert.equal(jobs[1].dueAt, at + 5 * minute);
  await m.advance(1);
  assert.equal((await m.jobs())[1].status, "previewed");
  await m.advance(49 * hour);
  assert.deepEqual(
    (await m.jobs()).map((j) => j.status),
    ["previewed", "previewed", "skipped"],
  );
  assert.equal(m.sent.length, 0);
});
test("completed setup cancels both pending follow-ups even before minute five", async (t) => {
  const m = setup(t, "live");
  const id = await m.create();
  await m.advance(20);
  await m.advance(20);
  await m.db.run(async (ctx) => {
    await ctx.db.patch(id, {
      completedAt: Date.now(),
      currentStep: undefined,
      contactConsent: true,
    });
    await recordProgress(ctx, id, true);
  });
  assert.deepEqual(
    (await m.jobs()).map((j) => j.status),
    ["accepted", "skipped", "skipped"],
  );
  await m.advance(5 * minute);
  await m.advance(48 * hour);
  await m.advance(100);
  assert.equal(m.sent.length, 1);
});
test("live messages keep production branding and separate subjects from earlier inbox tests", async (t) => {
  const m = setup(t, "live", {
    STUDENT_EMAIL_FROM: "onboarding@mail.continua.sh",
  });
  const id = await m.create();
  await m.db.run((ctx) => ctx.db.patch(id, { contactConsent: true }));
  for (const delay of [10, 5 * minute, 48 * hour]) {
    await m.advance(delay);
    await m.advance(10);
  }
  const previous = [
    "[TEST] Welcome to Continua",
    "[TEST] Your Continua setup checklist",
    "[TEST] Pick up where you left off",
  ];
  assert.equal(m.sent.length, 3);
  m.sent.forEach(({ body }, i) => {
    assert.equal(body.from, "Continua <onboarding@mail.continua.sh>");
    assert.doesNotMatch(body.subject, /test|preview|localhost/i);
    assert.notEqual(body.subject, previous[i].replace(/^\[TEST\] /, ""));
    assert.match(body.html, /href="https:\/\/continua.sh\/student"/);
  });
});
test("a verified student receives one checklist even without reminder consent", async (t) => {
  const m = setup(t, "live", {
    STUDENT_EMAIL_FROM: "onboarding@mail.continua.sh",
  });
  await m.create();
  await m.advance(10);
  await m.advance(10);
  await m.advance(5 * minute);
  await m.advance(10);
  await m.create();
  await m.advance(48 * hour);
  await m.advance(10);
  assert.deepEqual(
    m.sent.map((x) => x.body.subject),
    [
      "Welcome to Continua — your account is ready",
      "Your Continua profile checklist",
    ],
  );
  assert.equal(m.sent[1].body.from, "Continua <onboarding@mail.continua.sh>");
  assert.notEqual(m.sent[0].key, m.sent[1].key);
});
test("a late completion suppresses a checklist already reserved for delivery", async (t) => {
  const m = setup(t, "live");
  const id = await m.create();
  await m.advance(10);
  await m.advance(10);
  await m.advance(5 * minute);
  assert.equal((await m.jobs())[1].attempts, 1);
  await m.db.run((ctx) => ctx.db.patch(id, { completedAt: Date.now() }));
  await m.advance(10);
  assert.equal((await m.jobs())[1].status, "skipped");
  assert.equal(m.sent.length, 1);
});
test("the checklist waits for a retrying welcome and then sends once", async (t) => {
  const m = setup(t, "live");
  m.response(429);
  await m.create();
  await m.advance(10);
  await m.advance(10);
  await m.advance(minute);
  await m.advance(10);
  await m.advance(4 * minute);
  assert.equal((await m.jobs())[1].attempts, 0);
  assert.ok(
    m.sent.every(
      (s) => s.body.subject === "Welcome to Continua — your account is ready",
    ),
  );
  m.response(200);
  await m.advance(minute);
  await m.advance(10);
  await m.advance(minute);
  await m.advance(10);
  assert.equal((await m.jobs())[0].status, "accepted");
  assert.equal((await m.jobs())[1].status, "accepted");
  assert.equal(
    m.sent.filter((s) => s.body.subject.includes("checklist")).length,
    1,
  );
});
test("the checklist is suppressed if the active account changes before delivery", async (t) => {
  const m = setup(t, "live");
  const id = await m.create();
  await m.advance(10);
  await m.advance(10);
  await m.db.run(async (ctx) =>
    ctx.db.patch((await ctx.db.get(id)).userId, { status: "suspended" }),
  );
  await m.advance(5 * minute);
  await m.advance(10);
  assert.equal((await m.jobs())[1].status, "skipped");
  assert.equal(m.sent.length, 1);
});
