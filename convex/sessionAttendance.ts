import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server.js";
import { currentSchoolIds } from "./adnSchools.ts";
import { offerings } from "./intake.ts";
import { syncInterests, continuaId } from "./poolInterests.ts";
import { departmentFor } from "./portals.ts";
import { sessionName, displayCode } from "./sessionModel.ts";
import { displayPhone } from "./setup.ts";

type Visit = Doc<"programAttendance"> | Doc<"pendingAttendance">;

export async function codeTaken(ctx: QueryCtx, code: string) {
  return !!(
    (await ctx.db
      .query("programAttendance")
      .withIndex("by_confirmation", (q) => q.eq("confirmation", code))
      .first()) ??
    (await ctx.db
      .query("pendingAttendance")
      .withIndex("by_confirmation", (q) => q.eq("confirmation", code))
      .first())
  );
}

export async function recordManual(
  ctx: MutationCtx,
  student: Doc<"students">,
  input: Pick<
    Doc<"pendingAttendance">,
    | "sessionId"
    | "programId"
    | "attendedOn"
    | "sessionMode"
    | "confirmation"
    | "checkedInAt"
    | "firstName"
    | "lastName"
    | "phone"
  >,
) {
  const {
    firstName,
    lastName,
    phone,
    sessionId,
    programId,
    attendedOn,
    sessionMode,
    confirmation,
    checkedInAt,
  } = input;
  const prior = await ctx.db
    .query("programAttendance")
    .withIndex("by_session_student", (q) =>
      q.eq("sessionId", sessionId).eq("studentId", student._id),
    )
    .unique();
  if (prior) return prior;
  const session = await ctx.db.get(sessionId);
  const program = await ctx.db.get(programId);
  const school = program && (await ctx.db.get(program.institutionId));
  const path = school && program ? school.code + ":" + program.code : undefined;
  const seed =
    student.completedAt === undefined &&
    student.revision === 0 &&
    !student.schools?.length &&
    !student.pathways?.length &&
    school &&
    path &&
    offerings([school.code]).some((o) => o.id === path);
  const preferred = student.cohorts?.find((c) => c.program === path)?.name;
  // A test event has a pinned intake. Otherwise only use the student's
  // existing choice or one unambiguous current cohort for the receipt.
  const terms = (
    await ctx.db
      .query("programCohorts")
      .withIndex("by_program_term", (q) => q.eq("programId", programId))
      .collect()
  ).filter((c) => c.settings.closes >= attendedOn);
  const cohort = session?.testCohortId
    ? terms.find((c) => c._id === session.testCohortId)
    : preferred
      ? terms.find((c) => c.settings.name === preferred)
      : terms.length === 1
        ? terms[0]
        : undefined;
  if (
    student.completedAt === undefined &&
    (seed || !student.firstName || !student.lastName || !student.phone)
  ) {
    await ctx.db.patch(student._id, {
      firstName: student.firstName || firstName,
      lastName: student.lastName || lastName,
      phone: student.phone || phone,
      revision: student.revision + 1,
      ...(seed && school && path
        ? {
            schools: [school.code],
            pathways: [path],
            responses: [],
            cohorts:
              session?.testCohortId && cohort
                ? [{ program: path, name: cohort.settings.name }]
                : [],
          }
        : {}),
    });
  }
  const email = student.userId && (await ctx.db.get(student.userId))?.email;
  const id = await ctx.db.insert("programAttendance", {
    studentId: student._id,
    sessionId,
    programId,
    interestProgramId: programId,
    ...(cohort ? { interestCohortId: cohort._id } : {}),
    attendedOn,
    sessionMode,
    confirmation,
    checkedInAt,
    manual: true,
    ...(program && email
      ? {
          submittedDetails: {
            firstName,
            lastName,
            phone,
            email,
            pathway: program.name,
            cohort: cohort?.settings.name,
          },
        }
      : {}),
    ...(session?.details.date === attendedOn
      ? { sessionStartedAt: session.startsAt }
      : {}),
  });
  await syncInterests(
    ctx,
    student._id,
    currentSchoolIds(seed && school ? [school.code] : (student.schools ?? [])),
  );
  return (await ctx.db.get(id))!;
}

// Called only in verified student provisioning. A manual record never issues
// credentials, creates a Clerk identity, or establishes a sharing permission.
export async function linkPendingAttendance(
  ctx: MutationCtx,
  id: Id<"students">,
  userId: Id<"users">,
) {
  const account = await ctx.db.get(userId);
  if (
    !account?.email ||
    account.role !== "student" ||
    account.status !== "active"
  )
    return;
  const email = account.email;
  const pending = await ctx.db
    .query("pendingAttendance")
    .withIndex("by_pending_email", (q) => q.eq("email", email))
    .order("desc")
    .collect();
  if (!pending.length) return;
  const accounts = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", email))
    .take(2);
  if (accounts.length !== 1 || accounts[0]._id !== account._id) return;
  for (const visit of pending) {
    const student = await ctx.db.get(id);
    if (!student || student.userId !== account._id)
      throw new ConvexError("Student account mismatch.");
    const saved = await recordManual(ctx, student, visit);
    if (saved.confirmation === visit.confirmation)
      await ctx.db.delete(visit._id);
  }
}

async function eventDetails(ctx: QueryCtx, visit: Visit) {
  const session = visit.sessionId && (await ctx.db.get(visit.sessionId));
  const path = await ctx.db.get(visit.programId);
  const school = path && (await ctx.db.get(path.institutionId));
  return {
    code: displayCode(visit.confirmation ?? ""),
    source:
      "studentId" in visit
        ? visit.manual
          ? "Manual"
          : "QR"
        : "Pending verification",
    school: school?.name ?? "Archived college",
    title: sessionName(
      session?.details.name,
      path ? departmentFor(path) : "Information session",
    ),
    pathway: path?.name ?? "Archived pathway",
    date: visit.attendedOn,
    start:
      session?.details.date === visit.attendedOn
        ? session.details.start
        : undefined,
    format: visit.sessionMode ?? session?.details.mode,
    at: visit.checkedInAt ?? visit._creationTime,
  };
}

export async function attendee(ctx: QueryCtx, visit: Visit) {
  if ("studentId" in visit) {
    const student = await ctx.db.get(visit.studentId);
    const account = student?.userId && (await ctx.db.get(student.userId));
    if (
      !student ||
      !account ||
      account.role !== "student" ||
      account.status !== "active"
    )
      return null;
    return {
      name:
        [student.firstName, student.lastName].filter(Boolean).join(" ") ||
        "Student",
      email: account.email ?? "",
      phone: displayPhone(student.phone ?? ""),
      ref: await continuaId(student._id),
      source: visit.manual ? "Manual" : "QR",
      code: displayCode(visit.confirmation ?? ""),
      at: visit.checkedInAt ?? visit._creationTime,
    };
  }
  return {
    name: visit.firstName + " " + visit.lastName,
    email: visit.email,
    phone: displayPhone(visit.phone),
    ref: "",
    source: "Pending verification",
    code: displayCode(visit.confirmation),
    at: visit.checkedInAt,
  };
}

export async function verifiedVisit(ctx: QueryCtx, visit: Visit) {
  const person = await attendee(ctx, visit);
  if (!person) return null;
  const visits: Visit[] =
    "studentId" in visit
      ? await ctx.db
          .query("programAttendance")
          .withIndex("by_attendance", (q) => q.eq("studentId", visit.studentId))
          .collect()
      : await ctx.db
          .query("pendingAttendance")
          .withIndex("by_pending_email", (q) => q.eq("email", visit.email))
          .collect();
  const others = await Promise.all(
    visits
      .filter((v) => v.sessionId && v._id !== visit._id)
      .map((v) => eventDetails(ctx, v)),
  );
  return {
    person,
    event: await eventDetails(ctx, visit),
    others: others.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at),
  };
}
