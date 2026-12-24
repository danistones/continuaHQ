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
        "students",
        "portals",
        "records",
        "syllabi",
        "transcripts",
        "clerkSync",
        "onboarding",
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
  const { first, db, id, school, program, staff, assign } =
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
