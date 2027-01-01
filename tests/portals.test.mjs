import test from "node:test";
import assert from "node:assert/strict";
import { convexTest } from "convex-test";
import schema from "../convex/schema.ts";
import { api, internal } from "../convex/_generated/api.js";
import {
  destination,
  hostPortal,
  portals,
  primary,
} from "../src/portalRoutes.ts";
import { generic, lbccId } from "../convex/intake.ts";
import { termIndex } from "../program-review/transfer.ts";
import { defaultTerm } from "../convex/recordFields.ts";
import { studentReturnPath } from "../src/guideRoutes.ts";
import {
  rowsFor,
  groupRows,
  statusFor,
  currentStatus,
} from "../src/record/model.ts";

const issuer = "https://known-platypus-9562.clerk.accounts.dev";
const clock = Date.now();
function make(t) {
  const before = { ...process.env };
  const values = {
    CLERK_JWT_ISSUER_DOMAIN: issuer,
    CONVEX_CLOUD_URL: "https://abundant-crocodile-963.convex.cloud",
    CLERK_SECRET_KEY: "sk_test_stub",
    STUDENT_EMAIL_MODE: "off",
  };
  Object.assign(process.env, values);
  t.after(() => {
    for (const key of Object.keys(values))
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
  });
  const db = convexTest(
    schema,
    Object.fromEntries(
      [
        "users",
        "infoSessions",
        "collegeAttendance",
        "students",
        "portals",
        "staff",
        "admin",
        "guides",
        "records",
        "syllabi",
        "fileRelease",
        "transcripts",
        "clerkSync",
        "onboarding",
        "applications",
        "applicantReview",
        "_generated/server.js",
      ].map((name) => {
        const path = "../convex/" + name + (name.endsWith(".js") ? "" : ".ts");
        return [path, () => import(path)];
      }),
    ),
  );
  const user = (subject, extras = {}) =>
    db.withIdentity({
      issuer,
      subject,
      emailVerified: true,
      email: "test@example.test",
      ...extras,
    });
  const school = (code) =>
    db.mutation(internal.portals.addInstitution, {
      name: code + " College",
      code,
    });
  const program = (institutionId, code = "adn") =>
    db.mutation(internal.portals.addProgram, {
      name: code.toUpperCase(),
      code,
      institutionId,
    });
  const assign = (programId, role = "counselor") =>
    db.mutation(internal.users.assignStaff, {
      programId,
      role,
      clerkUserId: "user_Staff",
    });
  return { db, user, school, program, assign, staff: user("user_Staff") };
}
test("profile, personal details and record routes stay in the student portal", () => {
  for (const view of ["home", "profile", "record"]) {
    const path = "/student/" + view;
    assert.equal(
      destination("student", "student", primary, true, path, ""),
      portals.student + "/" + view,
    );
    assert.equal(
      destination("student", "student", portals.student, true, "/" + view, ""),
      null,
    );
    assert.equal(
      destination("staff", "student", primary, true, path, ""),
      portals.staff + "/",
    );
  }
});
test("one login routes by role, preserves known student paths and never follows an arbitrary host", () => {
  const local = "http://localhost:3000";
  assert.equal(
    destination("staff", "student", local, false, "/student", ""),
    "/staff",
  );
  assert.equal(
    destination("student", "staff", local, false, "/staff", ""),
    "/student",
  );
  assert.equal(
    destination("staff", "student", primary, true, "/student", ""),
    portals.staff + "/",
  );
  assert.equal(
    destination(
      "student",
      "student",
      primary,
      true,
      "/student/interests",
      "#schools",
    ),
    portals.student + "/interests#schools",
  );
  assert.equal(
    destination(
      "student",
      "student",
      primary,
      true,
      "/student//bad.example",
      "",
    ),
    portals.student + "/",
  );
  assert.equal(
    destination("staff", "staff", portals.staff, true, "/", ""),
    null,
  );
  assert.equal(
    destination("student", "staff", portals.staff, true, "/", ""),
    portals.student + "/",
  );
  assert.equal(hostPortal("https://staff.continua.sh.example.com"), undefined);
});
test("a role in one program cannot authorize another college or a sibling program", async (t) => {
  const { db, school, program, assign, staff, user } = make(t);
  const a = await school("A"),
    b = await school("B"),
    one = await program(a),
    two = await program(b),
    three = await program(a, "lvn");
  assert.equal(await program(a), one);
  assert.notEqual(one, two);
  await assign(one, "program_director");
  const info = await staff.query(api.portals.session, {});
  assert.equal(info.kind, "staff");
  assert.equal(info.workspaces.length, 1);
  assert.equal(info.workspaces[0].institutionId, a);
  const open = (id) => staff.query(api.portals.workspace, { programId: id });
  assert.equal((await open(one)).role, "program_director");
  for (const id of [two, three])
    await assert.rejects(open(id), /Program access required/);
  await assert.rejects(
    staff.query(api.portals.workspace, { programId: two, institutionId: a }),
  );
  await assert.rejects(
    user("user_other", { role: "staff" }).query(api.portals.workspace, {
      programId: one,
    }),
  );
  await assert.rejects(staff.query(api.onboarding.get, {}));
  await assert.rejects(staff.mutation(api.students.ensure, {}));
  await assign(two, "counselor");
  assert.equal((await open(two)).role, "counselor");
  await assign(one, "program_coordinator");
  assert.equal((await open(one)).role, "program_coordinator");
  assert.equal(
    (await staff.query(api.portals.session, {})).workspaces.length,
    2,
  );
  const userId = (await db.run((ctx) => ctx.db.query("users").unique()))._id;
  await db.mutation(internal.portals.revoke, { userId, programId: one });
  await assert.rejects(open(one));
  assert.equal((await open(two)).institutionId, b);
  await db.run((ctx) => ctx.db.patch(b, { active: false }));
  await assert.rejects(open(two));
  await assert.rejects(assign(two));
  assert.equal((await staff.query(api.portals.session, {})).kind, "unassigned");
  await db.run((ctx) => ctx.db.patch(userId, { status: "suspended" }));
  assert.equal((await staff.query(api.portals.session, {})).kind, "blocked");
  assert.equal(
    (await db.run((ctx) => ctx.db.query("students").collect())).length,
    0,
  );
});
test("unknown sign-ins cannot bootstrap a profile, self-assign staff, or access student documents", async (t) => {
  const { db, user, school, program, assign } = make(t);
  await assert.rejects(db.query(api.portals.session, {}));
  const manual = user("user_Manual"),
    registration = user("user_Signup");
  assert.equal((await manual.query(api.portals.session, {})).kind, "unlinked");
  for (const call of [api.students.ensure, api.users.ensure])
    await assert.rejects(manual.mutation(call, {}), /registration first/);
  assert.equal(
    (
      await user("user_Manual", { emailVerified: false }).query(
        api.portals.session,
        {},
      )
    ).kind,
    "verification_required",
  );
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = async (url) => {
    const id = new URL(url).searchParams.get("user_id");
    return Response.json([
      {
        id,
        created_at: clock,
        updated_at: clock,
        last_sign_in_at: clock,
        primary_email_address_id: "one",
        email_addresses: [
          {
            id: "one",
            email_address: "test@example.test",
            verification: { status: "verified" },
          },
        ],
        unsafe_metadata:
          id === "user_Signup"
            ? { registrationSource: "continua-student", role: "staff" }
            : {},
      },
    ]);
  };
  assert.equal(await manual.action(api.clerkSync.activateSignup, {}), false);
  assert.equal(
    await registration.action(api.clerkSync.activateSignup, {}),
    true,
  );
  assert.equal(
    await registration.action(api.clerkSync.activateSignup, {}),
    true,
  );
  assert.equal(
    (await registration.query(api.portals.session, {})).kind,
    "student",
  );
  assert.equal(
    (await db.run((ctx) => ctx.db.query("students").collect())).length,
    1,
  );
  const programId = await program(await school("Test"));
  await assign(programId);
  await assert.rejects(
    registration.query(api.portals.workspace, { programId }),
  );
  await assert.rejects(
    db.mutation(internal.users.assignStaff, {
      clerkUserId: "user_Signup",
      role: "program_director",
      programId,
    }),
  );
});

const course = {
  collegeId: "123456",
  term: "Spring 2028",
  code: "MATH 3",
  title: "Applied Mathematics",
  units: 3,
  unitSystem: "semester",
  grade: "",
  lab: "No lab",
  status: "Planned",
};
const correction = {
  target: { kind: "school", school: "Long Beach City College" },
  uploadedAt: 7,
  key: "course-0",
  previous: null,
  values: { grade: "A" },
  note: "Verified against page one",
};
async function withRecords(t) {
  const setup = make(t);
  const { db, user } = setup;
  async function add(subject) {
    return db.run(async (ctx) => {
      const userId = await ctx.db.insert("users", {
        role: "student",
        status: "active",
        tokenIdentifier: issuer + "|" + subject,
        clerkUserId: subject,
        createdAt: 1,
        updatedAt: 1,
      });
      return ctx.db.insert("students", {
        schemaVersion: 3,
        userId,
        revision: 0,
        firstName: "Alex",
        lastName: "Example",
        completedAt: 4,
        contactConsent: true,
        documentConsent: true,
        documentConsentAt: 1,
        schools: [lbccId],
        pathways: [generic],
      });
    });
  }
  const id = await add("user_One");
  await add("user_Two");
  const fileId = await db.run(async (ctx) => {
    await ctx.db.insert("collegeDirectory", {
      unit: course.collegeId,
      name: correction.target.school,
      search: "college",
    });
    const storageId = await ctx.storage.store(new Blob(["synthetic"]));
    return ctx.db.insert("transcripts", {
      studentId: id,
      school: correction.target.school,
      collegeId: course.collegeId,
      file: {
        storageId,
        uploadedAt: 7,
        size: 9,
        name: "private.pdf",
        checkedKind: "school",
        reading: {
          method: "reducto",
          pages: 2,
          holder: "Example, Alex",
          clues: [],
          record: {
            kind: "lbcc",
            courses: [
              {
                campus: "LBCC",
                term: "Fall 2026",
                units: 4,
                code: "ANATOMY 1",
                page: 1,
              },
            ],
            awards: [
              {
                title: "Science",
                field: "other",
                level: "AS",
                date: "2025-02",
                page: 2,
              },
            ],
          },
        },
      },
    });
  });
  return {
    ...setup,
    id,
    fileId,
    first: user("user_One"),
    second: user("user_Two"),
  };
}
test("student record corrections are versioned, reversible, private and separate from extracted evidence", async (t) => {
  const { db, first, second, fileId } = await withRecords(t);
  const read = async () =>
    (await first.query(api.records.mine, {})).documents[0].items.find(
      (i) => i.key === "course-0",
    );
  assert.equal((await read()).values.grade, "");
  assert.equal((await second.query(api.records.mine, {})).documents.length, 0);
  await assert.rejects(second.mutation(api.records.correct, correction));
  for (const values of [
    { score: "78" },
    { grade: "A++" },
    { page: "3" },
    { units: "-2" },
    { storageId: "123" },
    { campus: "Invented School" },
  ])
    await assert.rejects(
      first.mutation(api.records.correct, { ...correction, values }),
    );
  await first.mutation(api.records.correct, correction);
  const current = await read();
  assert.equal(current.values.grade, "A");
  assert.equal(current.original.grade, "");
  assert.equal(
    (await db.run((ctx) => ctx.db.get(fileId))).file.reading.record.courses[0]
      .grade,
    undefined,
  );
  await assert.rejects(
    first.mutation(api.records.correct, correction),
    /changed/,
  );
  await first.mutation(api.records.correct, {
    ...correction,
    reset: true,
    previous: current.change.at,
  });
  assert.equal((await read()).values.grade, "");
  await db.run(async (ctx) =>
    ctx.db.patch(fileId, {
      file: { ...(await ctx.db.get(fileId)).file, uploadedAt: 8 },
    }),
  );
  await assert.rejects(
    first.mutation(api.records.correct, correction),
    /changed/,
  );
});
test("course plans respect directory IDs, ownership, current versions, repeat terms and later transcripts", async (t) => {
  const { first, second, db, fileId } = await withRecords(t);
  const mine = () => first.query(api.records.mine, {});
  const create = (overrides) =>
    first.mutation(api.records.saveCourse, {
      course: { ...course, ...overrides },
    });
  for (const change of [
    { collegeId: "234567" },
    { grade: "A" },
    { units: 0 },
    { status: "Completed" },
    { code: "anatomy1", term: "Fall 2026" },
    { code: "ANATOMY-001", term: "Fall 2026" },
  ])
    await assert.rejects(create(change));
  const id = await create({});
  await assert.rejects(create({ code: "math3" }), /already/);
  await assert.rejects(create({ code: "MATH 003" }), /already/);
  const { updatedAt } = (await mine()).plans[0];
  const args = {
    id,
    updatedAt,
    course: { ...course, term: defaultTerm(), status: "In progress" },
  };
  await assert.rejects(second.mutation(api.records.saveCourse, args));
  await assert.rejects(
    second.mutation(api.records.removeCourse, { id, updatedAt }),
  );
  await assert.rejects(
    first.mutation(api.records.saveCourse, {
      ...args,
      course: { ...args.course, term: "Spring 2098" },
    }),
    /taking now/,
  );
  await first.mutation(api.records.saveCourse, args);
  await assert.rejects(first.mutation(api.records.saveCourse, args));
  await create({ term: "Fall 2025", code: "MATH 4" });
  const { rows } = rowsFor(await mine());
  assert.deepEqual(
    groupRows(rows)[0].terms.map((t) => t.term),
    [...new Set([defaultTerm(), "Fall 2026", "Fall 2025"])].sort(
      (a, b) => termIndex(b) - termIndex(a),
    ),
  );
  assert.equal(rows.find((r) => r.id === id).status, "In progress");
  await db.run(async (ctx) => {
    const { file } = await ctx.db.get(fileId);
    file.reading.record.courses.push({
      code: course.code,
      term: args.course.term,
      grade: "B",
      units: 3,
      page: 2,
      campus: "LBCC",
    });
    await ctx.db.patch(fileId, { file });
  });
  const after = rowsFor(await mine());
  assert.equal(after.rows.length, 3);
  assert.equal(after.reconciled[0].id, id);
  await first.mutation(api.records.removeCourse, {
    id,
    updatedAt: after.reconciled[0].updatedAt,
  });
  assert.equal(rowsFor(await mine()).reconciled.length, 0);
  assert.deepEqual(["", "IP", "I", "W", "F", "A"].map(statusFor), [
    "Grade pending",
    "In progress",
    "Grade pending",
    "Withdrawn",
    "No credit",
    "Completed",
  ]);
});
test("only a selected workspace can see a shared read-only projection and revocation is live", async (t) => {
  const { first, db, id, school, program, staff, assign, user } =
    await withRecords(t);
  const programId = await program(await school(lbccId)),
    other = await program(await school("other"));
  await assign(programId);
  const roster = () => staff.query(api.records.roster, { programId });
  assert.deepEqual(await roster(), []);
  await assert.rejects(first.query(api.records.roster, { programId }));
  await assert.rejects(
    first.mutation(api.records.setShared, { programId: other, enabled: true }),
  );
  await first.mutation(api.records.correct, correction);
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const [{ shareId }] = await roster();
  const read = () => staff.query(api.records.shared, { programId, shareId });
  const record = await read();
  assert.equal(record.documents[0].items[0].values.grade, "A");
  assert.doesNotMatch(
    JSON.stringify(record),
    /private.pdf|storageId|holder|Example, Alex|email|userId|tokenIdentifier|documentConsent/,
  );
  await assert.rejects(staff.mutation(api.records.correct, correction));
  await assert.rejects(
    staff.query(api.records.shared, { programId: other, shareId }),
  );
  await assign(other);
  assert.equal(
    await staff.query(api.records.shared, { programId: other, shareId }),
    null,
  );
  await db.run((ctx) => ctx.db.patch(id, { documentConsent: false }));
  assert.equal(await read(), null);
  await db.run((ctx) => ctx.db.patch(id, { documentConsent: true }));
  await first.mutation(api.records.setShared, { programId, enabled: false });
  assert.equal(await read(), null);
  assert.deepEqual(await roster(), []);
  assert.equal(
    destination("student", "student", primary, true, "/student/record", ""),
    portals.student + "/record",
  );
});
test("document rows distinguish program history, awards, score corrections, and volunteer hours", async (t) => {
  const { first, db, id } = await withRecords(t);
  await db.run(async (ctx) => {
    const file = async (checkedKind, reading) => ({
      name: "sample.pdf",
      size: 9,
      storageId: await ctx.storage.store(new Blob(["sample"])),
      checkedKind,
      uploadedAt: 8,
      reading: { method: "reducto", pages: 2, clues: [], ...reading },
    });
    await ctx.db.insert("teasTranscripts", {
      studentId: id,
      file: await file("teas", {
        record: {
          kind: "teas",
          courses: [],
          exams: [{ date: "2026-04-10", score: 81, page: 1 }],
        },
      }),
    });
    await ctx.db.insert("supplementalDocuments", {
      studentId: id,
      label: "Volunteer letter",
      requirement: { program: generic, key: "hours" },
      file: await file("supplemental", {
        clues: [{ kind: "hours", page: 1, hours: 78 }],
      }),
    });
  });
  const update = {
    ...correction,
    target: { kind: "teas" },
    key: "exam-0",
    uploadedAt: 8,
  };
  await assert.rejects(
    first.mutation(api.records.correct, {
      ...update,
      values: { score: "101" },
    }),
  );
  await first.mutation(api.records.correct, {
    ...update,
    values: { score: "89.3" },
  });
  const { documents } = await first.query(api.records.mine, {});
  assert.equal(
    documents[0].items.find((i) => i.key === "award-0").values.title,
    "Science",
  );
  const exam = documents[1].items.find((i) => i.key === "exam-0");
  assert.equal(exam.original.score, "81");
  assert.equal(exam.values.score, "89.3");
  assert.deepEqual(documents[2].linked, [generic]);
  assert.match(documents[2].requirement, /volunteer/i);
  assert.equal(
    documents[2].items.find((i) => i.key === "clue-0").values.hours,
    "78",
  );
});

test("only active terms count toward courses in progress", () => {
  const asOf = new Date("2026-11-25T12:00:00Z");
  assert.equal(currentStatus("In progress", "Winter 2027", asOf), "Planned");
  assert.equal(currentStatus("In progress", "Fall 2026", asOf), "In progress");
  assert.equal(
    currentStatus("In progress", "Fall 2025", asOf),
    "Grade pending",
  );
  assert.equal(
    currentStatus("Grade pending", "Fall 2026", asOf),
    "Grade pending",
  );
  assert.equal(currentStatus("Completed", "Fall 2025", asOf), "Completed");
  assert.equal(studentReturnPath("?view=record"), "/student/record");
  assert.equal(studentReturnPath("?view=https://other.example"), "/student");
});

test("audit retains the prior grade and all manual versions, including after removal", async (t) => {
  const { first, second, id, db } = await withRecords(t);
  const get = async (user) =>
    (
      await user.query(api.records.history, {
        paginationOpts: { numItems: 12, cursor: null },
      })
    ).page;
  const change = async (values, reset = false) => {
    const previous =
      (await first.query(api.records.mine, {})).documents[0].items.find(
        (i) => i.key === "course-0",
      ).change?.at ?? null;
    await first.mutation(api.records.correct, {
      ...correction,
      previous,
      values,
      reset,
    });
  };
  await change({ grade: "B" });
  await change({ grade: "A" });
  await change({}, true);
  const manualId = await first.mutation(api.records.saveCourse, { course });
  const version = async () => ({
    id: manualId,
    updatedAt: (await first.query(api.records.mine, {})).plans[0].updatedAt,
  });
  await first.mutation(api.records.saveCourse, {
    ...(await version()),
    course: { ...course, units: 5 },
  });
  await first.mutation(api.records.removeCourse, await version());
  const pages = await get(first);
  assert.deepEqual(
    pages.map((e) => e.action),
    ["Removed", "Edited", "Added", "Restored", "Corrected", "Corrected"],
  );
  assert.equal(pages[0].before.units, "5");
  assert.equal(pages[1].before.units, "3");
  assert.equal(pages[3].before.grade, "A");
  assert.equal(pages[3].after.grade, "");
  assert.equal(pages[4].before.grade, "B");
  assert.equal((await get(second)).length, 0);
  const actor = (await db.run((ctx) => ctx.db.get(id))).userId;
  const rows = await db.run((ctx) => ctx.db.query("recordHistory").collect());
  assert.ok(rows.every((r) => r.actorId === actor && r.studentId === id));
});

test("course syllabi require ownership, current consent, an exact course and the current upload version", async (t) => {
  const { first, second, db, id } = await withRecords(t);
  const ref = {
    school: correction.target.school,
    key: correction.key,
    uploadedAt: 7,
    previous: null,
  };
  const args = { course: ref, previous: null };
  const auth = async (user, a = args) =>
    user.query(internal.syllabi.authorize, a);
  const data = await auth(first);
  assert.equal(data.code, "ANATOMY 1");
  await assert.rejects(auth(second));
  await assert.rejects(
    auth(first, { ...args, course: { ...ref, key: "award-0" } }),
  );
  await assert.rejects(
    auth(first, { ...args, course: { ...ref, uploadedAt: 88 } }),
  );
  const storageId = await db.run((ctx) =>
    ctx.storage.store(new Blob(["%PDF-test"], { type: "application/pdf" })),
  );
  const attach = () =>
    first.mutation(internal.syllabi.attach, {
      ...args,
      storageId,
      studentId: id,
      consentAt: 1,
    });
  await attach();
  await assert.rejects(attach());
  const saved = (await first.query(api.records.mine, {})).syllabi[0];
  assert.equal(saved.storageId, undefined);
  const version = { id: saved.id, uploadedAt: saved.uploadedAt };
  await assert.rejects(second.action(api.syllabi.download, version));
  await assert.rejects(second.mutation(api.syllabi.remove, version));
  assert.equal(
    new TextDecoder().decode(await first.action(api.syllabi.download, version)),
    "%PDF-test",
  );
  await first.mutation(api.syllabi.remove, version);
  assert.equal((await first.query(api.records.mine, {})).syllabi.length, 0);
  await db.run((ctx) => ctx.db.patch(id, { documentConsent: false }));
  await assert.rejects(auth(first), /Allow document/);
});

test("unfinished setup permits private planning only in development", async (t) => {
  const { db, id, first } = await withRecords(t);
  await db.run((ctx) =>
    ctx.db.patch(id, { completedAt: undefined, currentStep: "colleges" }),
  );
  assert.equal((await first.query(api.records.mine, {})).setupPending, true);
  await assert.rejects(first.query(api.records.sharing, {}), /setup/);
  assert.equal((await db.run((ctx) => ctx.db.get(id))).currentStep, "colleges");
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  await assert.rejects(first.query(api.records.mine, {}), /setup/);
});

async function poolSetup(t) {
  const setup = await withRecords(t),
    { db, user, program, school } = setup;
  const college = await school(lbccId),
    programId = await program(college),
    sibling = await program(college, "lvn-rn"),
    other = await program(await school("other"));
  const clients = [];
  for (const role of ["counselor", "program_director", "program_coordinator"]) {
    const clerkUserId = "user_P" + clients.length;
    await db.mutation(internal.users.assignStaff, {
      clerkUserId,
      programId,
      role,
    });
    clients.push(user(clerkUserId));
  }
  const pool = async (client = clients[0], id = programId) =>
    (
      await client.query(api.staff.pool, {
        programId: id,
        paginationOpts: { cursor: null, numItems: 12 },
      })
    ).page;
  const backfill = () =>
    db.mutation(internal.staff.backfillInterests, { cursor: null });
  return { ...setup, programId, sibling, other, clients, pool, backfill };
}
test("the staff pool pages past filtered records and rechecks access after a grant changes", async (t) => {
  const { db, id, programId, backfill, first, clients } = await poolSetup(t);
  await db.run(async ({ db }) => {
    const { _id, _creationTime, userId, ...student } = await db.get(id);
    for (let i = 0; i < 13; i++) {
      const subject = "user_PoolPage" + i;
      const user = await db.insert("users", {
        tokenIdentifier: issuer + "|" + subject,
        clerkUserId: subject,
        status: "active",
        role: "student",
        tester: i < 12,
        createdAt: 1,
        updatedAt: 1,
      });
      await db.insert("students", { ...student, userId: user });
    }
  });
  await backfill();
  const read = async () => {
    const rows = [];
    let cursor = null;
    for (let i = 0; i < 4; i++) {
      const response = await clients[1].query(api.staff.pool, {
        programId,
        paginationOpts: { cursor, numItems: 12 },
      });
      rows.push(...response.page);
      if (response.isDone) return rows;
      cursor = response.continueCursor;
    }
    assert.fail("Staff pagination did not complete");
  };
  const privateRows = await read();
  assert.equal(privateRows.length, 3);
  assert.equal(new Set(privateRows.map((r) => r.id)).size, 3);
  assert.ok(
    privateRows.every((r) => r.recordAccess === "limited" && !r.continuaId),
  );
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const visible = (await read()).filter((r) => r.recordAccess === "shared");
  assert.equal(visible.length, 1);
  assert.equal(visible[0].name, "Alex Example");
  await first.mutation(api.records.setShared, { programId, enabled: false });
  assert.ok(
    (await read()).every((r) => r.recordAccess === "limited" && !r.continuaId),
  );
});
test("a saved school appears at onboarding and removing it removes the prospect", async (t) => {
  const { pool, db, first, id } = await poolSetup(t);
  await db.run((ctx) =>
    ctx.db.patch(id, {
      completedAt: undefined,
      schools: [],
      pathways: [],
      currentStep: "colleges",
    }),
  );
  const profile = await first.query(api.onboarding.get, { version: 2 });
  const update = (revision, schools) =>
    first.mutation(api.onboarding.save, {
      revision,
      draft: { ...profile.draft, schools },
      intent: "draft",
      collegeNotice: 1,
    });
  await update(0, [lbccId]);
  const [row] = await pool();
  assert.equal(row.name, "Alex Example");
  assert.equal(row.attendedOn, null);
  assert.match(row.continuaId, /^C-/);
  assert.equal(row.stage, 1);
  assert.equal(row.programId, null);
  assert.equal(row.score, null);
  await update(1, []);
  assert.deepEqual(await pool(), []);
});
test("authorized GPA reviews save pending classes in both sets and staff can later remove them", async (t) => {
  const { db, first, programId, clients, pool, backfill } = await poolSetup(t);
  const { readRelease } = await import("../scripts/import-guide.mjs");
  const {
    guide: { colleges, ...guide },
  } = await readRelease();
  await db.run((ctx) =>
    ctx.db.insert("programGuides", { ...guide, publishedAt: 1 }),
  );
  await backfill();
  await first.mutation(api.records.saveCourse, { course });
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const row = (await pool()).find((row) => row.name === "Alex Example");
  const target = { programId, row: row.id };
  const profile = () => clients[1].query(api.applicantReview.profile, target);
  const data = await profile();
  const pending = data.courses.findIndex((c) => c.code === course.code);
  assert.ok(pending >= 0);
  assert.equal(data.canEdit, true);
  const review = {
    ...target,
    version: data.version,
    revision: 0,
    science: [pending],
    relevant: [pending],
    reason: "Verify planned course",
  };
  await assert.rejects(clients[0].mutation(api.applicantReview.save, review));
  await assert.rejects(
    clients[1].mutation(api.applicantReview.save, {
      ...review,
      science: [pending, pending],
    }),
  );
  await clients[1].mutation(api.applicantReview.save, review);
  const saved = await profile();
  assert.deepEqual(saved.history[0].values, [null, null]);
  assert.deepEqual(saved.selection, {
    science: [pending],
    relevant: [pending],
  });
  assert.match(saved.history[0].included[0], /Pending/);
  assert.deepEqual(saved.points, data.points);
  await clients[1].mutation(api.applicantReview.save, {
    ...review,
    revision: 1,
    science: [],
    relevant: [],
    reason: "Remove pending class",
  });
  assert.deepEqual((await profile()).selection, { science: [], relevant: [] });
});
test("school interest, consent, scoring and program membership are independent", async (t) => {
  const {
    db,
    first,
    id,
    programId,
    pool,
    backfill,
    clients,
    other,
    sibling,
    assign,
    staff,
  } = await poolSetup(t);
  await backfill();
  await backfill();
  assert.equal((await pool()).length, 2);
  assert.ok(
    (await pool()).every(
      (r) => r.name === "Private prospect" && r.score === null && r.stage === 2,
    ),
  );
  await assert.rejects(pool(first));
  await assert.rejects(pool(clients[0], other));
  await assign(sibling);
  assert.deepEqual(await pool(staff, sibling), []);
  const { readRelease } = await import("../scripts/import-guide.mjs");
  const {
    guide: { colleges, ...guide },
  } = await readRelease();
  await db.run(async (ctx) => {
    await ctx.db.insert("programGuides", { ...guide, publishedAt: 1 });
    await ctx.db.patch(id, {
      responses: [{ program: generic, choices: ["language"] }],
    });
  });
  await first.mutation(api.records.setShared, { programId, enabled: true });
  for (const client of clients) {
    const list = await pool(client),
      row = list.find((r) => r.name === "Alex Example");
    assert.ok(row.score.maximum > 0);
    assert.ok(row.score.projected > row.score.documented);
    assert.doesNotMatch(
      JSON.stringify(list),
      /private.pdf|language|storageId|studentId|email|clerkUserId/,
    );
    assert.equal(
      (await client.query(api.records.roster, { programId })).length,
      1,
    );
  }
  await first.mutation(api.records.setShared, { programId, enabled: false });
  assert.ok((await pool()).every((r) => r.score === null));
  const me = (await clients[0].query(api.portals.workspace, { programId }))
    .membershipId;
  await db.run((ctx) => ctx.db.patch(me, { paused: true }));
  await assert.rejects(pool());
});
test("application steps, submission and post-submission statuses use trusted events", async (t) => {
  const { db, id, programId, pool, backfill } = await poolSetup(t);
  await backfill();
  const change = (revision, step, status = "Draft") =>
    db.mutation(internal.staff.recordProgress, {
      studentId: id,
      programId,
      revision,
      cohort: "Fall 2027",
      step,
      status,
    });
  const row = async () => (await pool()).find((r) => r.cohort);
  await assert.rejects(change(0, 3, "Submitted"));
  await change(0, 0);
  assert.equal((await row()).stage, 3);
  await change(1, 2);
  assert.equal((await row()).stage, 4);
  assert.equal((await row()).detail, "Coursework");
  await assert.rejects(change(1, 4, "Submitted"));
  await change(2, 4, "Submitted");
  const submitted = await row();
  assert.equal(submitted.stage, 5);
  assert.ok(submitted.submittedAt);
  await change(3, 4, "In review");
  assert.equal((await row()).status, "In review");
  assert.equal((await row()).submittedAt, submitted.submittedAt);
  await assert.rejects(change(4, 1));
});
test("only the owner and assigned program director can read and write drafts", async (t) => {
  const { clients, programId, first, other, db } = await poolSetup(t);
  const owner = db;
  const criteria = [
    {
      title: "Coursework",
      proof: "Transcript",
      mode: "add",
      maximum: 5,
      bands: [{ label: "Completed lab", points: 2 }],
    },
  ];
  const save = (actor, revision, id = programId) =>
    actor.mutation(
      actor === owner ? internal.staff.ownerSaveRules : api.staff.saveRules,
      { programId: id, revision, criteria },
    );
  await assert.rejects(save(first, 0));
  await assert.rejects(save(clients[0], 0, other));
  for (const [i, client] of clients.entries()) {
    if (i === 1) await save(client, i);
    else {
      await assert.rejects(save(client, i), /Admin access/);
      await save(owner, i);
    }
    await client.mutation(api.staff.updateCheck, {
      programId,
      item: "keyboard",
      state: "reviewed",
      reference: "Sample 1",
      revision: i,
    });
  }
  await assert.rejects(save(owner, 0), /changed/);
  const board = await clients[0].query(api.staff.board, { programId });
  assert.equal(board.rules.revision, 0);
  assert.equal(
    (await clients[1].query(api.staff.board, { programId })).rules.revision,
    3,
  );
  assert.equal(
    (await owner.query(internal.staff.ownerBoard, { programId })).rules
      .revision,
    3,
  );
  assert.deepEqual(board.rules.published, []);
  assert.equal(board.checks[0].state, "reviewed");
  assert.equal(
    board.events.filter((e) => e.action.includes("draft")).length,
    3,
  );
  await assert.rejects(
    clients[1].mutation(api.staff.updateCheck, {
      programId,
      item: "fake",
      state: "blocked",
      reference: "example",
      revision: 0,
    }),
  );
});
test("Clerk staff linking requires a matching active verified identity and a manual program grant", async (t) => {
  const { db, program, school, user } = make(t);
  const programId = await program(await school("school"));
  const target = {
    programId,
    displayName: "Sample Reviewer",
    role: "counselor",
    clerkUserId: "user_Pending",
    expectedEmail: "test@example.test",
  };
  const client = user(target.clerkUserId);
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  let active = false,
    student = false;
  globalThis.fetch = async (url) => {
    assert.equal(new URL(url).searchParams.get("user_id"), target.clerkUserId);
    return Response.json([
      {
        id: target.clerkUserId,
        primary_email_address_id: "addr",
        email_addresses: [
          {
            id: "addr",
            email_address: "test@example.test",
            verification: { status: active ? "verified" : "unverified" },
          },
        ],
        unsafe_metadata: student
          ? { registrationSource: "continua-student" }
          : {},
      },
    ]);
  };
  const link = (input = target) =>
    db.action(internal.clerkSync.linkInvitedStaff, input);
  await assert.rejects(link());
  active = true;
  await assert.rejects(
    link({ ...target, expectedEmail: "wrong@example.test" }),
  );
  student = true;
  await assert.rejects(link());
  student = false;
  assert.equal((await client.query(api.portals.session, {})).kind, "unlinked");
  await link();
  await link();
  const session = await client.query(api.portals.session, {});
  assert.equal(session.kind, "staff");
  assert.equal(session.workspaces.length, 1);
  assert.equal(
    (await db.run((ctx) => ctx.db.query("students").collect())).length,
    0,
  );
});

test("only the owner creates intakes, preserving snapshots for seat and attendance events", async (t) => {
  const { clients, programId, other, first, db, id, pool, backfill, user } =
    await poolSetup(t);
  const owner = db;
  const settings = {
    name: "Fall 2027",
    seats: 4,
    opens: "2027-02-08",
    closes: "2027-02-12",
    confirmBy: "2027-05-01",
    session: true,
    sessionDate: "2027-05-15",
    location: "Sample classroom",
  };
  const make = (who, args = {}) =>
    who.mutation(internal.staff.saveCohort, {
      programId,
      revision: 0,
      ruleRevision: 1,
      settings,
      ...args,
    });
  const rules = {
    programId,
    revision: 0,
    criteria: [
      {
        title: "ZIP",
        mode: "chooseOne",
        maximum: 3,
        proof: "Current residential ZIP",
        policy: {
          kind: "zip",
          codes: "00123",
          source: "Synthetic pool",
          asOf: "2026-01-01",
          approved: true,
        },
        bands: [{ label: "ZIP match", points: 3 }],
      },
    ],
    requirements: [
      {
        title: "Eligibility",
        kind: "gpa",
        minimum: 2.5,
        due: "application",
        evidence: "College transcripts",
        conditional: false,
      },
    ],
  };
  await owner.mutation(internal.staff.ownerSaveRules, rules);
  const staffFunctions = await import("../convex/staff.ts");
  assert.equal(staffFunctions.saveCohort.isInternal, true);
  assert.ok(!staffFunctions.saveCohort.isPublic);
  assert.equal(staffFunctions.ownerSaveRules.isInternal, true);
  assert.equal(staffFunctions.ownerBoard.isInternal, true);
  await assert.rejects(
    make(owner, { settings: { ...settings, seats: 0 } }),
    /seats/,
  );
  await assert.rejects(make(owner, { ruleRevision: 0 }), /changed/);
  await make(owner);
  await assert.rejects(
    make(owner, { settings: { ...settings, name: " fall  2027  " } }),
    /already/,
  );
  await owner.mutation(internal.staff.ownerSaveRules, {
    ...rules,
    revision: 1,
    requirements: [{ ...rules.requirements[0], minimum: 3.1 }],
  });
  await make(owner, { revision: 1, settings: { ...settings, seats: 1 } });
  await assert.rejects(make(owner, { revision: 1 }), /changed/);
  const board = () => clients[0].query(api.staff.board, { programId });
  const view = await board();
  assert.equal(
    (await owner.query(internal.staff.ownerBoard, { programId })).rules
      .requirements[0].minimum,
    3.1,
  );
  assert.equal(view.rules.requirements.length, 0);
  assert.equal(view.cohorts[0].snapshot.requirements[0].minimum, 2.5);
  assert.equal(view.cohorts[0].settings.seats, 1);
  await backfill();
  const progress = (revision, status, request) =>
    db.mutation(internal.staff.recordProgress, {
      programId,
      studentId: id,
      revision,
      cohort: settings.name,
      step: 4,
      status,
      ...(request ? { request } : {}),
    });
  await progress(0, "Submitted");
  await assert.rejects(progress(1, "Accepted"), /transition/);
  await progress(1, "In review");
  for (const status of ["Needs information", "Reviewed"])
    await assert.rejects(progress(2, status), /transition/);
  const row = async () =>
    (await pool()).find((r) => r.cohort === settings.name);
  const submitted = (await row()).submittedAt;
  assert.equal((await row()).status, "In review");
  const setLegacy = async (status) => {
    const current = await row();
    await db.run((ctx) =>
      ctx.db.patch(current.id, {
        status,
        request:
          status === "Needs information" ? "Prior evidence note" : undefined,
      }),
    );
  };
  await setLegacy("Needs information");
  assert.equal((await row()).status, "In review");
  assert.equal((await row()).request, undefined);
  await setLegacy("Reviewed");
  assert.equal((await row()).status, "In review");
  await progress(2, "Waitlisted");
  await progress(3, "Accepted");
  assert.equal((await board()).cohorts[0].held, 1);
  for (const status of ["Seat confirmed", "Session attended"]) {
    await assert.rejects(progress(4, status), /transition/);
    await setLegacy(status);
    assert.equal((await row()).status, "Accepted");
    assert.equal((await row()).attendedOn, null);
  }
  assert.equal((await row()).submittedAt, submitted);
  assert.equal((await board()).cohorts[0].held, 1);
  assert.equal((await row()).stage, 5);
});

test("one documented score across tracker, comparison and authorized staff, with independent cohort releases", async (t) => {
  const { db, id, first, fileId, programId, clients, pool, backfill } =
    await poolSetup(t);
  const { publish, readRelease } = await import("../scripts/import-guide.mjs");
  const { confirmedRecords } = await import("../src/onboarding/confirmed.ts");
  const { compareSaved } = await import("../src/onboarding/estimate.ts");
  const { reviewEstimate } =
    await import("../src/onboarding/reviewEstimate.ts");
  const { selectedPlans } = await import("../convex/intake.ts");
  await publish(db);
  await db.mutation(internal.admin.setupPilot, {});
  await db.run(async (ctx) => {
    await ctx.db.patch(id, {
      responses: [{ program: generic, choices: ["hours", "language"] }],
    });
    const transcript = (await ctx.db.get(fileId)).file;
    const record = transcript.reading.record;
    const attempt = record.courses[0];
    record.courses = [
      { ...attempt, grade: "A" },
      { ...attempt, code: "PHYSIOLOGY 1", grade: "B" },
    ];
    record.total = { units: 8, points: 28, page: 1 };
    await ctx.db.patch(fileId, { file: transcript });
    async function file(kind, reading) {
      return {
        storageId: await ctx.storage.store(new Blob(["synthetic"])),
        name: kind + ".pdf",
        uploadedAt: 8,
        size: 9,
        checkedKind: kind,
        reading: { method: "text", pages: 1, clues: [], ...reading },
      };
    }
    await ctx.db.insert("teasTranscripts", {
      studentId: id,
      file: await file("teas", {
        record: {
          kind: "teas",
          courses: [],
          exams: [{ page: 1, date: "2026-09-04", score: 95 }],
        },
      }),
    });
    await ctx.db.insert("supplementalDocuments", {
      studentId: id,
      label: "Volunteer site letter with hours on letterhead",
      requirement: { program: generic, key: "hours" },
      file: await file("supplemental", {
        clues: [{ kind: "hours", hours: 155, page: 1 }],
      }),
    });
  });
  await backfill();
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const admit = async (name, ruleRevision) => {
    await db.mutation(internal.staff.saveCohort, {
      programId,
      revision: 0,
      ruleRevision,
      settings: {
        name,
        opens: "2027-02-08",
        closes: "2027-02-12",
        confirmBy: "",
        session: false,
        sessionDate: "",
        location: "",
        seats: 10,
      },
    });
    await db.mutation(internal.staff.recordProgress, {
      programId,
      studentId: id,
      revision: 0,
      cohort: name,
      step: 1,
      status: "Draft",
    });
  };
  const rowFor = async (name) =>
    (await pool()).find(
      (row) => row.cohort === name && row.name === "Alex Example",
    );
  const verify = async (name, expected) => {
    const profile = await first.query(api.onboarding.get, { version: 2 });
    const [plan] = selectedPlans(profile.draft, profile.programRules);
    const live = await db.query(api.guides.get, {
      slug: plan.guideSlug,
      ...(plan.cohort ? { cohort: plan.cohort } : {}),
    });
    const path = live.program.paths[0];
    assert.equal(path.digest, plan.digest);
    assert.equal(path.cohort, name);
    const rows = await db.query(api.guides.catalog, {
      slug: plan.guideSlug,
      version: live.catalogVersion,
    });
    const index = Object.fromEntries(
      rows.map((r) => [
        r.college,
        Object.fromEntries(r.subjects.map((s) => [s.descriptor, s.approvals])),
      ]),
    );
    const catalog = {
      index,
      school: live.program.school,
      guidance: live.guidance,
      pathName: path.name,
    };
    const tracker = confirmedRecords(profile, plan.id);
    const score = reviewEstimate(
      compareSaved(
        path,
        tracker.files,
        tracker.choices,
        catalog,
        undefined,
        plan.id,
      ),
      tracker.choices,
    );
    const saved = confirmedRecords(profile);
    const comparison = compareSaved(path, saved.files, saved.choices, catalog);
    const staff = (await rowFor(name)).score;
    assert.deepEqual(
      [score.documented, comparison.subtotal, staff.documented],
      [expected, expected, expected],
    );
    assert.equal(
      comparison.results.reduce((sum, r) => sum + (r.points ?? 0), 0),
      expected,
    );
    assert.equal(staff.maximum, score.maximum);
    assert.equal(staff.maximum, comparison.possible);
    assert.equal(score.projected, staff.projected);
    assert.equal(
      score.projected,
      expected + 1,
      "language selection remains projected only",
    );
    return score;
  };
  await admit("Fall 2027", 0);
  // Reproduce an existing deployment with no archived reference or questionnaire.
  await db.run(async (ctx) => {
    const guide = await ctx.db.query("programGuides").unique();
    delete guide.guidance.calculation;
    await ctx.db.patch(guide._id, { guidance: guide.guidance });
    const old = await ctx.db
      .query("programRuleVersions")
      .withIndex("by_program_revision", (q) => q.eq("programId", programId))
      .unique();
    await ctx.db.patch(old._id, { reference: undefined });
  });
  assert.equal((await rowFor("Fall 2027")).score, null);
  const install = (target) =>
    db.mutation(internal.guides.installCalculation, { target });
  await assert.rejects(install("kindred-shark-107"), /Unexpected/);
  const installed = await install("abundant-crocodile-963");
  assert.equal(installed.cohorts[0].documented, 30);
  assert.deepEqual(await install("abundant-crocodile-963"), installed);
  await verify("Fall 2027", 62);
  // The B+ changes the science band from 20 to 25. Course evidence, the
  // student tracker, comparison and authorized pool use the same scale.
  const setGrade = (grade) =>
    db.run(async (ctx) => {
      const file = (await ctx.db.get(fileId)).file;
      file.reading.record.courses[1].grade = grade;
      await ctx.db.patch(fileId, { file });
    });
  await setGrade("B+");
  await verify("Fall 2027", 67);
  const target = await rowFor("Fall 2027");
  const graded = await clients[1].query(api.applicantReview.profile, {
    programId,
    row: target.id,
  });
  assert.equal(graded.courses.find((c) => c.grade === "B+").value, 3.3);
  assert.equal(graded.points.documented, 67);
  await setGrade("B");
  const { rules } = await clients[1].query(api.staff.board, { programId });
  rules.criteria.find((c) => c.sourceKey === "points-teas").bands[0].points =
    24;
  await clients[1].mutation(api.staff.saveRules, {
    programId,
    revision: 0,
    criteria: rules.criteria,
    requirements: rules.requirements,
  });
  await verify("Fall 2027", 62);
  await clients[1].mutation(api.staff.confirmRules, { programId, revision: 1 });
  await admit("Next intake", 1);
  await verify("Next intake", 56);
  assert.equal((await rowFor("Fall 2027")).score.documented, 62);
  // Change a guide-level scoring setting without changing any rubric band.
  const { guide } = await readRelease();
  guide.guidance.scoring.revision = "shorter-exam-window";
  guide.guidance.scoring.teasMonths = 2;
  await db.mutation(internal.guides.publish, guide);
  await admit("Short window", 2);
  await verify("Short window", 32);
  // Even after the current guide shortens the exam window, a student
  // planning for either earlier cohort sees its own rule and guide version.
  for (const [name, points] of [
    ["Next intake", 56],
    ["Fall 2027", 62],
  ]) {
    await db.run((ctx) =>
      ctx.db.patch(id, { cohorts: [{ program: generic, name }] }),
    );
    await verify(name, points);
  }
  assert.equal((await rowFor("Next intake")).score.documented, 56);
  assert.equal((await rowFor("Fall 2027")).score.documented, 62);
  const checks = await db.query(internal.guides.checkCalculationRelease, {});
  assert.deepEqual(checks.cohorts.map((c) => c.revision).sort(), [0, 1, 2]);
  await first.mutation(api.records.setShared, { programId, enabled: false });
  assert.ok((await pool()).every((row) => row.score === null));
});

async function atReview(t) {
  const setup = await poolSetup(t);
  const { db, first, id } = setup;
  await db.run((ctx) =>
    ctx.db.patch(id, {
      completedAt: undefined,
      currentStep: "review",
      transcriptCoverage: "complete",
      dateOfBirth: "2000-01-01",
      phone: "+13105550123",
      mailing: {
        street: "1 Example Way",
        city: "Long Beach",
        state: "CA",
        zip: "90801",
      },
    }),
  );
  const { draft } = await first.query(api.onboarding.get, { version: 2 });
  const save = (revision, intent, patch = {}, recordNotice = 2) =>
    first.mutation(api.onboarding.save, {
      draft: { ...draft, ...patch },
      revision,
      intent,
      collegeNotice: 1,
      ...(recordNotice ? { recordNotice } : {}),
    });
  const grants = () => db.run((ctx) => ctx.db.query("recordShares").collect());
  const sharing = () => first.query(api.records.sharing, {});
  return { ...setup, save, grants, sharing };
}

test("finishing onboarding appears in the default staff pool without an info session or a backfill", async (t) => {
  const { initial, filterPool } = await import("../src/staff/model.ts");
  const { db, pool, save, programId, clients, first } = await atReview(t);
  await save(0, "finish");
  assert.equal(
    await db.run((ctx) => ctx.db.query("programAttendance").first()),
    null,
  );
  for (const viewer of clients) {
    const rows = await pool(viewer);
    const visible = (patch = {}) =>
      filterPool(rows, { ...initial, ...patch }, null, false);
    assert.equal(visible().length, 1);
    const [row] = visible();
    assert.equal(row.name, "Alex Example");
    assert.equal(row.programId, programId);
    assert.equal(row.status, "Ready to apply");
    assert.equal(row.stage, 2);
    assert.equal(row.attendedOn, null);
    assert.deepEqual(visible({ attendance: "absent", stage: "2" }), [row]);
    assert.deepEqual(visible({ attendance: "attended" }), []);
  }
  await assert.rejects(pool(first), /Program access/);
});

test("disclosed completion shares only the selected program and gives its staff read-only access", async (t) => {
  const {
    first,
    db,
    clients,
    id,
    programId,
    sibling,
    assign,
    staff,
    save,
    grants,
    sharing,
    pool,
  } = await atReview(t);
  const roster = () => clients[0].query(api.records.roster, { programId });
  await assign(sibling);
  await save(0, "draft");
  assert.deepEqual(await roster(), []);
  assert.deepEqual(await grants(), []);
  await assert.rejects(
    save(1, "finish", { documentConsent: false }),
    /processing/,
  );
  assert.deepEqual(await grants(), []);
  await save(1, "finish");
  const [grant] = await grants();
  assert.equal(grant.recordNotice, 2);
  assert.equal(grant.pathway, generic);
  assert.equal(grant.programId, programId);
  assert.equal((await sharing())[0].shared, true);
  assert.deepEqual(
    await staff.query(api.records.roster, { programId: sibling }),
    [],
  );
  const [{ shareId }] = await roster();
  const read = () =>
    clients[0].query(api.records.shared, { programId, shareId });
  const [row] = await pool();
  assert.equal(row.name, "Alex Example");
  assert.equal(row.stage, 2);
  assert.equal(
    await staff.query(api.records.shared, { programId: sibling, shareId }),
    null,
  );
  await assert.rejects(clients[0].mutation(api.records.correct, correction));
  await db.run(async (ctx) => {
    for (const [program, label] of [
      [generic, "Current proof"],
      [lbccId + ":lvn-rn", "Sibling proof"],
      [null, "Unrelated private file"],
    ]) {
      const storageId = await ctx.storage.store(new Blob(["sample"]));
      await ctx.db.insert("supplementalDocuments", {
        studentId: id,
        label,
        ...(program ? { requirement: { program, key: "language" } } : {}),
        file: {
          name: "hidden-original.pdf",
          size: 6,
          storageId,
          uploadedAt: 2,
          checkedKind: "supplemental",
        },
      });
    }
  });
  await first.mutation(api.records.correct, correction);
  const projection = await read();
  assert.match(JSON.stringify(projection), /Current proof/);
  assert.doesNotMatch(
    JSON.stringify(projection),
    /Sibling proof|Unrelated private file|hidden-original|private.pdf|storageId|holder|tokenIdentifier|phone|email/,
  );
  assert.equal((await first.query(api.records.mine, {})).documents.length, 4);
  await save(2, "edit", { preferredFirstName: "Ace" });
  assert.deepEqual(await grants(), [grant]);
  for (const patch of [{ documentConsent: false }, { contactConsent: false }]) {
    await assert.rejects(
      save(3, "edit", patch, null),
      /Remove the selected pathways/,
    );
    assert.deepEqual(await grants(), [grant]);
    assert.ok(await read());
  }
  await save(3, "edit", { pathways: [] });
  assert.deepEqual(await grants(), []);
  assert.equal(await read(), null);
  await save(4, "edit", { pathways: [], documentConsent: false }, null);
  assert.deepEqual(await grants(), []);
});

test("completion grants admission previews and scoped personal information by default without an individual switch", async (t) => {
  const { save, programId, clients, pool, first, db, id } = await atReview(t);
  await save(0, "finish");
  const [row] = await pool(clients[1]);
  const target = { programId, row: row.id };
  const get = (client) => client.query(api.applicantReview.profile, target);
  const d = await get(clients[1]);
  assert.equal(d.access, "shared");
  assert.equal(
    (await first.query(api.records.sharing, {}))[0].needsNotice,
    false,
  );
  assert.equal(
    (await first.query(api.records.sharing, {}))[0].needsContact,
    false,
  );
  assert.ok(d.files.length > 0);
  assert.ok(d.files.every((f) => f.available && f.key && f.previewOnly));
  assert.equal(d.personal.continuaId, row.continuaId);
  assert.equal(d.personal.name, row.name);
  assert.match(d.personal.mailing, /Example Way/);
  await assert.rejects(
    first.mutation(api.records.setPdfAccess, {
      programId,
      key: d.files[0].key,
      enabled: false,
    }),
    /Individual file settings/,
  );
  assert.equal((await get(clients[1])).files[0].available, true);
  assert.ok(d.personal.phone);
  assert.ok(!("dateOfBirth" in d.personal));
  const limited = await get(clients[0]);
  assert.equal(limited.access, "counselor");
  assert.ok(limited.files.every((f) => !f.available && !f.key));
  assert.deepEqual(limited.personal, {
    name: row.name,
    continuaId: row.continuaId,
  });
  await assert.rejects(
    first.mutation(api.records.setShared, { programId, enabled: false }),
    /managed/,
  );
  await db.run((ctx) => ctx.db.patch(id, { contactConsent: false }));
  assert.equal((await get(clients[1])).personal.email, undefined);
  assert.equal((await get(clients[1])).access, "contact");
  assert.equal(
    (await first.query(api.records.sharing, {}))[0].needsContact,
    true,
  );
  await save(1, "edit", { pathways: [] }, null);
  assert.equal(await get(clients[1]), null);
});
test("older clients and existing private selections stay private, new pathways share and removal ends access", async (t) => {
  const { save, grants, sharing, programId, sibling, db, first } =
    await atReview(t);
  await save(0, "finish", {}, null);
  assert.deepEqual(await grants(), []);
  assert.equal((await sharing())[0].shared, false);
  await save(1, "edit");
  assert.deepEqual(await grants(), []);
  const added = { pathways: [generic, lbccId + ":lvn-rn"] };
  await save(2, "edit", added);
  const [grant] = await grants();
  assert.equal(grant.programId, sibling);
  assert.equal(
    (await sharing()).find((o) => o.programId === programId).shared,
    false,
  );
  await first.mutation(api.records.setShared, { enabled: true, programId });
  assert.equal((await grants()).length, 2);
  await save(3, "edit");
  assert.deepEqual(
    (await grants()).map((g) => g.programId),
    [programId],
  );
  await first.mutation(api.records.setShared, { enabled: false, programId });
  await save(4, "edit");
  assert.deepEqual(await grants(), []);
  await db.run((ctx) => ctx.db.patch(sibling, { active: false }));
  await save(5, "edit", added);
  assert.deepEqual(await grants(), []);
});

test("multiple selected pathways get independent grants and inactive workspaces cannot read a record", async (t) => {
  const { save, grants, sharing, programId, db, clients, sibling } =
    await atReview(t);
  await save(0, "finish", { pathways: [generic, lbccId + ":lvn-rn"] });
  assert.deepEqual(
    new Set((await grants()).map((g) => g.programId)),
    new Set([programId, sibling]),
  );
  const [{ shareId }] = await clients[0].query(api.records.roster, {
    programId,
  });
  await db.run((ctx) => ctx.db.patch(programId, { active: false }));
  assert.equal(
    (await sharing()).find((w) => w.programId === programId).shared,
    false,
  );
  await assert.rejects(
    clients[0].query(api.records.shared, { programId, shareId }),
  );
  await save(1, "edit", { schools: [], pathways: [] });
  assert.deepEqual(await grants(), []);
});

async function withIntakes(t) {
  const state = await atReview(t);
  const { db, programId, sibling, first } = state;
  const { readRelease } = await import("../scripts/import-guide.mjs");
  const { initializeRules } = await import("../convex/programRelease.ts");
  const {
    guide: { colleges, ...guide },
  } = await readRelease();
  await db.run(async (ctx) => {
    await ctx.db.insert("programGuides", { ...guide, publishedAt: 1 });
    for (const program of [programId, sibling])
      await initializeRules(ctx, await ctx.db.get(program));
  });
  const create = (programId, name, opens, closes, ruleRevision = 0) =>
    db.mutation(internal.staff.saveCohort, {
      programId,
      revision: 0,
      ruleRevision,
      settings: {
        name,
        opens,
        closes,
        seats: 9,
        confirmBy: "",
        session: false,
        sessionDate: "",
        location: "",
      },
    });
  const profile = () => first.query(api.onboarding.get, { version: 2 });
  return { ...state, profile, create };
}
test("Pathways saves one published term per program, validates dates and keeps the draft private until completion", async (t) => {
  const { db, id, programId, sibling, create, save, profile, grants } =
    await withIntakes(t);
  const bridge = lbccId + ":lvn-rn";
  const fall = { program: generic, name: "Fall 2034" };
  const spring = { program: bridge, name: "Spring 2035" };
  await db.run((ctx) => ctx.db.patch(id, { currentStep: "pathways" }));
  await create(programId, "Fall 2035", "2035-01-01", "2035-02-01");
  await create(programId, fall.name, "2034-02-01", "2034-02-10");
  await create(programId, "Fall 2005", "2005-01-01", "2005-02-01");
  await create(sibling, spring.name, "2034-07-01", "2034-08-01");
  const rule = (await profile()).programRules.find((r) => r.id === generic);
  assert.deepEqual(rule.cohorts, [
    { name: fall.name, opens: "2034-02-01", closes: "2034-02-10" },
    { name: "Fall 2035", opens: "2035-01-01", closes: "2035-02-01" },
  ]);
  assert.equal(rule.cohort, undefined);
  await assert.rejects(save(0, "next"), /Choose a cohort/);
  for (const cohorts of [
    [{ ...fall, name: "Fall 2005" }],
    [{ ...fall, name: spring.name }],
    [spring],
    [fall, fall],
    [{ ...fall, name: "Made up" }],
  ])
    await assert.rejects(save(0, "draft", { cohorts }), /cohort/);
  const data = { pathways: [generic, bridge], cohorts: [fall, spring] };
  await save(0, "draft", data);
  assert.deepEqual((await profile()).draft.cohorts, data.cohorts);
  assert.deepEqual(await grants(), []);
  await save(1, "next", data);
  const saved = await profile();
  assert.equal(saved.step, "documents");
  assert.equal(
    saved.programRules.find((p) => p.id === bridge).window.name,
    spring.name,
  );
  assert.equal(
    saved.programRules.find((p) => p.id === generic).window.name,
    fall.name,
  );
  await save(2, "back", data);
  await save(3, "draft", { pathways: [bridge] });
  assert.deepEqual((await profile()).draft.cohorts, [spring]);
  assert.deepEqual(
    await db.run((ctx) => ctx.db.query("applicationProgress").collect()),
    [],
  );
});
test("A target term pins the student and staff to its released rules without starting or replacing an application", async (t) => {
  const { db, id, programId, create, first, profile, save, pool } =
    await withIntakes(t);
  const fall = { program: generic, name: "Fall 2033" },
    spring = { program: generic, name: "Spring 2034" };
  await create(programId, fall.name, "2033-01-01", "2033-02-10");
  const { rules } = await db.query(internal.staff.ownerBoard, { programId });
  rules.criteria = rules.criteria.filter(
    (c) => c.sourceKey !== "points-language",
  );
  await db.mutation(internal.staff.ownerSaveRules, {
    programId,
    revision: 0,
    criteria: rules.criteria,
    requirements: rules.requirements,
  });
  await db.mutation(internal.staff.ownerConfirmRules, {
    programId,
    revision: 1,
  });
  await create(programId, spring.name, "2033-07-01", "2033-07-31", 1);
  await db.run((ctx) =>
    ctx.db.patch(id, { completedAt: 1, currentStep: undefined, pathways: [] }),
  );
  const changes = {
    cohorts: [fall],
    responses: [{ program: generic, choices: ["language"] }],
  };
  await save(0, "edit", changes);
  const plan = (await profile()).programRules.find((r) => r.id === generic);
  const guide = await db.query(api.guides.get, {
    slug: plan.guideSlug,
    cohort: fall.name,
  });
  assert.equal(guide.program.paths[0].digest, plan.digest);
  assert.equal(guide.program.paths[0].cohort, fall.name);
  assert.equal(plan.revision, 0);
  assert.equal(
    (await first.query(api.records.mine, {})).programs[0].cohort,
    fall.name,
  );
  assert.equal(
    (await db.query(api.guides.get, { slug: plan.guideSlug })).program.paths[0]
      .cohort,
    spring.name,
  );
  assert.equal(
    await db.query(api.guides.get, {
      slug: plan.guideSlug,
      cohort: "Unpublished",
    }),
    null,
  );
  const [planned] = await pool();
  assert.equal(planned.stage, 2);
  assert.equal(planned.cohort, fall.name);
  assert.equal(planned.submittedAt, null);
  assert.ok(planned.score.projected > planned.score.documented);
  assert.equal(
    (await db.run((ctx) => ctx.db.query("applicationProgress").collect()))
      .length,
    0,
  );
  await save(1, "edit", { ...changes, cohorts: [spring] });
  assert.equal(
    (await profile()).programRules.find((p) => p.id === generic).revision,
    1,
  );
  assert.deepEqual((await profile()).draft.responses[0].choices, []);
  const [next] = await pool();
  assert.equal(next.cohort, spring.name);
  assert.equal(next.score.maximum, planned.score.maximum - 1);
  await db.mutation(internal.staff.recordProgress, {
    programId,
    studentId: id,
    cohort: fall.name,
    step: 0,
    revision: 0,
    status: "Draft",
  });
  const [started] = await pool();
  assert.equal(started.stage, 3);
  assert.equal(started.cohort, fall.name);
  assert.equal(started.score.maximum, planned.score.maximum);
  assert.deepEqual((await profile()).draft.cohorts, [spring]);
});

test("A sole public term is saved automatically, stays private until shared and survives closing", async (t) => {
  const { db, id, first, create, profile, programId, save, pool } =
    await withIntakes(t);
  await create(programId, "Spring 2038", "2037-07-03", "2037-07-10");
  await db.run((ctx) => ctx.db.patch(id, { currentStep: "pathways" }));
  await save(0, "next");
  const preferred = [{ program: generic, name: "Spring 2038" }];
  assert.deepEqual((await profile()).draft.cohorts, preferred);
  assert.equal((await pool())[0].cohort, null);
  await db.run((ctx) =>
    ctx.db.patch(id, { completedAt: 1, currentStep: undefined }),
  );
  await first.mutation(api.records.setShared, { programId, enabled: true });
  assert.equal(
    (await first.query(api.records.sharing, {}))[0].cohort,
    preferred[0].name,
  );
  assert.equal((await pool())[0].cohort, preferred[0].name);
  await db.run(async (ctx) => {
    const row = await ctx.db.query("programCohorts").unique();
    await ctx.db.patch(row._id, {
      settings: { ...row.settings, opens: "2010-01-01", closes: "2010-02-01" },
    });
  });
  await create(programId, "Fall 2038", "2038-02-03", "2038-02-10");
  await save(1, "edit", { preferredFirstName: "Alex" }, null);
  const rule = (await profile()).programRules.find((r) => r.id === generic);
  assert.equal(rule.cohort, preferred[0].name);
  assert.deepEqual(
    rule.cohorts.map((c) => c.name),
    ["Fall 2038"],
  );
  await save(2, "edit", { cohorts: [{ program: generic, name: "Fall 2038" }] });
  await assert.rejects(save(3, "edit", { cohorts: preferred }), /unavailable/);
  assert.equal((await pool())[0].cohort, "Fall 2038");
});

async function applicationFixture(t) {
  const state = await withIntakes(t);
  const { db, first, id, programId, fileId } = state;
  const { calendarDay } = await import("../convex/applicationModel.ts");
  const when = (days) =>
    calendarDay(Date.now() + days * 86400000, "America/Los_Angeles");
  await state.create(programId, "Intake A", when(-1), when(5));
  const cohortId = await db.run(async (ctx) => {
    const s = await ctx.db.get(id);
    await ctx.db.patch(s.userId, { email: "test@example.test" });
    await ctx.db.patch(id, {
      completedAt: 5,
      pathways: [generic],
      responses: [{ program: generic, choices: [] }],
      documentConsent: true,
      documentConsentAt: 1,
    });
    const file = (await ctx.db.get(fileId)).file;
    const record = file.reading.record;
    const attempt = record.courses[0];
    record.courses = [
      "ANATOMY 1",
      "PHYSIOLOGY 1",
      "BIOLOGY 2",
      "ENGL 1",
      "STAT 1",
    ].map((code) => ({
      ...attempt,
      code,
      grade: "A",
      term: "Fall " + (new Date().getFullYear() - 1),
    }));
    record.total = { units: 20, points: 80, page: 1 };
    const pdf = async (text) =>
      ctx.storage.store(new Blob([text], { type: "application/pdf" }));
    file.storageId = await pdf("synthetic");
    await ctx.db.patch(fileId, { file });
    await ctx.db.insert("teasTranscripts", {
      studentId: id,
      file: {
        ...file,
        storageId: await pdf("synthetic"),
        name: "exam.pdf",
        checkedKind: "teas",
        reading: {
          method: "text",
          pages: 1,
          clues: [],
          record: {
            kind: "teas",
            courses: [],
            exams: [{ page: 1, date: when(-15), score: 95 }],
          },
        },
      },
    });
    for (const program of [generic, lbccId + ":lvn-rn"])
      await ctx.db.insert("supplementalDocuments", {
        studentId: id,
        requirement: { program, key: "proof:custom" },
        label: program === generic ? "Optional evidence" : "Other program only",
        file: {
          ...file,
          storageId: await pdf("synthetic"),
          name: "extra.pdf",
          checkedKind: "supplemental",
          reading: { method: "text", pages: 1, clues: [] },
        },
      });
    return (await ctx.db.query("programCohorts").first())._id;
  });
  const form = { studentNumber: "TEST123", attendedOn: when(0), extras: [] };
  const preview = () => first.query(api.applications.review, { cohortId });
  const saveDraft = (revision, step, patch = {}) =>
    first.mutation(api.applications.save, {
      cohortId,
      revision,
      step,
      form: { ...form, ...patch },
    });
  const submit = (version, patch = {}) =>
    first.mutation(api.applications.submit, {
      version,
      cohortId,
      signature: "Alex Example",
      certify: true,
      ...patch,
    });
  return { ...state, cohortId, form, when, preview, submit, saveDraft };
}
test("application packet reuses only relevant files, submits once and keeps a receipt", async (t) => {
  const {
    first,
    second,
    db,
    cohortId,
    programId,
    saveDraft,
    preview,
    submit,
    clients,
    pool,
    backfill,
  } = await applicationFixture(t);
  await backfill();
  assert.equal(
    (await first.query(api.applications.list, {})).terms[0].cohortId,
    cohortId,
  );
  const seen = await preview();
  assert.equal(seen.options.length, 3);
  assert.equal(seen.packet.files.length, 2);
  assert.equal(seen.issues.length, 2);
  assert.ok(!JSON.stringify(seen).includes("storageId"));
  await saveDraft(0, 1);
  assert.equal((await pool()).find((r) => r.cohort === "Intake A").stage, 4);
  await assert.rejects(saveDraft(0, 2), /changed/);
  await saveDraft(1, 4, {
    extras: [seen.options.find((o) => !o.required).key],
  });
  const view = await preview();
  assert.equal(view.packet.files.length, 3);
  assert.deepEqual(view.issues, []);
  await assert.rejects(submit(view.version, { certify: false }), /Confirm/);
  await assert.rejects(
    submit(view.version, { signature: "Other" }),
    /legal name/,
  );
  const [progressId, retry] = await Promise.all([
    submit(view.version),
    submit(view.version),
  ]);
  assert.equal(retry, progressId);
  assert.equal(await submit(view.version), progressId);
  const row = (await pool()).find((r) => r.cohort === "Intake A");
  assert.equal(row.stage, 5);
  assert.equal(row.packetId, undefined);
  const admissions = (await pool(clients[1])).find(
    (r) => r.cohort === "Intake A",
  );
  assert.equal(admissions.packetId, progressId);
  assert.ok(!JSON.stringify(admissions).includes("@example.test"));
  const copy = await first.query(api.applications.submitted, { progressId });
  assert.equal(copy.status, "Submitted");
  assert.deepEqual(copy.packet, view.packet);
  const snapshots = await db.run((ctx) =>
    ctx.db.query("applicationAcademics").collect(),
  );
  assert.equal(snapshots.length, 1);
  assert.equal(snapshots[0].progressId, progressId);
  const target = { programId, row: progressId };
  assert.equal(
    await clients[0].query(api.applicantReview.profile, target),
    null,
  );
  const staffView = await clients[1].query(api.applicantReview.profile, target);
  assert.deepEqual(
    staffView.files.map((f) => f.key),
    view.packet.files.map((f) => f.key),
  );
  assert.deepEqual(staffView.history, []);
  await assert.rejects(
    second.query(api.applications.submitted, { progressId }),
  );
  await assert.rejects(
    clients[0].query(api.applications.submitted, { progressId, asStaff: true }),
  );
  assert.deepEqual(
    await clients[1].query(api.applications.submitted, {
      progressId,
      asStaff: true,
    }),
    copy,
  );
  assert.equal(
    (await db.run((ctx) => ctx.db.query("applicationPackets").collect()))
      .length,
    1,
  );
});

test("application packet enforces dates, the session year, eligibility and evidence coverage on the server", async (t) => {
  const { db, cohortId, id, when, saveDraft, preview, submit, first } =
    await applicationFixture(t);
  const dates = (opens, closes) =>
    db.run(async (ctx) => {
      const c = await ctx.db.get(cohortId);
      await ctx.db.patch(cohortId, {
        settings: { ...c.settings, opens, closes },
        revision: c.revision + 1,
      });
    });
  await dates(when(1), when(5));
  await saveDraft(0, 4);
  let view = await preview();
  assert.equal(view.period, "Upcoming");
  await assert.rejects(submit(view.version), /not open/);
  await dates(when(-5), when(-1));
  assert.equal((await preview()).period, "Closed");
  await assert.rejects(saveDraft(1, 4), /closed/);
  await assert.rejects(submit(view.version), /not open/);
  await dates(when(-1), when(1));
  await saveDraft(1, 4, { attendedOn: "2019-01-05" });
  view = await preview();
  assert.match(view.issues.join(" "), /session in/);
  await assert.rejects(submit(view.version), /session in/);
  await saveDraft(2, 4);
  await db.run((ctx) => ctx.db.patch(id, { transcriptCoverage: "partial" }));
  view = await preview();
  assert.match(view.issues.join(" "), /every college/);
  await assert.rejects(submit(view.version));
  await db.run(async (ctx) => {
    await ctx.db.patch(id, { transcriptCoverage: "complete" });
    const exam = await ctx.db.query("teasTranscripts").unique();
    exam.file.reading.record.exams[0].score = 55;
    await ctx.db.patch(exam._id, { file: exam.file });
  });
  view = await preview();
  assert.ok(
    view.packet.conditions.some(
      (x) => x.state === "blocked" && x.title.includes("TEAS"),
    ),
  );
  await assert.rejects(submit(view.version));
  assert.equal(
    (await first.query(api.applications.list, {})).submitted.length,
    0,
  );
});
test("application packet detects replaced evidence and keeps the reviewed PDF after removal", async (t) => {
  const {
    db,
    id,
    first,
    second,
    clients,
    saveDraft,
    preview,
    submit,
    fileId,
    pool,
    profile,
  } = await applicationFixture(t);
  await saveDraft(0, 4);
  const before = await preview();
  await db.run(async (ctx) => {
    const { file } = await ctx.db.get(fileId);
    await ctx.db.patch(fileId, { file: { ...file, uploadedAt: 8 } });
  });
  await assert.rejects(submit(before.version), /changed/);
  const ready = await preview();
  const progressId = await submit(ready.version);
  const key = ready.packet.files.find((f) => f.name === "private.pdf").key;
  const ref = { progressId, key };
  const get = (client, extra = {}) =>
    client.action(api.applications.download, { ...ref, ...extra });
  await assert.rejects(get(second));
  await assert.rejects(get(first, { key: "not-here" }));
  await assert.rejects(get(clients[0], { asStaff: true }));
  await first.mutation(api.transcripts.remove, {
    target: correction.target,
    uploadedAt: 8,
  });
  assert.equal(
    (await profile()).documents.find((d) => d.target.kind === "school").file,
    null,
  );
  const { syncInterests } = await import("../convex/poolInterests.ts");
  await db.run(async (ctx) => {
    await ctx.db.patch(id, { firstName: "Changed", schools: [], pathways: [] });
    await syncInterests(ctx, id, []);
  });
  assert.equal(
    (await first.query(api.applications.list, {})).submitted.length,
    1,
  );
  const row = (await pool(clients[2])).find((x) => x.packetId === progressId);
  assert.equal(row.name, "Alex Example");
  for (const pdf of [
    await get(first),
    await get(clients[1], { asStaff: true }),
  ])
    assert.equal(new TextDecoder().decode(pdf), "synthetic");
  const downloads = await db.run((ctx) =>
    ctx.db.query("applicantDownloads").collect(),
  );
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].progressId, progressId);
  assert.equal(downloads[0].key, key);
});
test("application packet cannot mix cohorts or sign an unavailable file", async (t) => {
  const {
    db,
    first,
    second,
    cohortId,
    programId,
    create,
    when,
    saveDraft,
    preview,
    submit,
    fileId,
  } = await applicationFixture(t);
  await create(programId, "Another intake", when(30), when(35));
  const other = (await first.query(api.applications.list, {})).terms.find(
    (x) => x.cohortId !== cohortId,
  );
  await assert.rejects(
    saveDraft(0, 4, { extras: ["ineligible-key"] }),
    /optional file changed/,
  );
  await saveDraft(0, 3, { extras: ["ineligible-key"] });
  assert.match((await preview()).issues.join(" "), /optional file changed/);
  await assert.rejects(submit((await preview()).version));
  await saveDraft(1, 4);
  const view = await preview();
  for (const [client, term] of [
    [first, other.cohortId],
    [second, cohortId],
  ]) {
    const review = await client.query(api.applications.review, {
      cohortId: term,
    });
    assert.equal(review.packet.form.studentNumber, "");
    assert.equal(review.revision, 0);
  }
  await db.run(async (ctx) =>
    ctx.storage.delete((await ctx.db.get(fileId)).file.storageId),
  );
  await assert.rejects(submit(view.version), /File unavailable/);
  assert.equal(
    (await db.run((ctx) => ctx.db.query("applicationFiles").collect())).length,
    0,
  );
});
test("application packet keeps optional upload intent across drafts but requires a current, readable PDF to review", async (t) => {
  const { db, preview, saveDraft, submit, id } = await applicationFixture(t);
  const start = await preview();
  const pending = start.uploads.find((o) => !o.required);
  assert.match(pending.target.label, /high school/i);
  const extras = [pending.key];
  await saveDraft(0, 3, { extras });
  const draft = await preview();
  assert.deepEqual(draft.packet.form.extras, extras);
  assert.equal(draft.packet.files.length, 2);
  assert.ok(draft.readiness.documentIssues.length);
  await assert.rejects(saveDraft(1, 4, { extras }), /Upload/);
  await assert.rejects(submit(draft.version), /Review/);
  await saveDraft(1, 2, { extras });
  await assert.rejects(saveDraft(2, 4, { extras }), /Upload/);
  const storageId = await db.run(async (ctx) => {
    const storageId = await ctx.storage.store(
      new Blob(["synthetic"], { type: "application/pdf" }),
    );
    const file = {
      name: "proof.pdf",
      storageId,
      uploadedAt: 12,
      size: 9,
      checkedKind: "supplemental",
      reading: {
        method: "text",
        pages: 1,
        clues: [{ kind: "school", page: 1 }],
      },
    };
    await ctx.db.insert("supplementalDocuments", {
      studentId: id,
      label: pending.target.label,
      file,
    });
    return storageId;
  });
  const uploaded = await preview();
  assert.equal(uploaded.uploads.length, 0);
  assert.equal(uploaded.packet.files.length, 2);
  const key = uploaded.options.find((o) => o.name === "proof.pdf").key;
  const updateProof = async (clues) =>
    db.run(async (ctx) => {
      const proof = (
        await ctx.db.query("supplementalDocuments").collect()
      ).find((d) => d.file.storageId === storageId);
      proof.file.reading.clues = clues;
      await ctx.db.patch(proof._id, { file: proof.file });
    });
  await updateProof([]);
  await assert.rejects(
    saveDraft(2, 4, { extras: [key] }),
    /optional file changed/,
  );
  await updateProof([{ kind: "school", page: 1 }]);
  await saveDraft(2, 4, { extras: [key] });
  const view = await preview();
  assert.deepEqual(view.issues, []);
  assert.equal(view.packet.files.length, 3);
  await db.run((ctx) => ctx.storage.delete(storageId));
  const expired = await preview();
  assert.equal(expired.packet.files.length, 2);
  assert.ok(expired.readiness.documentIssues.length);
  await assert.rejects(submit(view.version), /optional file changed/);
  await assert.rejects(
    saveDraft(3, 4, { extras: [key] }),
    /optional file changed/,
  );
  await saveDraft(3, 4);
  assert.deepEqual((await preview()).issues, []);
});

test("application packet separates scoring GPA from minimums and keeps incomplete or repeated attempts out of matched counts", async (t) => {
  const { db, fileId, preview } = await applicationFixture(t);
  const patch = async (change) =>
    db.run(async (ctx) => {
      const { file } = await ctx.db.get(fileId);
      change(file.reading.record);
      await ctx.db.patch(fileId, { file });
    });
  await patch((r) => {
    r.total.points = 60;
    Object.assign(r.courses[2], { code: "MICRO 020", campus: "LACC" });
  });
  const scored = await preview();
  const micro = scored.packet.conditions[2];
  assert.match(micro.course.source, /MICRO 020 · Los Angeles City College/);
  assert.equal(micro.course.matched, true);
  assert.equal(micro.state, "review");
  assert.match(micro.course.note, /transfer/i);
  assert.equal(scored.packet.metrics[0].value, "4.00");
  assert.match(
    scored.packet.conditions.find((c) => c.title === "Cumulative GPA").detail,
    /3.00/,
  );
  await patch((r) => {
    r.courses.push({ ...r.courses[0], term: "Fall 2024" });
    delete r.courses[1].grade;
    r.courses[2].grade = "D";
  });
  const { packet } = await preview();
  assert.deepEqual(
    packet.conditions.slice(0, 3).map((c) => c.course.matched),
    [false, false, false],
  );
  assert.deepEqual(
    packet.conditions.slice(0, 3).map((c) => c.state),
    ["review", "blocked", "blocked"],
  );
});

test("application packet uses the college local date at both edges of a window", async () => {
  const { calendarDay, phase } = await import("../convex/applicationModel.ts");
  const status = (d) =>
    phase(
      calendarDay(Date.parse(d), "America/Los_Angeles"),
      "2027-02-08",
      "2027-02-12",
    );
  assert.equal(status("2027-02-08T07:59:59Z"), "Upcoming");
  assert.equal(status("2027-02-08T08:00:00Z"), "Open");
  assert.equal(status("2027-02-13T07:59:59Z"), "Open");
  assert.equal(status("2027-02-13T08:00:00Z"), "Closed");
});

test("application packet keeps bridge requirements separate from ADN and never shares pending answers", async (t) => {
  const {
    db,
    id,
    first,
    sibling,
    create,
    when,
    preview,
    saveDraft,
    pool,
    clients,
    cohortId,
  } = await applicationFixture(t);
  const program = lbccId + ":lvn-rn";
  await create(sibling, "Intake A", when(-1), when(5));
  const bridgeId = await db.run(
    async (ctx) =>
      (
        await ctx.db
          .query("programCohorts")
          .filter((q) => q.eq(q.field("programId"), sibling))
          .unique()
      )._id,
  );
  assert.equal(
    await first.query(api.applications.review, { cohortId: bridgeId }),
    null,
  );
  await db.run((ctx) =>
    ctx.db.patch(id, {
      pathways: [generic, program],
      responses: [
        { program: generic, choices: [] },
        { program, choices: [] },
      ],
    }),
  );
  const bridge = await first.query(api.applications.review, {
    cohortId: bridgeId,
  });
  assert.ok(bridge.issues.some((s) => /licen/i.test(s)));
  assert.ok(bridge.issues.some((s) => /high school/i.test(s)));
  assert.ok(!bridge.options.some((x) => x.title === "ATI TEAS"));
  assert.equal(bridge.packet.score, null);
  assert.deepEqual(bridge.packet.metrics, []);
  assert.ok(
    bridge.uploads.some((u) => u.required && /licen/i.test(u.target.label)),
  );
  assert.ok(bridge.packet.responses.every((x) => x.program === program));
  assert.equal((await preview()).packet.pathway, generic);
  await saveDraft(0, 1);
  const row = (await pool(clients[1])).find((r) => r.cohort === "Intake A");
  assert.ok(row && !row.packetId && !JSON.stringify(row).includes("TEST123"));
  await assert.rejects(
    clients[1].query(api.applications.submitted, {
      progressId: row.id,
      asStaff: true,
    }),
  );
  await db.run((ctx) => ctx.db.patch(id, { pathways: [program] }));
  assert.equal(await first.query(api.applications.review, { cohortId }), null);
  await assert.rejects(saveDraft(1, 4), /Pathways/);
});
test("application packet blocks unrelated program staff and revoked members", async (t) => {
  const {
    db,
    first,
    assign,
    sibling,
    programId,
    staff,
    saveDraft,
    preview,
    submit,
  } = await applicationFixture(t);
  await saveDraft(0, 4);
  const view = await preview();
  const progressId = await submit(view.version);
  const ref = { progressId, asStaff: true };
  await assign(sibling, "program_director");
  await assert.rejects(staff.query(api.applications.submitted, ref));
  await assign(programId, "program_director");
  await staff.query(api.applications.submitted, ref);
  const w = await staff.query(api.portals.workspace, { programId });
  await db.run((ctx) => ctx.db.patch(w.membershipId, { paused: true }));
  await assert.rejects(
    staff.action(api.applications.download, {
      ...ref,
      key: view.packet.files[0].key,
    }),
  );
  await assert.rejects(staff.query(api.applications.submitted, ref));
  assert.equal(
    (await first.query(api.applications.submitted, { progressId })).packet
      .cohort,
    "Intake A",
  );
});

test("application packet separates missing documents, blocked prerequisites and college review from the points estimate", async (t) => {
  const { db, fileId, preview, saveDraft, submit } =
    await applicationFixture(t);
  const start = await preview();
  assert.deepEqual(start.readiness.questionIssues, start.issues);
  assert.deepEqual(start.readiness.documentIssues, []);
  assert.equal(start.readiness.courseIndexes.length, 5);
  const courses = start.readiness.courseIndexes.map(
    (i) => start.packet.conditions[i],
  );
  assert.equal(courses.filter((c) => c.state === "matched").length, 2);
  assert.equal(courses.filter((c) => c.state === "review").length, 3);
  assert.equal(courses.filter((c) => c.course.matched).length, 5);
  assert.match(
    courses[0].course.source,
    /ANATOMY 1 · Long Beach City College · Fall .*Grade A/,
  );
  assert.match(courses[0].course.note, /lab/);
  assert.deepEqual(
    start.packet.metrics.map((m) => [m.value, m.points, m.maximum]),
    [
      ["4.00", 15, 15],
      ["4.00", 25, 25],
      ["95%", 30, 30],
    ],
  );
  assert.equal(
    start.breakdown.reduce((sum, r) => sum + r.documented, 0),
    start.packet.score.documented,
  );
  assert.equal(
    start.breakdown.reduce((sum, r) => sum + r.projected, 0),
    start.packet.score.projected,
  );
  assert.ok(start.packet.score.maximum > 0);
  await saveDraft(0, 4);
  await db.run(async (ctx) => {
    const exam = await ctx.db.query("teasTranscripts").unique();
    await ctx.db.delete(exam._id);
    const { file } = await ctx.db.get(fileId);
    file.reading.record.courses.splice(1, 1);
    await ctx.db.patch(fileId, { file });
  });
  const incomplete = await preview();
  assert.deepEqual(incomplete.readiness.questionIssues, []);
  assert.match(incomplete.readiness.documentIssues.join(" "), /TEAS/);
  assert.ok(
    incomplete.readiness.courseIndexes.some(
      (i) => incomplete.packet.conditions[i].state === "blocked",
    ),
  );
  assert.ok(incomplete.packet.score.documented < start.packet.score.documented);
  assert.ok(
    incomplete.uploads.some((u) => u.required && u.target.kind === "teas"),
  );
  await assert.rejects(saveDraft(1, 4), /TEAS/);
  await assert.rejects(submit(incomplete.version), /TEAS/);
});

test("application packet uses only a current check-in for the same applicant and program and binds it to the signature", async (t) => {
  const {
    db,
    first,
    id,
    programId,
    sibling,
    when,
    preview,
    saveDraft,
    submit,
  } = await applicationFixture(t);
  const checkIn = (programId, attendedOn) =>
    db.run((ctx) =>
      ctx.db.insert("programAttendance", {
        studentId: id,
        programId,
        attendedOn,
      }),
    );
  await saveDraft(0, 4);
  await checkIn(sibling, when(0));
  await checkIn(programId, when(1));
  await checkIn(programId, "2019-01-01");
  const manual = await preview();
  assert.equal(manual.packet.sessionRecorded, undefined);
  const online = await checkIn(programId, when(0));
  await db.run((ctx) => ctx.db.patch(online, { sessionMode: "Online" }));
  assert.equal((await preview()).packet.sessionRecorded, undefined);
  const entry = await checkIn(programId, when(0));
  const recorded = await preview();
  assert.equal(recorded.packet.sessionRecorded, true);
  assert.notEqual(recorded.version, manual.version);
  await assert.rejects(submit(manual.version), /changed/);
  await saveDraft(1, 4, { attendedOn: "2019-01-01" });
  const view = await preview();
  assert.equal(view.packet.form.attendedOn, when(0));
  assert.deepEqual(view.readiness.questionIssues, []);
  const progressId = await submit(view.version);
  await db.run((ctx) => ctx.db.delete(entry));
  const { packet } = await first.query(api.applications.submitted, {
    progressId,
  });
  assert.equal(packet.sessionRecorded, true);
  assert.equal(packet.form.attendedOn, when(0));
});

test("manual attendance populates a new student's real application preview and repeat visits choose the latest eligible date", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2027-01-13T20:30:00Z"));
  const { db, first, id, programId, cohortId, when, preview } =
    await applicationFixture(t);
  const { recordManual } = await import("../convex/sessionAttendance.ts");
  const token = "b".repeat(32),
    email = "continua-session-ab1234567890+clerk_test@example.com";
  const { ensureProfile } = await import("../convex/students.ts");
  const studentId = await db.run(async (ctx) => {
    const { userId } = await ctx.db.get(id);
    const { _id, _creationTime, ...template } = await ctx.db.get(userId);
    const fresh = await ctx.db.insert("users", {
      ...template,
      clerkUserId: "test_manual",
      tokenIdentifier: issuer + "|test_manual",
      email,
    });
    return ensureProfile(ctx, fresh);
  });
  const attend = async (day, mode, studentId, token, confirmation) =>
    db.run(async (ctx) => {
      const details = {
        date: when(day),
        start: "10:00",
        end: "11:30",
        mode,
        place: "Development test · LBCC ADN",
        link: mode === "Online" ? "https://example.test/meeting" : "",
      };
      const sessionId = await ctx.db.insert("infoSessions", {
        programId,
        revision: 2,
        closed: false,
        token,
        details,
        startsAt: Date.now() + day * 86400000 - 7200000,
        endsAt: Date.now() + day * 86400000 - 1800000,
        testCohortId: cohortId,
      });
      return recordManual(ctx, await ctx.db.get(studentId), {
        sessionId,
        programId,
        attendedOn: details.date,
        sessionMode: mode,
        firstName: "Mira",
        lastName: "Example",
        phone: "3105550142",
        confirmation,
        checkedInAt: Date.now(),
      });
    });
  await attend(0, "In person", studentId, token, "DEF123DEF123");
  assert.deepEqual(
    await db.query(internal.applications.manualTestPacket, { token, email }),
    { cohort: "Intake A", date: when(0), matches: true, recorded: true },
  );
  await assert.rejects(
    db.query(internal.applications.manualTestPacket, {
      token,
      email: "test@example.test",
    }),
    /Development/,
  );
  const { currentStep, completedAt } = await db.run((ctx) =>
    ctx.db.get(studentId),
  );
  assert.equal(currentStep, "personal-information");
  assert.equal(completedAt, undefined);
  const latest = await attend(
    -1,
    "In person",
    id,
    "c".repeat(32),
    "DEF123DEF124",
  );
  await attend(0, "Online", id, "d".repeat(32), "DEF123DEF125");
  await attend(-3, "In person", id, "e".repeat(32), "DEF123DEF126");
  const view = await preview();
  assert.equal(view.packet.sessionRecorded, true);
  assert.equal(view.packet.form.attendedOn, latest.attendedOn);
  assert.equal(
    (
      await first.query(api.applications.sessionPrefill, {
        token: "c".repeat(32),
      })
    ).date,
    latest.attendedOn,
  );
  const visits = await db.query(internal.infoSessions.findCode, {
    code: "DEF1-23DE-F126",
  });
  assert.deepEqual([visits.event, ...visits.others].map((v) => v.date).sort(), [
    when(-3),
    when(-1),
    when(0),
  ]);
});

test("QR check-in verifies ownership, credits the host once, and refreshes an existing application", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2027-01-13T20:30:00Z"));
  const {
    db,
    first,
    second,
    id,
    programId,
    sibling,
    cohortId,
    when,
    preview,
    saveDraft,
    submit,
  } = await applicationFixture(t);
  const token = "a".repeat(32);
  const details = {
    date: when(0),
    start: "11:00",
    end: "12:00",
    mode: "In person",
    place: "Room 5",
    link: "",
  };
  const sessionId = await db.mutation(internal.infoSessions.save, {
    programId,
    details,
    revision: 0,
  });
  await db.mutation(internal.infoSessions.change, {
    programId,
    sessionId,
    revision: 1,
    command: "activate",
    token,
  });
  const mine = () => first.query(api.infoSessions.mine, { token });
  await assert.rejects(db.query(api.infoSessions.mine, { token }));
  const profile = await mine();
  assert.equal(profile.kind, "form");
  assert.equal(profile.firstName, "Alex");
  const { firstName, lastName, phone, revision } = profile;
  const fields = {
    firstName,
    lastName,
    phone,
    revision,
    token,
    interestProgramId: programId,
    interestCohortId: cohortId,
  };
  const check = (patch = {}) =>
    first.action(api.infoSessions.checkIn, { ...fields, ...patch });
  await assert.rejects(
    check({ interestProgramId: sibling }),
    /current program/,
  );
  await assert.rejects(check({ phone: "123" }), /phone/);
  await assert.rejects(check({ studentId: id }));
  await assert.rejects(check({ firstName: "Wrong" }), /profile/);
  await saveDraft(0, 4, { attendedOn: "" });
  const before = await preview();
  assert.equal(before.packet.sessionRecorded, undefined);
  const prefill = (who) =>
    who.query(api.applications.sessionPrefill, { token });
  assert.equal(await prefill(first), null);
  const receipt = await check();
  assert.equal((await prefill(first)).date, when(0));
  assert.match(receipt.code, /^[A-F0-9]{12}$/);
  assert.deepEqual(await check(), receipt);
  assert.deepEqual((await mine()).receipt, receipt);
  await second.mutation(api.students.ensure, {});
  assert.equal(await prefill(second), null);
  assert.equal(
    (await second.query(api.infoSessions.mine, { token })).kind,
    "form",
  );
  const verify = (code) =>
    db.query(internal.infoSessions.verify, { programId, sessionId, code });
  assert.equal(await verify(receipt.code), receipt.at);
  assert.equal(await verify("bad"), null);
  assert.equal(
    (await db.query(internal.infoSessions.list, { programId }))[0].count,
    1,
  );
  assert.ok(
    !JSON.stringify(await db.query(api.infoSessions.show, { token })).includes(
      receipt.code,
    ),
  );
  const after = await preview();
  assert.equal(after.packet.form.attendedOn, when(0));
  assert.equal(after.packet.sessionRecorded, true);
  assert.notEqual(before.version, after.version);
  await assert.rejects(submit(before.version), /changed/);
  await db.mutation(internal.infoSessions.change, {
    programId,
    sessionId,
    revision: 2,
    command: "close",
    token: "",
  });
  assert.deepEqual(await check(), receipt);
  await assert.rejects(
    second.action(api.infoSessions.checkIn, fields),
    /only available/,
  );
  assert.equal((await preview()).packet.sessionRecorded, true);
});

test("the dev phone test creates one usable same-year session and refuses production", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-27T01:42:00Z"));
  const { db, programId, first, cohortId } = await applicationFixture(t);
  const token = "8".repeat(32);
  const run = () => db.mutation(internal.infoSessions.phoneTest, { token });
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  await assert.rejects(run(), /development/);
  process.env.CONVEX_CLOUD_URL = "https://abundant-crocodile-963.convex.cloud";
  const pilot = await run();
  assert.equal(pilot.date, "2026-12-26");
  assert.equal(pilot.cohort, "Intake A");
  assert.deepEqual(await run(), pilot);
  const { firstName, lastName, phone, revision, preferred } = await first.query(
    api.infoSessions.mine,
    { token },
  );
  assert.equal(preferred, pilot.cohort);
  assert.equal(
    await first.query(api.applications.sessionPrefill, { token }),
    null,
  );
  await first.action(api.infoSessions.checkIn, {
    token,
    firstName,
    lastName,
    phone,
    revision,
    interestProgramId: programId,
    interestCohortId: cohortId,
  });
  const field = await first.query(api.applications.sessionPrefill, { token });
  assert.equal(field.date, pilot.date);
  assert.equal(field.cohort, pilot.cohort);
  assert.equal(
    (await db.query(internal.infoSessions.list, { programId })).length,
    1,
  );
});
test("a December session gets its own dev test cohort when the intake opens next year", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-27T01:42:00Z"));
  const { db, programId, create } = await withIntakes(t);
  await create(programId, "Next year", "2027-01-01", "2027-02-01");
  const token = "9".repeat(32);
  const pilot = await db.mutation(internal.infoSessions.phoneTest, { token });
  assert.match(pilot.cohort, /QR test/);
  const rows = await db.run((ctx) =>
    ctx.db
      .query("programCohorts")
      .withIndex("by_program_term", (q) => q.eq("programId", programId))
      .collect(),
  );
  assert.equal(rows.length, 2);
  assert.equal(
    rows.find((r) => r.settings.name === "Next year").settings.opens,
    "2027-01-01",
  );
});

test("a shared Nursing form records one receipt for the chosen pathway and keeps unrelated programs out", async (t) => {
  t.mock.method(Date, "now", () => Date.parse("2027-01-13T20:30:00Z"));
  const {
    db,
    user,
    pool,
    clients,
    programId,
    first,
    sibling,
    create,
    when,
    preview,
    saveDraft,
    other,
  } = await applicationFixture(t);
  await create(sibling, "Bridge intake", when(-1), when(5));
  const bridgeId = await db.run(
    async (ctx) =>
      (
        await ctx.db
          .query("programCohorts")
          .withIndex("by_program_term", (q) => q.eq("programId", sibling))
          .unique()
      )._id,
  );
  const unrelated = await db.run(async (ctx) =>
    ctx.db.insert("programs", {
      institutionId: (await ctx.db.get(programId)).institutionId,
      name: "Dental Hygiene",
      code: "dental",
      active: true,
    }),
  );
  const token = "d".repeat(32);
  const details = {
    name: "  Nursing   overview ",
    date: when(0),
    start: "11:00",
    end: "12:00",
    mode: "In person",
    place: "Room 5",
    link: "",
  };
  const sessionId = await db.mutation(internal.infoSessions.save, {
    programId,
    details,
    revision: 0,
  });
  await db.mutation(internal.infoSessions.change, {
    programId,
    sessionId,
    token,
    command: "activate",
    revision: 1,
  });
  const shown = await db.query(api.infoSessions.show, { token });
  assert.equal(shown.name, "Nursing overview");
  assert.equal(shown.program, "Associate’s of Nursing");
  const { firstName, lastName, phone, revision, options } = await first.query(
    api.infoSessions.mine,
    { token },
  );
  assert.deepEqual(
    new Set(options.map((o) => o.id)),
    new Set([programId, sibling]),
  );
  const submit = (interestProgramId, interestCohortId) =>
    first.action(api.infoSessions.checkIn, {
      token,
      firstName,
      lastName,
      phone,
      revision,
      interestProgramId,
      interestCohortId,
    });
  for (const id of [other, unrelated])
    await assert.rejects(submit(id, null), /current program/);
  await saveDraft(0, 1, { attendedOn: "" });
  const receipt = await submit(sibling, bridgeId);
  assert.deepEqual(await submit(sibling, bridgeId), receipt);
  const field = await first.query(api.applications.sessionPrefill, { token });
  assert.equal(field.cohort, "Bridge intake");
  assert.equal((await preview()).packet.sessionRecorded, undefined);
  const rows = await db.run((ctx) =>
    ctx.db.query("programAttendance").collect(),
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].programId, sibling);
  // The existing ADN application and the bridge prospect belong to the
  // same student, but only the student's chosen pathway receives the code.
  const own = await first.query(api.records.mine, {});
  const clerkUserId = "user_BridgeCounselor";
  await db.mutation(internal.users.assignStaff, {
    clerkUserId,
    programId: sibling,
    role: "counselor",
  });
  const bridgeOfficer = user(clerkUserId);
  const bridge = (await pool(bridgeOfficer, sibling)).filter(
    (p) => p.continuaId === own.continuaId,
  );
  assert.equal(bridge.length, 1);
  assert.equal(bridge[0].cohort, "Bridge intake");
  assert.equal(bridge[0].attendedOn, details.date);
  assert.equal(bridge[0].score, null);
  assert.equal(bridge[0].recordAccess, "limited");
  const target = { programId: sibling, row: bridge[0].id };
  assert.equal(
    (await bridgeOfficer.query(api.applicantReview.receipts, target))[0].code,
    own.receipts[0].code,
  );
  assert.equal(
    await bridgeOfficer.query(api.applicantReview.profile, target),
    null,
  );
  const [draft] = (await pool(clients[1])).filter(
    (p) => p.cohort === "Intake A",
  );
  assert.equal(draft.attendedOn, null);
  assert.deepEqual(
    await clients[1].query(api.applicantReview.receipts, {
      programId,
      row: draft.id,
    }),
    [],
  );
});

test("legacy permissions require notice before broadening access and replacements invalidate old links", async (t) => {
  const { first, second, clients, programId, sibling, db, fileId, pool, id } =
    await applicationFixture(t);
  await db.run((ctx) =>
    ctx.db.patch(id, {
      contactConsent: true,
      contactConsentAt: 1,
      preferredFirstName: "Al",
      phone: "+13105550123",
      mailing: {
        street: "1 Example Way",
        city: "Long Beach",
        state: "CA",
        zip: "90801",
      },
    }),
  );
  assert.equal((await pool()).length, 0);
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const [counselor, director, coordinator] = clients;
  const row = (await pool(director)).find((r) => r.name === "Alex Example");
  const target = { programId, row: row.id };
  const profile = (viewer = director) =>
    viewer.query(api.applicantReview.profile, target);
  const initial = await profile();
  assert.equal(initial.access, "notice");
  assert.deepEqual(Object.keys(initial.personal).sort(), [
    "continuaId",
    "name",
  ]);
  assert.equal(initial.courses.length, 5);
  assert.equal(initial.exam.score, 95);
  assert.equal(initial.files.length, 3);
  assert.equal(
    initial.files[0].details.filter((i) => i.label === "Course").length,
    5,
  );
  assert.ok(initial.files.every((f) => !f.available && !f.key));
  assert.doesNotMatch(
    JSON.stringify(initial),
    /Other program only|private.pdf|storageId|holder|Example, Alex|@example.test/,
  );
  const choices = () => first.query(api.records.pdfAccess, { programId });
  const files = await choices();
  assert.equal(files.length, 3);
  const key = files.find((f) => f.name === "private.pdf").key;
  const acknowledge = (owner = first, id = programId) =>
    owner.mutation(api.records.acknowledgeAccess, {
      programId: id,
      recordNotice: 2,
    });
  const view = (client = director, k = key) =>
    client.action(api.applicantReview.preview, { ...target, key: k });
  await assert.rejects(view());
  await assert.rejects(acknowledge(second));
  await assert.rejects(acknowledge(first, sibling));
  await assert.rejects(acknowledge(director));
  assert.equal(
    (await first.query(api.records.sharing, {}))[0].needsNotice,
    true,
  );
  // Existing individual grants continue to authorize only the old version.
  await db.run(async (ctx) => {
    const [g] = await ctx.db.query("recordShares").collect();
    await ctx.db.patch(g._id, { pdfKeys: [key], recordNotice: 1 });
  });
  const shared = await profile(coordinator);
  assert.equal(shared.version, initial.version);
  assert.deepEqual(
    shared.files.filter((f) => f.available).map((f) => f.key),
    [key],
  );
  assert.ok(shared.files[0].previewOnly);
  assert.equal((await profile(counselor)).files[0].available, false);
  assert.equal(new TextDecoder().decode(await view(coordinator)), "synthetic");
  await assert.rejects(view(counselor));
  await assert.rejects(
    view(director, files.find((f) => f.name === "exam.pdf").key),
  );
  await assert.rejects(view(second));
  await acknowledge();
  await acknowledge();
  assert.equal(
    (await first.query(api.records.sharing, {}))[0].needsNotice,
    false,
  );
  const upgraded = await profile();
  assert.equal(upgraded.access, "shared");
  assert.equal(upgraded.version, initial.version);
  assert.equal(upgraded.personal.preferred, "Al");
  assert.equal(upgraded.personal.phone, "+13105550123");
  assert.equal(upgraded.personal.email, "test@example.test");
  assert.match(upgraded.personal.mailing, /1 Example Way/);
  assert.ok(upgraded.files.every((f) => f.available && f.previewOnly));
  for (const file of upgraded.files)
    assert.ok((await view(director, file.key)).byteLength);
  const limited = await profile(counselor);
  assert.equal(limited.personal.email, undefined);
  assert.ok(limited.files.every((f) => !f.available));
  await assert.rejects(
    first.mutation(api.records.setShared, { programId, enabled: false }),
    /managed/,
  );
  await db.run(async (ctx) => {
    const { file } = await ctx.db.get(fileId);
    const storageId = await ctx.storage.store(
      new Blob(["synthetic"], { type: "application/pdf" }),
    );
    await ctx.db.patch(fileId, {
      file: { ...file, storageId, uploadedAt: file.uploadedAt + 1 },
    });
  });
  await assert.rejects(view());
  assert.equal((await profile()).files[0].available, true);
  const next = (await choices()).find((f) => f.name === "private.pdf");
  assert.notEqual(next.key, key);
  await db.run(async (ctx) => {
    const [g] = await ctx.db.query("recordShares").collect();
    await ctx.db.patch(g.studentId, { documentConsent: false });
  });
  assert.equal(await profile(), null);
  await assert.rejects(view(director, next.key));
  const events = await db.run((ctx) =>
    ctx.db.query("applicantDownloads").collect(),
  );
  // Exactly one previously approved original plus each successful preview after confirmation.
  assert.equal(events.length, 1 + upgraded.files.length);
  assert.equal(events[0].key, key);
  assert.deepEqual(
    events
      .slice(1)
      .map((e) => e.key)
      .sort(),
    upgraded.files.map((f) => f.key).sort(),
  );
  assert.ok(events.every((e) => e.programId === programId));
});

test("a reason-free GPA review persists for the shared record with revision and role checks", async (t) => {
  const { first, clients, programId, backfill, pool, db } =
    await applicationFixture(t);
  await backfill();
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const [counselor, director, coordinator] = clients;
  const row = (await pool(director)).find((r) => r.name === "Alex Example");
  const target = { programId, row: row.id };
  const profile = (client = director) =>
    client.query(api.applicantReview.profile, target);
  const actorId = await db.run(async (ctx) => {
    const membership = (
      await ctx.db.query("programMemberships").collect()
    ).find((m) => m.programId === programId && m.role === "program_director");
    await ctx.db.patch(membership._id, { displayName: "Sam Reviewer" });
    return membership._id;
  });
  const original = await profile();
  assert.equal(original.canEdit, true);
  const review = {
    ...target,
    science: [0],
    relevant: [1, 2],
    version: original.version,
    revision: 0,
  };
  const save = (viewer, edit = {}) =>
    viewer.mutation(api.applicantReview.save, { ...review, ...edit });
  await assert.rejects(save(counselor));
  await assert.rejects(save(director, { science: [0, 0] }));
  await save(director);
  await db.run((ctx) =>
    ctx.db.patch(actorId, {
      displayName: "New name",
      role: "program_administrator",
    }),
  );
  const refreshed = await profile(coordinator);
  assert.equal(refreshed.history[0].reviewer, "Sam Reviewer");
  assert.equal(refreshed.history[0].role, "program_director");
  assert.deepEqual(refreshed.selection, { science: [0], relevant: [1, 2] });
  assert.equal(refreshed.history[0].revision, 1);
  assert.equal(refreshed.history[0].reason, undefined);
  assert.equal(refreshed.history[0].included.length, 3);
  assert.deepEqual(refreshed.history[0].values, [4, 4]);
  assert.deepEqual(refreshed.points, original.points);
  await assert.rejects(save(coordinator), /changed/);
  await save(coordinator, {
    revision: 1,
    relevant: [2],
    reason: "Existing client",
  });
  const audit = (await profile()).history[0];
  assert.equal(audit.reason, "Existing client");
  assert.equal(audit.role, "program_coordinator");
  assert.notEqual(audit.reviewer, "You");
  assert.deepEqual(audit.before, [4, 4]);
  assert.deepEqual(audit.added, []);
  assert.equal(audit.removed.length, 1);
  assert.match(audit.removed[0], /^Relevant · /);
  assert.equal((await profile(counselor)).canEdit, false);
  assert.equal(
    (await db.run((ctx) => ctx.db.query("applicantReviews").collect())).length,
    2,
  );
});

test("a counselor retains only the shared projection after a signed application", async (t) => {
  const { first, clients, programId, saveDraft, preview, submit, db, id } =
    await applicationFixture(t);
  await first.mutation(api.records.setShared, { programId, enabled: true });
  const files = await first.query(api.records.pdfAccess, { programId });
  await first.mutation(api.records.acknowledgeAccess, {
    programId,
    recordNotice: 2,
  });
  await saveDraft(0, 4);
  const row = await submit((await preview()).version);
  const [counselor, director] = clients;
  for (const [client, access] of [
    [counselor, "shared"],
    [director, "signed"],
  ]) {
    const page = await client.query(api.staff.pool, {
      programId,
      paginationOpts: { cursor: null, numItems: 12 },
    });
    assert.equal(
      page.page.find((entry) => entry.id === row)?.recordAccess,
      access,
    );
  }
  const live = () =>
    counselor.query(api.applicantReview.profile, { programId, row });
  const shared = await live();
  assert.equal(shared.canEdit, false);
  assert.equal(shared.files.length, 3);
  assert.ok(shared.files.every((f) => !f.available && !f.key));
  assert.ok(shared.files[0].details.length > 0);
  const signed = await director.query(api.applicantReview.profile, {
    programId,
    row,
  });
  assert.equal(signed.files.length, 2);
  assert.ok(signed.files.every((f) => f.available && !f.previewOnly));
  await assert.rejects(
    director.action(api.applicantReview.preview, {
      programId,
      row,
      key: files[0].key,
    }),
  );
  assert.equal(shared.personal.email, undefined);
  assert.equal(signed.personal.name, shared.personal.name);
  assert.equal(signed.personal.continuaId, shared.personal.continuaId);
  await db.run((ctx) => ctx.db.patch(id, { documentConsent: false }));
  assert.equal(await live(), null);
  assert.deepEqual(
    await director.query(api.applicantReview.profile, { programId, row }),
    signed,
  );
});

test("external milestones without a signed packet load only authorized live evidence", async (t) => {
  const { first, clients, programId, db, id, pool } =
    await applicationFixture(t);
  await first.mutation(api.records.setShared, { programId, enabled: true });
  await db.mutation(internal.staff.recordProgress, {
    studentId: id,
    programId,
    step: 4,
    status: "Submitted",
    cohort: "Intake A",
    revision: 0,
  });
  const [row] = await pool(clients[1]);
  assert.equal(row.packetId, undefined);
  const read = () =>
    clients[1].query(api.applicantReview.profile, { programId, row: row.id });
  assert.equal((await read()).files.length, 3);
  await first.mutation(api.records.setShared, { programId, enabled: false });
  assert.equal(await read(), null);
});

test("owner publishes grade weights per program, with private drafts, validation and cohort isolation", async (t) => {
  const { db, programId, sibling, clients } = await poolSetup(t);
  const { publish } = await import("../scripts/import-guide.mjs");
  await publish(db);
  await db.mutation(internal.admin.setupPilot, {});
  const board = (programId) =>
    db.query(internal.staff.ownerBoard, { programId });
  const { rules } = await board(programId);
  const weight = (scale) => scale.find((g) => g.grade === "B+").points;
  const active = async (cohort) =>
    weight(
      (
        await db.query(api.guides.get, {
          slug: "lbcc/adn",
          ...(cohort ? { cohort } : {}),
        })
      ).guidance.scoring.gradeScale,
    );
  assert.equal(rules.gradeScale.length, 13);
  assert.equal(weight(rules.gradeScale), 3.3);
  const admit = (name, ruleRevision) =>
    db.mutation(internal.staff.saveCohort, {
      programId,
      revision: 0,
      ruleRevision,
      settings: {
        name,
        opens: "2027-02-08",
        closes: "2027-02-12",
        confirmBy: "",
        session: false,
        sessionDate: "",
        location: "",
        seats: 10,
      },
    });
  await admit("Fall 2027", 0);
  const save = (gradeScale) => ({
    programId,
    revision: 0,
    criteria: rules.criteria,
    requirements: rules.requirements,
    gradeScale,
  });
  const patch = (points) =>
    rules.gradeScale.map((g) => (g.grade === "B+" ? { ...g, points } : g));
  for (const invalid of [
    patch(-1),
    patch(4.1),
    patch(3.95),
    patch(3.3333),
    patch(NaN),
    rules.gradeScale.slice(1),
    [...rules.gradeScale.slice(0, -1), rules.gradeScale[0]],
  ])
    await assert.rejects(
      db.mutation(internal.staff.ownerSaveRules, save(invalid)),
    );
  await assert.rejects(
    clients[0].mutation(api.staff.saveRules, save(patch(3.33))),
  );
  await db.mutation(internal.staff.ownerSaveRules, save(patch(3.33)));
  assert.equal(weight((await board(programId)).rules.gradeScale), 3.33);
  assert.equal(
    weight(
      (await clients[0].query(api.staff.board, { programId })).rules.gradeScale,
    ),
    3.3,
  );
  assert.equal(await active(), 3.3);
  await db.mutation(internal.staff.ownerConfirmRules, {
    programId,
    revision: 1,
  });
  await admit("Next intake", 1);
  assert.equal(await active(), 3.33);
  assert.equal(await active("Fall 2027"), 3.3);
  assert.equal(await active("Next intake"), 3.33);
  assert.equal(weight((await board(sibling)).rules.gradeScale), 3.3);
  const bridge = (await board(sibling)).rules;
  await db.mutation(internal.staff.ownerSaveRules, {
    programId: sibling,
    criteria: bridge.criteria,
    requirements: bridge.requirements,
    revision: 0,
    gradeScale: patch(3),
  });
  await db.mutation(internal.staff.ownerConfirmRules, {
    programId: sibling,
    revision: 1,
  });
  assert.equal(weight((await board(sibling)).activeRules.gradeScale), 3);
  assert.equal(await active(), 3.33);
});
test("grade migration upgrades only current and Fall 2027, retains draft and archived versions, and is idempotent", async (t) => {
  const { db, programId } = await poolSetup(t);
  const { publish } = await import("../scripts/import-guide.mjs");
  await publish(db);
  await db.mutation(internal.admin.setupPilot, {});
  const board = () => db.query(internal.staff.ownerBoard, { programId });
  const { rules } = await board();
  for (const name of ["Other term", "Fall 2027"])
    await db.mutation(internal.staff.saveCohort, {
      programId,
      revision: 0,
      ruleRevision: 0,
      settings: {
        name,
        opens: "2027-02-08",
        closes: "2027-02-12",
        confirmBy: "",
        session: false,
        sessionDate: "",
        location: "",
        seats: 10,
      },
    });
  const legacy = (s) => {
    const r = JSON.parse(s);
    delete r.gradeScale;
    return JSON.stringify(r);
  };
  const prior = await db.run(async (ctx) => {
    for (const program of await ctx.db.query("programs").collect())
      if (program.activeRules)
        await ctx.db.patch(program._id, {
          activeRules: legacy(program.activeRules),
        });
    for (const c of await ctx.db.query("programCohorts").collect())
      await ctx.db.patch(c._id, { snapshot: legacy(c.snapshot) });
    const guide = await ctx.db.query("programGuides").unique();
    const guidance = guide.guidance;
    guidance.scoring.gradeScale = guidance.scoring.gradeScale.filter(
      (g) => g.grade.length === 1,
    );
    await ctx.db.patch(guide._id, { guidance });
    for (const v of await ctx.db.query("programRuleVersions").collect())
      await ctx.db.patch(v._id, {
        rules: legacy(v.rules),
        ...(v.reference ? { reference: { ...v.reference, guidance } } : {}),
      });
    return await ctx.db.query("programRuleVersions").collect();
  });
  rules.criteria[0].title = "Private draft";
  await db.mutation(internal.staff.ownerSaveRules, {
    programId,
    revision: 0,
    criteria: rules.criteria,
    requirements: rules.requirements,
  });
  const migrate = (target = "abundant-crocodile-963") =>
    db.mutation(internal.guides.installGradeScales, { target });
  await assert.rejects(migrate("kindred-shark-107"), /Unexpected/);
  const upgraded = await migrate();
  assert.equal(upgraded.length, 3);
  assert.ok(
    upgraded.every(
      (r) => r.gradeScale.find((g) => g.grade === "B+").points === 3.3,
    ),
  );
  assert.deepEqual(await migrate(), upgraded);
  const b = await board();
  assert.equal(b.rules.criteria[0].title, "Private draft");
  assert.notEqual(b.activeRules.criteria[0].title, "Private draft");
  assert.ok(b.rules.revision > b.activeRevision);
  assert.equal(
    b.cohorts.find((c) => c.settings.name === "Fall 2027").ruleRevision,
    b.activeRevision,
  );
  assert.equal(
    b.cohorts.find((c) => c.settings.name === "Other term").ruleRevision,
    0,
  );
  const other = await db.query(api.guides.get, {
    slug: "lbcc/adn",
    cohort: "Other term",
  });
  assert.equal(other.guidance.scoring.gradeScale.length, 5);
  for (const version of prior)
    assert.deepEqual(await db.run((ctx) => ctx.db.get(version._id)), version);
});

async function markStaffTester(db, viewer, tester = true) {
  const {
    workspaces: [scope],
  } = await viewer.query(api.portals.session, {});
  await db.run(async (ctx) => {
    const member = await ctx.db.get(scope.membershipId);
    await ctx.db.patch(member.userId, { tester });
  });
}

const testerRows = async (client, programId) =>
  (
    await client.query(api.staff.pool, {
      programId,
      testersOnly: true,
      paginationOpts: { cursor: null, numItems: 12 },
    })
  ).page;

test("only assigned staff Testers can review a completed practice student without attendance", async (t) => {
  const { db, pool, save, programId, clients, first, id, other, backfill } =
    await atReview(t);
  const [ordinary, reviewer] = clients;
  await db.run(async (ctx) =>
    ctx.db.patch((await ctx.db.get(id)).userId, { tester: true }),
  );
  await save(0, "finish");
  await backfill(); // Seed a second, live prospect at the same school.
  await markStaffTester(db, reviewer);
  assert.equal((await reviewer.query(api.portals.session, {})).tester, true);
  assert.deepEqual(await testerRows(ordinary, programId), []);
  await assert.rejects(testerRows(first, programId), /Program access/);
  await assert.rejects(testerRows(reviewer, other), /Program access/);
  const practice = await testerRows(reviewer, programId);
  assert.equal(practice.length, 1);
  const [student] = practice;
  assert.equal(student.name, "Alex Example");
  assert.equal(student.status, "Ready to apply");
  assert.equal(student.attendedOn, null);
  for (const staff of clients) {
    const live = await pool(staff);
    assert.equal(live.length, 1);
    assert.notEqual(live[0].id, student.id);
  }
  const target = { programId, row: student.id };
  const read = (client) => client.query(api.applicantReview.profile, target);
  assert.ok(await read(reviewer));
  assert.equal(await read(ordinary), null);
  await markStaffTester(db, reviewer, false);
  assert.deepEqual(await testerRows(reviewer, programId), []);
  assert.equal(await read(reviewer), null);
  await markStaffTester(db, reviewer);
  await db.run(async (ctx) =>
    ctx.db.patch((await ctx.db.get(id)).userId, { status: "suspended" }),
  );
  assert.deepEqual(await testerRows(reviewer, programId), []);
  assert.equal(await read(reviewer), null);
});

test("a signed packet remains live when a student becomes a Tester", async (t) => {
  const {
    db,
    pool,
    id,
    programId,
    clients,
    saveDraft,
    preview,
    submit,
    backfill,
  } = await applicationFixture(t);
  await backfill();
  await saveDraft(0, 4);
  const progressId = await submit((await preview()).version);
  await db.run(async (ctx) =>
    ctx.db.patch((await ctx.db.get(id)).userId, { tester: true }),
  );
  await markStaffTester(db, clients[0]);
  assert.deepEqual(await testerRows(clients[0], programId), []);
  const row = (await pool(clients[1])).find((r) => r.id === progressId);
  assert.equal(row?.packetId, progressId);
  assert.ok(
    await clients[1].query(api.applicantReview.profile, {
      programId,
      row: row.id,
    }),
  );
});

test("production student Testers can save drafts but cannot sign or enter the live applicant pool", async (t) => {
  const {
    db,
    first,
    saveDraft,
    preview,
    submit,
    backfill,
    pool,
    programId,
    clients,
  } = await applicationFixture(t);
  const { id } = await first.query(api.students.me, {});
  await db.run(async (ctx) => {
    const s = await ctx.db.get(id);
    await ctx.db.patch(s.userId, { tester: true });
  });
  await backfill();
  process.env.CONVEX_CLOUD_URL = "https://kindred-shark-107.convex.cloud";
  await saveDraft(0, 4);
  await markStaffTester(db, clients[1]);
  const [draft] = await testerRows(clients[1], programId);
  assert.equal(draft.status, "Draft");
  assert.equal(draft.cohort, "Intake A");
  const { version } = await preview();
  await assert.rejects(submit(version), /cannot sign a production application/);
  assert.equal(
    (await pool()).some((r) => r.cohort === "Intake A"),
    false,
  );
  assert.equal(
    await db.run((ctx) => ctx.db.query("applicationPackets").first()),
    null,
  );
  assert.equal(
    (await db.run((ctx) => ctx.db.query("applicationProgress").first())).status,
    "Draft",
  );
});

test("the attendance link never authorizes another college, another role or an unsigned request", async (t) => {
  const { db, school, program, assign, staff, user, first } =
    await withRecords(t);
  const lbcc = await school(lbccId);
  const here = await program(lbcc);
  const there = await program(await school("another"));
  const session = (programId, token) =>
    db.run((ctx) =>
      ctx.db.insert("infoSessions", {
        programId,
        revision: 1,
        closed: false,
        startsAt: 10,
        endsAt: 20,
        token,
        details: {
          date: "2027-01-13",
          start: "10:00",
          end: "11:00",
          mode: "In person",
          place: "Room 1",
          link: "",
        },
      }),
    );
  const local = await session(here, "a".repeat(32));
  const other = await session(there, "b".repeat(32));
  const deny = async (client) => {
    await assert.rejects(
      client.query(api.collegeAttendance.sessions, { programId: here }),
      /Sign in|Program access|roster unavailable/,
    );
    await assert.rejects(
      client.query(api.collegeAttendance.roster, {
        programId: here,
        sessionId: local,
      }),
      /Sign in|Program access|roster unavailable/,
    );
  };
  await deny(db);
  await deny(first);
  await deny(user("user_Unknown"));
  await assign(there, "program_director");
  await deny(staff);
  await assert.rejects(
    staff.query(api.collegeAttendance.roster, {
      programId: there,
      sessionId: local,
    }),
    /roster unavailable/,
  );
  await assign(here, "counselor");
  await deny(staff);
  for (const role of [
    "program_director",
    "program_co_director",
    "program_coordinator",
    "program_administrator",
  ]) {
    await assign(here, role);
    const rows = await staff.query(api.collegeAttendance.sessions, {
      programId: here,
    });
    assert.deepEqual(
      rows.map((r) => r.id),
      [local],
    );
    assert.equal(rows[0].schoolCode, lbccId);
    assert.equal("token" in rows[0], false);
    await assert.rejects(
      staff.query(api.collegeAttendance.roster, {
        programId: here,
        sessionId: other,
      }),
      /roster unavailable/,
    );
  }
  await deny(user("user_Staff", { emailVerified: false }));
  const { membershipId } = await staff.query(api.portals.workspace, {
    programId: here,
  });
  const { userId } = await db.run((ctx) => ctx.db.get(membershipId));
  const patch = (id, fields) => db.run((ctx) => ctx.db.patch(id, fields));
  await patch(userId, { status: "suspended" });
  await deny(staff);
  await patch(userId, { status: "active" });
  for (const record of [lbcc, here]) {
    await patch(record, { active: false });
    await deny(staff);
    await patch(record, { active: true });
  }
  await db.mutation(internal.portals.revoke, { userId, programId: here });
  await deny(staff);
  assert.deepEqual(
    (
      await staff.query(api.collegeAttendance.sessions, { programId: there })
    ).map((r) => r.id),
    [other],
  );
  await patch(membershipId, { paused: false, retiredAt: clock });
  await deny(staff);
  assert.deepEqual(
    (await staff.query(api.portals.session, {})).workspaces.map(
      (w) => w.programId,
    ),
    [there],
  );
});

test("a shared session returns only attendance credited to current staff assignments", async (t) => {
  const { db, school, program, assign, staff, id } = await withRecords(t);
  const college = await school(lbccId);
  const programId = await program(college);
  const sibling = await program(college, "lvn-rn");
  await assign(programId, "program_director");
  const sessionId = await db.run(async (ctx) => {
    const event = await ctx.db.insert("infoSessions", {
      programId: sibling,
      pathwayIds: [sibling, programId],
      revision: 1,
      closed: false,
      startsAt: 10,
      endsAt: 20,
      token: "s".repeat(32),
      details: {
        date: "2027-01-13",
        start: "10:00",
        end: "11:00",
        mode: "In person",
        place: "Room 2",
        link: "",
      },
    });
    for (const student of await ctx.db.query("students").collect()) {
      await ctx.db.insert("programAttendance", {
        sessionId: event,
        programId: student._id === id ? programId : sibling,
        studentId: student._id,
        attendedOn: "2027-01-13",
      });
    }
    return event;
  });
  const count = async () =>
    (await staff.query(api.collegeAttendance.roster, { programId, sessionId }))
      .people.length;
  assert.equal(await count(), 1);
  await assign(sibling, "program_administrator");
  assert.equal(await count(), 2);
  const { membershipId } = await staff.query(api.portals.workspace, {
    programId: sibling,
  });
  await db.run((ctx) => ctx.db.patch(membershipId, { retiredAt: clock }));
  assert.equal(await count(), 1);
  await assert.rejects(
    staff.query(api.collegeAttendance.roster, {
      programId: sibling,
      sessionId,
    }),
    /Program access/,
  );
});

test("only a validated college slug survives staff sign-in", () => {
  const path = "/staff/attendance/" + lbccId;
  assert.equal(studentReturnPath("?attendance=" + lbccId), path);
  assert.equal(
    destination("staff", "staff", primary, true, path, ""),
    portals.staff + path,
  );
  for (const invalid of [
    "../other",
    "//other.example",
    "a/b",
    "a%2Fb",
    "",
    "a".repeat(64),
  ])
    assert.equal(studentReturnPath("?attendance=" + invalid), "/student");
});
