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
