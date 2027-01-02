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

export {
  issuer,
  clock,
  make,
  course,
  correction,
  withRecords,
  poolSetup,
  atReview,
  withIntakes,
  applicationFixture,
};
