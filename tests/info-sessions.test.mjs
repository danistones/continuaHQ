import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import {
  sessionState,
  sessionWindow,
  sessionName,
} from "../convex/sessionModel.ts";
import { qrMatrix, qrSvg } from "../src/sessions/qr.ts";
import { requiresInPersonSession } from "../convex/programPolicy.ts";
import { generic, lbccId } from "../convex/intake.ts";

const draft = {
  date: "2027-01-13",
  start: "10:00",
  end: "11:00",
  mode: "In person",
  place: "Room 2",
  link: "",
};
test("the session title uses the main program unless an owner supplies a custom name", () => {
  assert.equal(sessionName(undefined, "Nursing"), "Associate’s of Nursing");
  assert.equal(sessionName("   ", "Dental Hygiene"), "Dental Hygiene");
  assert.equal(sessionName("  Spring   Q&A  ", "Nursing"), "Spring Q&A");
  assert.match(
    sessionWindow({ ...draft, name: "x".repeat(101) }),
    /100 characters/,
  );
});
test("Pacific wall times reject invalid dates, ambiguous DST boundaries and unsafe locations", () => {
  const start = Date.parse("2027-01-13T18:00:00Z");
  const times = sessionWindow(draft);
  assert.deepEqual(times, { startsAt: start, endsAt: start + 3600000 });
  const row = { ...times, closed: false };
  assert.equal(sessionState(row, start - 1), "Scheduled");
  assert.equal(sessionState(row, start), "Open");
  assert.equal(sessionState(row, start + 3600000), "Open");
  assert.equal(sessionState(row, start + 5399999), "Open");
  assert.equal(sessionState(row, start + 5400000), "Closed");
  assert.equal(sessionState({ ...row, closed: true }, start), "Closed");
  for (const patch of [
    { date: "2027-02-29" },
    { end: "10:00" },
    { date: "2027-03-14", start: "02:30" },
    { date: "2027-11-07", start: "01:30" },
    { place: " " },
    { mode: "Online", link: "http://test.example" },
    { mode: "Online", link: "https://test:pw@test.example" },
    { link: "https://test.example" },
  ])
    assert.equal(typeof sessionWindow({ ...draft, ...patch }), "string");
  assert.equal(
    sessionWindow({ ...draft, date: "2027-06-13" }).startsAt,
    Date.parse("2027-06-13T17:00:00Z"),
  );
});
test("publication can explicitly allow online attendance or restrict it to in-person sessions", () => {
  const old = {
    kind: "attendance",
    title: "In-person information session",
    evidence: "Sign in.",
  };
  assert.ok(requiresInPersonSession(old));
  assert.equal(
    requiresInPersonSession({ ...old, inPersonSession: false }),
    false,
  );
  assert.ok(
    requiresInPersonSession({
      ...old,
      title: "Session",
      inPersonSession: true,
    }),
  );
  assert.equal(requiresInPersonSession({ ...old, kind: "document" }), false);
});
test("QR modules match independent byte-mode M reference matrices with a four-module white border", () => {
  // Reference matrices from qrcode-terminal's QRCode.makeImpl with matching masks 2 and 4.
  for (const [origin, expected] of [
    [
      "https://continua.sh",
      "701ed5e9f4d0819e61c6834a96144863fcbecf20b00ac719ce98ff5b0c624cff",
    ],
    [
      "http://localhost:3000",
      "f807e200de8ab1f8f7490b828910c91ccf48bfb2a30f1be73c59bd242b68364b",
    ],
  ]) {
    const url = origin + "/check-in#" + "a".repeat(32),
      matrix = qrMatrix(url);
    assert.equal(
      createHash("sha256").update(JSON.stringify(matrix)).digest("hex"),
      expected,
    );
    const svg = qrSvg(url, 1);
    assert.ok(svg.includes('width="' + (matrix.length + 8) + '"'));
    assert.ok(svg.includes('<rect x="4" y="4"'));
    assert.ok(!svg.includes(url));
  }
});
test("verified new students receive a single linked draft and receipt without automatic sharing or contact consent", async (t) => {
  const start = Date.parse("2027-01-13T18:00:00Z");
  let now = start - 60000;
  t.mock.method(Date, "now", () => now);
  const issuer = "https://known-platypus-9562.clerk.accounts.dev";
  const env = { ...process.env },
    previous = globalThis.fetch;
  const values = {
    CLERK_JWT_ISSUER_DOMAIN: issuer,
    CONVEX_CLOUD_URL: "https://abundant-crocodile-963.convex.cloud",
    CLERK_SECRET_KEY: "sk_test_stub",
    STUDENT_EMAIL_MODE: "off",
  };
  Object.assign(process.env, values);
  t.after(() => {
    globalThis.fetch = previous;
    for (const k in values)
      if (env[k] === undefined) delete process.env[k];
      else process.env[k] = env[k];
  });
  const modules = Object.fromEntries(
    [
      "_generated/server.js",
      "users.ts",
      "students.ts",
      "infoSessions.ts",
      "portals.ts",
      "onboarding.ts",
      "clerkSync.ts",
    ].map((file) => {
      const path = "../convex/" + file;
      return [path, () => import(path)];
    }),
  );
  const db = convexTest(schema, modules);
  const claims = {
    issuer,
    subject: "user_Sample",
    email: "maya@example.test",
    emailVerified: true,
  };
  const student = db.withIdentity(claims);
  globalThis.fetch = async () =>
    Response.json([
      {
        id: claims.subject,
        created_at: start,
        updated_at: start,
        last_sign_in_at: start,
        primary_email_address_id: "verified",
        email_addresses: [
          {
            id: "verified",
            email_address: claims.email,
            verification: { status: "verified" },
          },
        ],
        unsafe_metadata: { registrationSource: "continua-student" },
      },
    ]);
  const institutionId = await db.mutation(internal.portals.addInstitution, {
    code: lbccId,
    name: "Example school",
  });
  const programId = await db.mutation(internal.portals.addProgram, {
    code: "adn",
    name: "Generic ADN",
    institutionId,
  });
  const other = await db.mutation(internal.portals.addInstitution, {
    code: "other",
    name: "Other school",
  });
  const otherProgram = await db.mutation(internal.portals.addProgram, {
    code: "adn",
    name: "ADN",
    institutionId: other,
  });
  const token = "b".repeat(32);
  const sessionId = await db.mutation(internal.infoSessions.save, {
    programId,
    revision: 0,
    details: draft,
  });
  await db.mutation(internal.infoSessions.change, {
    programId,
    sessionId,
    command: "activate",
    revision: 1,
    token,
  });
  const input = {
    token,
    firstName: "Maya",
    lastName: "Example",
    phone: "(310) 555-0100",
    revision: 0,
    interestProgramId: programId,
    interestCohortId: null,
  };
  const record = (patch = {}) =>
    student.action(api.infoSessions.checkIn, { ...input, ...patch });
  await assert.rejects(record());
  assert.equal(await student.action(api.clerkSync.activateSignup, {}), true);
  assert.equal(
    (await db.query(api.infoSessions.show, { token })).name,
    "Associate’s of Nursing",
  );
  const form = await student.query(api.infoSessions.mine, { token });
  assert.equal(form.email, claims.email);
  assert.deepEqual(
    form.options.map((o) => o.id),
    [programId],
  );
  await assert.rejects(record(), /only available/);
  now = start + 3600000 + 60000;
  await assert.rejects(
    record({ interestProgramId: otherProgram }),
    /current program/,
  );
  await assert.rejects(record({ token: "c".repeat(32) }), /unavailable/);
  await assert.rejects(
    db
      .withIdentity({ ...claims, emailVerified: false })
      .action(api.infoSessions.checkIn, input),
    /Verify/,
  );
  await assert.rejects(record({ firstName: "" }), /legal/);
  const receipt = await record();
  assert.deepEqual(await record(), receipt);
  const profile = await student.query(api.onboarding.get, { version: 2 });
  assert.equal(profile.draft.firstName, "Maya");
  assert.equal(profile.draft.phone, "(310) 555-0100");
  assert.deepEqual(profile.draft.pathways, [generic]);
  assert.equal(profile.step, "personal-information");
  assert.equal(profile.draft.contactConsent, false);
  assert.equal(profile.draft.documentConsent, false);
  await db.run(async (ctx) => {
    const person = await ctx.db.query("students").unique(),
      account = await ctx.db.query("users").unique();
    assert.equal(person.userId, account._id);
    assert.equal(account.role, "student");
    assert.equal(
      (await ctx.db.query("programAttendance").unique()).studentId,
      person._id,
    );
    for (const name of [
      "recordShares",
      "collegeInterests",
      "applicationProgress",
    ])
      assert.equal(await ctx.db.query(name).first(), null);
    await ctx.db.patch(account._id, { status: "suspended" });
  });
  await assert.rejects(
    student.query(api.infoSessions.mine, { token }),
    /active student/,
  );
  await assert.rejects(record(), /active student/);
});
