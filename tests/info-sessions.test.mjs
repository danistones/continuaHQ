import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import {
  formDeadline,
  sessionState,
  sessionWindow,
  sessionName,
} from "../convex/sessionModel.ts";
import {
  formatLegalName,
  formatPhoneInput,
  displayPhone,
  canonicalPhone,
} from "../convex/setup.ts";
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
  assert.equal(sessionState(row, start), "Scheduled");
  assert.equal(sessionState(row, start + 90 * 60_000 - 1), "Scheduled");
  assert.equal(sessionState(row, start + 90 * 60_000), "Open");
  assert.equal(
    sessionState({ ...row, openedAt: start + 100 }, start + 100),
    "Open",
  );
  const midnight = Date.parse("2027-01-14T08:00:00Z");
  assert.equal(formDeadline(row.endsAt), midnight);
  assert.equal(sessionState(row, midnight - 1), "Open");
  assert.equal(sessionState(row, midnight), "Closed");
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
test("Pacific midnight follows the actual day across clock and year changes", () => {
  for (const [date, cutoff] of [
    ["2027-03-14", "2027-03-15T07:00:00Z"],
    ["2027-11-07", "2027-11-08T08:00:00Z"],
    ["2027-12-31", "2028-01-01T08:00:00Z"],
    ["2028-02-29", "2028-03-01T08:00:00Z"],
  ]) {
    for (const end of ["00:30", "23:59"]) {
      const times = sessionWindow({ ...draft, date, start: "00:00", end });
      assert.equal(formDeadline(times.endsAt), Date.parse(cutoff));
    }
  }
});
test("student inputs format names and phones without losing spelling or extra digits", () => {
  assert.equal(formatLegalName("   maYA   "), "maYA");
  assert.equal(formatLegalName("  élodie   "), "Élodie");
  assert.equal(formatLegalName("ANNA-MARIE  O’NEILL"), "Anna-Marie O’Neill");
  assert.equal(formatLegalName("de  la Cruz"), "de la Cruz");
  assert.equal(formatLegalName("McDonald"), "McDonald");
  assert.equal(formatLegalName("李"), "李");
  let phone = "";
  for (const digit of "3105550123") phone = formatPhoneInput(phone + digit);
  assert.equal(phone, "(310) 555-0123");
  assert.equal(formatPhoneInput(phone.slice(0, -1)), "(310) 555-012");
  assert.equal(formatPhoneInput("+1 310.555.0123"), phone);
  assert.equal(formatPhoneInput("13105550123"), phone);
  assert.equal(canonicalPhone(phone), "+13105550123");
  assert.equal(
    displayPhone(formatPhoneInput("+44 20 7946 0123")),
    "+442079460123",
  );
  assert.equal(formatPhoneInput(phone + "4"), phone + "4");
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
      "collegeAttendance.ts",
      "staff.ts",
      "records.ts",
      "applicantReview.ts",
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
  let signup = claims;
  globalThis.fetch = async () =>
    Response.json([
      {
        id: signup.subject,
        created_at: start,
        updated_at: start,
        last_sign_in_at: start,
        primary_email_address_id: "verified",
        email_addresses: [
          {
            id: "verified",
            email_address: signup.email,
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
  now = start + 90 * 60_000 - 1;
  await assert.rejects(record(), /only available/);
  now++;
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
  const receipt = await record({
    firstName: "  maya ",
    lastName: " EXAMPLE  ",
    phone: "310.555.0100",
  });
  assert.deepEqual(await record(), receipt);
  const profile = await student.query(api.onboarding.get, { version: 2 });
  assert.equal(profile.draft.firstName, "Maya");
  assert.equal(profile.draft.lastName, "Example");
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
    for (const name of ["recordShares", "applicationProgress"])
      assert.equal(await ctx.db.query(name).first(), null);
    const saved = await ctx.db.query("programAttendance").unique();
    assert.equal(saved.confirmation, receipt.code);
    assert.equal(saved.sessionId, sessionId);
    assert.equal(person.phone, "+13105550100");
  });
  const officer = db.withIdentity({
    ...claims,
    subject: "user_Officer",
    email: "officer@example.test",
  });
  await db.mutation(internal.users.assignStaff, {
    clerkUserId: "user_Officer",
    programId,
    role: "program_director",
  });
  // A date or QR link alone must never grant access to student details.
  const scope = { programId, sessionId };
  const attendance = () => officer.query(api.collegeAttendance.roster, scope);
  await assert.rejects(db.query(api.collegeAttendance.roster, scope));
  await assert.rejects(
    student.query(api.collegeAttendance.sessions, { programId }),
  );
  await assert.rejects(
    officer.query(api.collegeAttendance.sessions, { programId: otherProgram }),
  );
  await assert.rejects(
    db.query(internal.collegeAttendance.adminRoster, {
      ...scope,
      programId: otherProgram,
    }),
  );
  const [event] = await officer.query(api.collegeAttendance.sessions, {
    programId,
  });
  assert.equal(event.date, draft.date);
  assert.equal(event.schoolCode, lbccId);
  assert.equal("token" in event, false);
  const membership = await db.run((ctx) =>
    ctx.db.query("programMemberships").unique(),
  );
  for (const patch of [
    { paused: true },
    { paused: false, role: "counselor" },
  ]) {
    await db.run((ctx) => ctx.db.patch(membership._id, patch));
    await assert.rejects(attendance());
    await assert.rejects(
      officer.mutation(api.collegeAttendance.staffExport, scope),
    );
    await assert.rejects(
      officer.query(api.collegeAttendance.sessions, { programId }),
    );
  }
  await db.run((ctx) =>
    ctx.db.patch(membership._id, { paused: false, role: membership.role }),
  );
  const exported = await attendance();
  assert.deepEqual(
    exported,
    await db.query(internal.collegeAttendance.adminRoster, scope),
  );
  const exportLog = (args = scope) =>
    db.query(internal.collegeAttendance.exportHistory, {
      ...args,
      cursor: null,
    });
  assert.equal((await exportLog()).entries.length, 0);
  await assert.rejects(
    student.mutation(api.collegeAttendance.staffExport, scope),
  );
  await assert.rejects(
    officer.mutation(api.collegeAttendance.staffExport, {
      ...scope,
      participants: 501,
    }),
  );
  await assert.rejects(
    officer.mutation(api.collegeAttendance.staffExport, {
      ...scope,
      programId: otherProgram,
    }),
  );
  await assert.rejects(exportLog({ ...scope, programId: otherProgram }));
  const sheet = await officer.mutation(
    api.collegeAttendance.staffExport,
    scope,
  );
  assert.deepEqual(sheet.people, exported.people);
  const entry = (await exportLog()).entries[0];
  assert.equal(entry.actor, "officer@example.test");
  assert.equal(entry.participants, sheet.people.length);
  assert.equal(entry.startedAt, undefined);
  assert.equal(entry.title, event.name);
  const ack = { ...scope, exportId: sheet.exportId };
  await assert.rejects(
    db.mutation(internal.collegeAttendance.adminStarted, ack),
  );
  await assert.rejects(
    student.mutation(api.collegeAttendance.staffStarted, ack),
  );
  await db.run((ctx) => ctx.db.patch(membership._id, { paused: true }));
  await assert.rejects(
    officer.mutation(api.collegeAttendance.staffStarted, ack),
  );
  await db.run((ctx) => ctx.db.patch(membership._id, { paused: false }));
  await officer.mutation(api.collegeAttendance.staffStarted, ack);
  const firstAck = (await exportLog()).entries[0];
  assert.ok(firstAck.startedAt);
  await officer.mutation(api.collegeAttendance.staffStarted, ack);
  assert.deepEqual((await exportLog({ programId })).entries, [firstAck]);
  assert.equal(
    (await exportLog({ programId: otherProgram })).entries.length,
    0,
  );
  assert.ok(!JSON.stringify(firstAck).includes(claims.email));
  assert.equal(exported.people.length, 1);
  assert.deepEqual(exported.people[0], {
    firstName: "Maya",
    lastName: "Example",
    email: claims.email,
    phone: "(310) 555-0100",
    pathway: "Generic ADN",
    cohort: "",
    source: "QR",
    at: receipt.at,
    snapshot: true,
  });
  assert.doesNotMatch(
    JSON.stringify(exported),
    /confirmation|studentId|token|userId|clerkUserId/,
  );
  await db.run(async (ctx) => {
    const person = await ctx.db.query("students").unique();
    await ctx.db.patch(person._id, { lastName: "Updated" });
  });
  assert.equal((await attendance()).people[0].lastName, "Example");
  await db.run(async (ctx) => {
    const person = await ctx.db.query("students").unique();
    await ctx.db.patch(person._id, { lastName: "Example" });
  });
  const pool = async () =>
    (
      await officer.query(api.staff.pool, {
        programId,
        paginationOpts: { numItems: 12, cursor: null },
      })
    ).page;
  const list = await pool();
  assert.equal(list.length, 1);
  const [prospect] = list;
  assert.equal(prospect.name, "Maya Example");
  assert.equal(prospect.attendedOn, draft.date);
  assert.equal(prospect.status, "Prospect");
  assert.equal(prospect.score, null);
  assert.match(prospect.continuaId, /^C-([A-F0-9]{4}-){3}[A-F0-9]{4}$/);
  assert.ok(!JSON.stringify(list).includes(receipt.code));
  const target = { programId, row: prospect.id };
  assert.equal(await officer.query(api.applicantReview.profile, target), null);
  const codes = await officer.query(api.applicantReview.receipts, target);
  const own = await student.query(api.records.mine, {});
  assert.equal(own.continuaId, prospect.continuaId);
  assert.equal(own.receipts[0].code, codes[0].code);
  assert.equal(codes[0].code, receipt.code.match(/.{4}/g).join("-"));
  await assert.rejects(
    officer.query(api.applicantReview.receipts, {
      ...target,
      programId: otherProgram,
    }),
  );
  await db.run(async (ctx) => {
    const entry = await ctx.db.query("collegeInterests").unique();
    assert.equal(entry.listed, false);
    assert.equal(entry.schoolCode, lbccId);
    await ctx.db.delete(entry._id);
  });
  assert.deepEqual(await pool(), []);
  for (let i = 0; i < 2; i++)
    await db.mutation(internal.staff.backfillInterests, { cursor: null });
  const restored = await pool();
  assert.equal(restored.length, 1);
  assert.equal(restored[0].continuaId, prospect.continuaId);
  // A live edit leaves the link and past attendance intact.
  const update = {
    programId,
    sessionId,
    revision: 2,
    details: {
      ...draft,
      mode: "Online",
      place: "Zoom",
      link: "https://example.test/room",
    },
  };
  await db.mutation(internal.infoSessions.save, update);
  assert.equal(
    (await db.query(api.infoSessions.show, { token })).mode,
    "Online",
  );
  assert.deepEqual(await record(), receipt);
  await assert.rejects(
    db.mutation(internal.infoSessions.save, update),
    /changed/,
  );

  signup = { ...claims, subject: "user_Second", email: "second@example.test" };
  const otherStudent = db.withIdentity(signup);
  assert.equal(
    await otherStudent.action(api.clerkSync.activateSignup, {}),
    true,
  );
  const otherAnswers = { ...input, firstName: "Alex", phone: "3105550134" };
  assert.equal(
    await otherStudent.mutation(internal.infoSessions.record, {
      ...otherAnswers,
      confirmation: receipt.code,
    }),
    null,
  );
  const untouched = await otherStudent.query(api.infoSessions.mine, { token });
  assert.equal(untouched.kind, "form");
  assert.equal(untouched.revision, 0);
  const midnight = Date.parse("2027-01-14T08:00:00Z");
  now = midnight - 1;
  const second = await otherStudent.action(
    api.infoSessions.checkIn,
    otherAnswers,
  );
  assert.notEqual(second.code, receipt.code);
  assert.equal(second.mode, "Online");
  assert.equal(receipt.mode, "In person");
  assert.equal(
    (await db.query(internal.infoSessions.list, { programId }))[0].count,
    2,
  );
  now = midnight;
  assert.equal((await db.query(api.infoSessions.show, { token })).closed, true);
  assert.equal(
    (await db.query(internal.infoSessions.list, { programId }))[0].closed,
    true,
  );
  assert.deepEqual(
    (await otherStudent.query(api.infoSessions.mine, { token })).receipt,
    second,
  );
  assert.deepEqual(
    (await student.query(api.infoSessions.mine, { token })).receipt,
    receipt,
  );
  await assert.rejects(
    db.mutation(internal.infoSessions.save, {
      ...update,
      revision: 3,
      details: { ...draft, date: "2027-01-14" },
    }),
    /closed/,
  );
  signup = { ...claims, subject: "user_Third", email: "third@example.test" };
  const late = db.withIdentity(signup);
  await late.action(api.clerkSync.activateSignup, {});
  assert.deepEqual(await late.query(api.infoSessions.mine, { token }), {
    kind: "closed",
  });
  await assert.rejects(
    late.action(api.infoSessions.checkIn, input),
    /only available/,
  );

  const next = await db.mutation(internal.infoSessions.save, {
    programId,
    revision: 0,
    details: { ...draft, date: "2027-01-14", start: "00:00" },
  });
  const nextToken = "d".repeat(32);
  await db.mutation(internal.infoSessions.change, {
    sessionId: next,
    programId,
    revision: 1,
    command: "activate",
    token: nextToken,
  });
  now += 90 * 60_000;
  const nextAnswers = { ...input, revision: 1, token: nextToken };
  assert.equal(
    await student.mutation(internal.infoSessions.record, {
      ...nextAnswers,
      confirmation: second.code,
    }),
    null,
  );
  const another = await student.action(api.infoSessions.checkIn, nextAnswers);
  assert.notEqual(another.code, receipt.code);
  const repeat = (await pool()).filter(
    (row) => row.continuaId === prospect.continuaId,
  );
  assert.equal(repeat.length, 1);
  assert.equal(repeat[0].attendedOn, "2027-01-14");
  const currentTarget = { programId, row: repeat[0].id };
  const visits = await officer.query(
    api.applicantReview.receipts,
    currentTarget,
  );
  const updated = await student.query(api.records.mine, {});
  assert.equal(visits[0].date, repeat[0].attendedOn);
  assert.equal(updated.receipts[0].code, visits[0].code);
  assert.deepEqual(
    visits.map((v) => v.code.replaceAll("-", "")),
    [another.code, receipt.code],
  );
  assert.deepEqual(await record(), receipt);
  assert.equal(
    await db.query(internal.infoSessions.verify, {
      programId,
      sessionId,
      code: another.code,
    }),
    null,
  );
  // Simulate two check-ins on the same day, with the later one stored first.
  await db.run(async (ctx) => {
    const original = (await ctx.db.query("programAttendance").collect()).find(
      (event) => event.confirmation === receipt.code,
    );
    await ctx.db.patch(original._id, {
      attendedOn: visits[0].date,
      checkedInAt: now + 60000,
    });
  });
  const sameDay = await officer.query(
    api.applicantReview.receipts,
    currentTarget,
  );
  assert.equal(sameDay[0].code, codes[0].code);
  assert.equal(
    (await student.query(api.records.mine, {})).receipts[0].code,
    sameDay[0].code,
  );
  await db.run(async (ctx) => {
    const account = (await ctx.db.query("users").collect()).find(
      (u) => u.email === claims.email,
    );
    await ctx.db.patch(account._id, { status: "suspended" });
  });
  await assert.rejects(
    student.query(api.infoSessions.mine, { token }),
    /active student/,
  );
  await assert.rejects(record(), /active student/);
});
