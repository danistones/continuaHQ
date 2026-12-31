import {
  attendee,
  codeTaken,
  recordManual,
  verifiedVisit,
} from "./sessionAttendance.ts";
import { currentSchoolIds } from "./adnSchools.ts";
import { syncInterests } from "./poolInterests.ts";
import { ConvexError, v } from "convex/values";
import {
  action,
  env,
  internalMutation,
  internalQuery,
  query,
  type QueryCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import type { Doc, Id } from "./_generated/dataModel";
import {
  details,
  manualInput,
  canOpenNow,
  cleanCode,
  sessionName,
  mainProgramName,
  sessionState,
  sessionWindow,
  formDeadline,
  sessionZone,
  type Details,
} from "./sessionModel.ts";
import { activeProgram, departmentFor, requireProgram } from "./portals.ts";
import { currentStudent } from "./onboarding.ts";
import { logStaff } from "./staffAccess.ts";
import type { Snapshot } from "./cohorts.ts";
import { calendarDay } from "./applicationModel.ts";
import { programFor, publishedProgram } from "./programRelease.ts";
import { termKey } from "./cohorts.ts";
import {
  currentYearSession,
  requiresInPersonSession,
} from "./programPolicy.ts";
import { lbccId, offerings } from "./intake.ts";
import {
  canonicalPhone,
  formatLegalName,
  cleanText,
  displayPhone,
  validPhone,
} from "./setup.ts";
import { saveStudentIdentity, byToken } from "./users.ts";
import { ensureProfile } from "./students.ts";
import type { ObjectType } from "convex/values";
import {
  attendanceReport,
  wasAdmitted,
  type Period,
  type Progress,
  type Visit,
} from "./sessionAnalytics.ts";
import { duplicateName } from "./names.ts";

const programId = v.id("programs"),
  sessionId = v.id("infoSessions");
const link = { token: v.string() };
const unavailable = () =>
  new ConvexError("This information session is unavailable.");

async function scoped(
  ctx: QueryCtx,
  programId: Id<"programs">,
  id: Id<"infoSessions">,
) {
  await activeProgram(ctx, programId);
  const row = await ctx.db.get(id);
  if (!row || row.programId !== programId) throw unavailable();
  return row;
}

// These operations are only dispatched by the admin route after its access checks.
export const list = internalQuery({
  args: { programId },
  handler: async (ctx, { programId }) => {
    const host = await activeProgram(ctx, programId);
    const paths = await programPaths(ctx, host);
    const school = await ctx.db.get(host.institutionId);
    const rows = await ctx.db
      .query("infoSessions")
      .withIndex("by_program_time", (q) => q.eq("programId", programId))
      .order("desc")
      .collect();
    return Promise.all(
      rows.map(async (row) => ({
        id: row._id,
        schoolCode: school!.code,
        openedAt: row.openedAt,
        paths: paths
          .filter((p) => (row.pathwayIds ?? [row.programId]).includes(p._id))
          .map((p) => ({ id: p._id, name: p.name })),
        details: row.details,
        revision: row.revision,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        closed: sessionState(row, Date.now()) === "Closed",
        token: row.token ?? null,
        count: row.token
          ? (
              await ctx.db
                .query("programAttendance")
                .withIndex("by_session_student", (q) =>
                  q.eq("sessionId", row._id),
                )
                .collect()
            ).length +
            (
              await ctx.db
                .query("pendingAttendance")
                .withIndex("by_pending_session", (q) =>
                  q.eq("sessionId", row._id),
                )
                .collect()
            ).length
          : 0,
      })),
    );
  },
});

export const save = internalMutation({
  args: {
    programId,
    sessionId: v.optional(sessionId),
    revision: v.number(),
    details,
  },
  handler: async (ctx, { programId, sessionId, revision, details }) => {
    await activeProgram(ctx, programId);
    const prior = sessionId ? await scoped(ctx, programId, sessionId) : null;
    if (prior?.token && sessionState(prior, Date.now()) === "Closed")
      throw new ConvexError(
        "This session is closed. Create a new session instead.",
      );
    if ((prior?.revision ?? 0) !== revision)
      throw new ConvexError(
        "This session has changed. Refresh before editing.",
      );
    const data = {
      ...details,
      name: cleanText(details.name ?? ""),
      place: cleanText(details.place),
      link: details.link.trim(),
    };
    const times = sessionWindow(data);
    if (typeof times === "string") throw new ConvexError(times);
    if (formDeadline(times.endsAt) <= Date.now())
      throw new ConvexError("Choose a session whose form is still open.");
    const fields = {
      programId,
      details: data,
      ...times,
      closed: false,
      revision: revision + 1,
    };
    const id = prior ? prior._id : await ctx.db.insert("infoSessions", fields);
    if (prior)
      await ctx.db.patch(prior._id, {
        ...fields,
        openedAt: prior.details.date === data.date ? prior.openedAt : undefined,
      });
    await logStaff(ctx, {
      programId,
      actor: "owner",
      action:
        (prior ? "Edited" : "Created") +
        " information session · " +
        data.date +
        " " +
        data.start,
    });
    return id;
  },
});

export const change = internalMutation({
  args: {
    programId,
    sessionId,
    revision: v.number(),
    command: v.union(
      v.literal("activate"),
      v.literal("open"),
      v.literal("reopen"),
      v.literal("close"),
    ),
    token: v.string(),
  },
  handler: async (ctx, { programId, sessionId, revision, command, token }) => {
    const row = await scoped(ctx, programId, sessionId);
    if (
      row.revision !== revision ||
      row.closed !== (command === "reopen") ||
      formDeadline(row.endsAt) <= Date.now() ||
      Boolean(row.token) !== (command !== "activate")
    )
      throw new ConvexError(
        "This session has changed or ended. Refresh and try again.",
      );
    if (command === "activate") {
      if (!/^[a-f0-9]{32}$/.test(token) || (await lookup(ctx, token)))
        throw unavailable();
      const host = await activeProgram(ctx, row.programId);
      const pathways = await programPaths(ctx, host);
      await ctx.db.patch(row._id, {
        token,
        revision: revision + 1,
        pathwayIds: pathways.map((p) => p._id),
      });
    } else if (command === "reopen") {
      // Restore the schedule on future dates. On the session day allow
      // submission now, even if the presenter closed the form early.
      const now = Date.now();
      await ctx.db.patch(row._id, {
        closed: false,
        openedAt:
          formDeadline(now) === formDeadline(row.endsAt) ? now : undefined,
        revision: revision + 1,
      });
    } else if (command === "open") {
      const now = Date.now();
      if (!canOpenNow(row, now))
        throw new ConvexError(
          "Open submissions on the session date, before the automatic opening time.",
        );
      await ctx.db.patch(row._id, { openedAt: now, revision: revision + 1 });
    } else
      await ctx.db.patch(row._id, { closed: true, revision: revision + 1 });
    await logStaff(ctx, {
      programId,
      actor: "owner",
      action:
        (command === "activate"
          ? "Activated"
          : command === "open"
            ? "Opened submissions for"
            : command === "reopen"
              ? "Reopened"
              : "Closed") +
        " information session · " +
        row.details.date +
        " " +
        row.details.start,
    });
  },
});

export const verify = internalQuery({
  args: { programId, sessionId, code: v.string() },
  handler: async (ctx, { programId, sessionId, code }) => {
    await scoped(ctx, programId, sessionId);
    const confirmation = cleanCode(code);
    if (!/^[A-F0-9]{12}$/.test(confirmation)) return null;
    const row = await ctx.db
      .query("programAttendance")
      .withIndex("by_session_code", (q) =>
        q.eq("sessionId", sessionId).eq("confirmation", confirmation),
      )
      .unique();
    return row?.checkedInAt ?? null;
  },
});

async function lookup(ctx: QueryCtx, token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  return ctx.db
    .query("infoSessions")
    .withIndex("by_session_token", (q) => q.eq("token", token))
    .unique();
}
async function programPaths(
  ctx: QueryCtx,
  host: Doc<"programs">,
  allowed?: Id<"programs">[],
) {
  return (
    await ctx.db
      .query("programs")
      .withIndex("by_institution_code", (q) =>
        q.eq("institutionId", host.institutionId),
      )
      .collect()
  ).filter(
    (p) =>
      p.active &&
      departmentFor(p) === departmentFor(host) &&
      (!allowed || allowed.includes(p._id)),
  );
}
function needsInPerson(program: Doc<"programs">) {
  const rules: Snapshot | null = program.activeRules
    ? JSON.parse(program.activeRules)
    : null;
  return !!rules?.requirements.some(
    (r) =>
      r.due === "application" && !r.conditional && requiresInPersonSession(r),
  );
}
async function resolve(ctx: QueryCtx, token: string) {
  const row = await lookup(ctx, token);
  if (!row) return null;
  const program = await ctx.db.get(row.programId);
  if (!program?.active) return null;
  const school = await ctx.db.get(program.institutionId);
  if (!school?.active) return null;
  // The poster reflects current rules. Applications check the version pinned
  // to their own cohort independently, even after publication changes.
  const paths = row.pathwayIds
    ? await programPaths(ctx, program, row.pathwayIds)
    : [program];
  if (!paths.length) return null;
  const excluded = row.details.mode === "Online" && paths.every(needsInPerson);
  return { row, program, school, excluded, paths };
}

// This is the only anonymous view. No meeting URLs, IDs, roster or receipt codes.
export const show = query({
  args: link,
  handler: async (ctx, { token }) => {
    const session = await resolve(ctx, token);
    if (!session) return null;
    const { row, program, school, excluded } = session;
    const { mode, place } = row.details;
    return {
      mode,
      place,
      school: school.name,
      schoolCode: school.code,
      program: mainProgramName(departmentFor(program)),
      name: sessionName(row.details.name, departmentFor(program)),
      openedAt: row.openedAt,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      closed: sessionState(row, Date.now()) === "Closed",
      excluded,
    };
  },
});

function prior(ctx: QueryCtx, id: Id<"infoSessions">, student: Id<"students">) {
  return ctx.db
    .query("programAttendance")
    .withIndex("by_session_student", (q) =>
      q.eq("sessionId", id).eq("studentId", student),
    )
    .unique();
}
// Edits to a live meeting never change the format an attendee recorded.
function excludedFor(
  attendance: Doc<"programAttendance">,
  session: NonNullable<Awaited<ReturnType<typeof resolve>>>,
) {
  const mode = attendance.sessionMode ?? session.row.details.mode;
  return mode === "Online" && session.paths.every(needsInPerson);
}
function receipt(row: Doc<"programAttendance">, excluded: boolean) {
  return {
    code: row.confirmation!,
    at: row.checkedInAt!,
    mode: row.sessionMode,
    attendedOn: row.attendedOn,
    excluded,
  };
}
async function choices(
  ctx: QueryCtx,
  programs: Doc<"programs">[],
  day: string,
) {
  return Promise.all(
    programs.map(async (p) => {
      const terms = await ctx.db
        .query("programCohorts")
        .withIndex("by_program_term", (q) => q.eq("programId", p._id))
        .collect();
      return {
        id: p._id,
        name: p.name,
        code: p.code,
        cohorts: terms
          .filter((c) => c.settings.closes >= day)
          .sort((a, b) => a.settings.opens.localeCompare(b.settings.opens))
          .map((c) => ({ id: c._id, name: c.settings.name })),
      };
    }),
  );
}

export const mine = query({
  args: link,
  handler: async (ctx, { token }) => {
    const s = await currentStudent(ctx);
    const session = await resolve(ctx, token);
    if (!session) return null;
    const { row, program, school } = session;
    const found = await prior(ctx, row._id, s._id);
    if (found)
      return {
        kind: "receipt" as const,
        receipt: receipt(found, excludedFor(found, session)),
      };
    if (sessionState(row, Date.now()) === "Closed")
      return { kind: "closed" as const };
    const user = await ctx.db.get(s.userId);
    if (!user?.email)
      throw new ConvexError("Verify your email to submit your information.");
    const options = await choices(ctx, session.paths, row.details.date);
    const initial = row.testCohortId
      ? program
      : (session.paths.find((p) =>
          s.pathways?.includes(school.code + ":" + p.code),
        ) ?? program);
    const preferred = s.cohorts?.find(
      (c) => c.program === school.code + ":" + initial.code,
    );
    return {
      kind: "form" as const,
      email: user.email,
      firstName: s.firstName ?? "",
      lastName: s.lastName ?? "",
      phone: displayPhone(s.phone ?? ""),
      revision: s.revision,
      completed: s.completedAt !== undefined,
      programId: initial._id,
      preferred: row.testCohortId
        ? options
            .find((p) => p.id === program._id)
            ?.cohorts.find((c) => c.id === row.testCohortId)?.name
        : preferred?.name,
      options,
      meeting: row.details.link,
    };
  },
});

const input = {
  ...link,
  firstName: v.string(),
  lastName: v.string(),
  phone: v.string(),
  revision: v.number(),
  interestProgramId: programId,
  interestCohortId: v.union(v.id("programCohorts"), v.null()),
};

// Receipt entropy comes from a server action, never from the QR or form.
export const checkIn = action({
  args: input,
  handler: async (ctx, args): Promise<ReturnType<typeof receipt>> => {
    if (!(await ctx.auth.getUserIdentity())?.emailVerified)
      throw new ConvexError("Verify your email to submit your information.");
    for (let attempt = 0; attempt < 3; attempt++) {
      const confirmation = Array.from(
        crypto.getRandomValues(new Uint8Array(6)),
        (b) => b.toString(16).padStart(2, "0"),
      )
        .join("")
        .toUpperCase();
      const result: ReturnType<typeof receipt> | null = await ctx.runMutation(
        internal.infoSessions.record,
        {
          ...args,
          confirmation,
        },
      );
      if (result) return result;
    }
    throw new ConvexError("Couldn’t issue a confirmation. Please try again.");
  },
});

export const record = internalMutation({
  args: { ...input, confirmation: v.string() },
  handler: async (ctx, args) => {
    const s = await currentStudent(ctx);
    const session = await resolve(ctx, args.token);
    if (!session) throw unavailable();
    const { row, school, excluded } = session;
    const found = await prior(ctx, row._id, s._id);
    if (found) {
      await syncInterests(ctx, s._id, currentSchoolIds(s.schools ?? []));
      return receipt(found, excludedFor(found, session));
    }
    const now = Date.now();
    if (sessionState(row, now) !== "Open")
      throw new ConvexError(
        "Submission is only available after the presenter opens the form or 90 minutes after the start, until the form closes.",
      );
    const { interestProgramId, interestCohortId, confirmation } = args;
    const options = await choices(ctx, session.paths, row.details.date);
    const interest = options.find((o) => o.id === interestProgramId);
    const cohort = interest?.cohorts.find((c) => c.id === interestCohortId);
    if (!interest || (!cohort && (interestCohortId || interest.cohorts.length)))
      throw new ConvexError(
        "Choose a current program and cohort at this college.",
      );
    const firstName =
        args.firstName === s.firstName
          ? s.firstName
          : formatLegalName(args.firstName),
      lastName =
        args.lastName === s.lastName
          ? s.lastName
          : formatLegalName(args.lastName),
      phone = canonicalPhone(args.phone);
    if (
      !firstName ||
      !lastName ||
      firstName.length > 160 ||
      lastName.length > 160 ||
      duplicateName({ ...s, firstName, lastName })
    )
      throw new ConvexError("Check your legal first and last names.");
    if (!validPhone(phone))
      throw new ConvexError(
        "Enter a 10-digit phone number or include an international country code.",
      );
    if (s.revision !== args.revision)
      throw new ConvexError(
        "Your profile has changed. Reload to review your details.",
      );
    // Reserve codes across all sessions in the same transaction as the
    // attendance insert. A collision retries before any profile writes.
    if (await codeTaken(ctx, confirmation)) return null;
    if (s.completedAt !== undefined) {
      if (
        firstName !== s.firstName ||
        lastName !== s.lastName ||
        phone !== canonicalPhone(s.phone ?? "")
      )
        throw new ConvexError(
          "Update your student profile first, then reopen this link.",
        );
    } else {
      // Seed only a new draft. Attendance does not authorize academic record sharing.
      const path = school.code + ":" + interest.code;
      const seed =
        s.revision === 0 &&
        !s.schools?.length &&
        !s.pathways?.length &&
        offerings([school.code]).some((o) => o.id === path);
      await ctx.db.patch(s._id, {
        firstName,
        lastName,
        phone,
        revision: s.revision + 1,
        ...(seed
          ? {
              schools: [school.code],
              pathways: [path],
              responses: [],
              cohorts: cohort ? [{ program: path, name: cohort.name }] : [],
            }
          : {}),
      });
    }
    const account = await ctx.db.get(s.userId);
    if (
      !account?.email ||
      account.role !== "student" ||
      account.status !== "active"
    )
      throw new ConvexError("Verify your email to submit your information.");
    await ctx.db.insert("programAttendance", {
      studentId: s._id,
      submittedDetails: {
        firstName,
        lastName,
        phone,
        email: account.email,
        pathway: interest.name,
        cohort: cohort?.name,
      },
      programId: interestProgramId,
      attendedOn: row.details.date,
      checkedInAt: now,
      sessionId: row._id,
      confirmation,
      interestProgramId,
      ...(interestCohortId ? { interestCohortId } : {}),
      sessionMode: row.details.mode,
    });
    await syncInterests(ctx, s._id, currentSchoolIds(s.schools ?? []));
    return {
      at: now,
      code: confirmation,
      mode: row.details.mode,
      attendedOn: row.details.date,
      excluded,
    };
  },
});

// Run only from the authenticated operator CLI. Reuse an eligible intake when
// possible and never move an existing cohort's window or relax its rules.
export const phoneTest = internalMutation({
  args: link,
  handler: async (ctx, { token }) => {
    if (
      env.CONVEX_CLOUD_URL !== "https://abundant-crocodile-963.convex.cloud" ||
      env.CLERK_JWT_ISSUER_DOMAIN !==
        "https://known-platypus-9562.clerk.accounts.dev" ||
      !/^[a-f0-9]{32}$/.test(token)
    )
      throw new ConvexError("This test requires Continua development.");
    const program = await programFor(ctx, lbccId, "adn");
    if (!program?.activeRules || program.activeRevision === undefined)
      throw new ConvexError(
        "Publish LBCC Generic ADN rules in development first.",
      );
    const now = Date.now(),
      date = calendarDay(now, sessionZone);
    const existing = await lookup(ctx, token);
    if (existing) {
      if (
        existing.programId !== program._id ||
        !existing.testCohortId ||
        sessionState(existing, now) !== "Open"
      )
        throw new ConvexError("Start a fresh test with a new link.");
      return {
        date: existing.details.date,
        cohort: (await ctx.db.get(existing.testCohortId))?.settings.name,
        closes: formDeadline(existing.endsAt),
      };
    }
    const terms = await ctx.db
      .query("programCohorts")
      .withIndex("by_program_term", (q) => q.eq("programId", program._id))
      .collect();
    let cohort: Doc<"programCohorts"> | null = null;
    for (const c of terms.sort((a, b) =>
      a.settings.opens.localeCompare(b.settings.opens),
    )) {
      if (c.settings.closes < date) continue;
      const release = await publishedProgram(
        ctx,
        lbccId,
        "adn",
        undefined,
        c.settings.name,
      );
      const rule = release?.rules.requirements.find(
        (r) =>
          r.kind === "attendance" && r.due === "application" && !r.conditional,
      );
      if (!rule || release?.revision !== c.ruleRevision) continue;
      if (
        currentYearSession(rule) &&
        c.settings.opens.slice(0, 4) > date.slice(0, 4)
      )
        continue;
      cohort = c;
      break;
    }
    if (!cohort) {
      const name = "QR test · " + date;
      if (terms.some((c) => c.termKey === termKey(name)))
        throw new ConvexError(
          "Check the existing test cohort and its published requirements.",
        );
      const settings = {
        name,
        opens: date,
        closes: date,
        seats: 1,
        confirmBy: "",
        session: false,
        sessionDate: "",
        location: "",
      };
      const id = await ctx.db.insert("programCohorts", {
        programId: program._id,
        termKey: termKey(name),
        revision: 1,
        ruleRevision: program.activeRevision,
        settings,
        snapshot: program.activeRules,
        held: 0,
        editor: "owner",
        updatedAt: now,
      });
      const release = await publishedProgram(
        ctx,
        lbccId,
        "adn",
        undefined,
        name,
      );
      if (
        !release?.rules.requirements.some(
          (r) =>
            r.kind === "attendance" &&
            r.due === "application" &&
            !r.conditional,
        )
      )
        throw new ConvexError(
          "The published rules need an information session requirement.",
        );
      cohort = await ctx.db.get(id);
    }
    if (!cohort) throw unavailable();
    const details: Details = {
      date,
      start: "00:00",
      end: "23:59",
      mode: "In person",
      place: "Development test · LBCC ADN",
      link: "",
    };
    const window = sessionWindow(details);
    if (typeof window === "string" || now >= formDeadline(window.endsAt))
      throw new ConvexError("Start the test on the new Pacific date.");
    await ctx.db.insert("infoSessions", {
      details,
      programId: program._id,
      revision: 2,
      closed: false,
      token,
      ...window,
      testCohortId: cohort._id,
      openedAt: now,
    });
    await logStaff(ctx, {
      programId: program._id,
      actor: "owner",
      action:
        "Activated LBCC ADN development form · " +
        date +
        " · " +
        cohort.settings.name,
    });
    return {
      date,
      cohort: cohort.settings.name,
      closes: formDeadline(window.endsAt),
    };
  },
});
// Only the owner HTTP route can dispatch these functions. Never expose a
// directory or a roster to the public QR client.
export const findCode = internalQuery({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const confirmation = cleanCode(code);
    if (!/^[0-9A-F]{12}$/.test(confirmation))
      throw new ConvexError(
        "Enter the 12 characters of the student’s confirmation code.",
      );
    const [linked, pending] = await Promise.all([
      ctx.db
        .query("programAttendance")
        .withIndex("by_confirmation", (q) => q.eq("confirmation", confirmation))
        .take(2),
      ctx.db
        .query("pendingAttendance")
        .withIndex("by_confirmation", (q) => q.eq("confirmation", confirmation))
        .take(2),
    ]);
    const matches = [...linked, ...pending];
    if (matches.length > 1)
      throw new ConvexError(
        "This older code has multiple matches. Check the session rosters to confirm the student.",
      );
    return matches[0] ? verifiedVisit(ctx, matches[0]) : null;
  },
});

export const roster = internalQuery({
  args: { programId, sessionId },
  handler: async (ctx, { programId, sessionId }) => {
    await scoped(ctx, programId, sessionId);
    const [linked, pending] = await Promise.all([
      ctx.db
        .query("programAttendance")
        .withIndex("by_session_student", (q) => q.eq("sessionId", sessionId))
        .collect(),
      ctx.db
        .query("pendingAttendance")
        .withIndex("by_pending_session", (q) => q.eq("sessionId", sessionId))
        .collect(),
    ]);
    return (
      await Promise.all([...linked, ...pending].map((v) => attendee(ctx, v)))
    )
      .filter((v) => v !== null)
      .sort((a, b) => b.at - a.at);
  },
});

export async function manualTarget(
  ctx: QueryCtx,
  args: ObjectType<typeof manualInput>,
) {
  const { programId, sessionId, interestProgramId } = args;
  const session = await scoped(ctx, programId, sessionId);
  const now = Date.now();
  if (
    !session.token ||
    (now < session.startsAt && !session.openedAt) ||
    session.revision !== args.revision
  )
    throw new ConvexError(
      "Refresh the schedule and choose an activated session that has started.",
    );
  const host = await activeProgram(ctx, programId);
  const options = await programPaths(
    ctx,
    host,
    session.pathwayIds ?? [programId],
  );
  if (!options.some((p) => p._id === interestProgramId))
    throw new ConvexError("Choose a pathway for this session.");
  const email = args.email.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)
  )
    throw new ConvexError("Enter a complete student email address.");
  const accounts = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", email))
    .take(2);
  const user = accounts[0];
  if (
    accounts.length > 1 ||
    (user && (user.role !== "student" || user.status !== "active"))
  )
    throw new ConvexError(
      "This email cannot be assigned to one active student.",
    );
  const student = user
    ? await ctx.db
        .query("students")
        .withIndex("by_user", (q) => q.eq("userId", user._id))
        .unique()
    : null;
  if (user && !student)
    throw new ConvexError("This account has no active student profile.");

  const pending = await ctx.db
    .query("pendingAttendance")
    .withIndex("by_pending_email", (q) =>
      q.eq("email", email).eq("sessionId", sessionId),
    )
    .unique();

  const firstName =
    student?.firstName || pending?.firstName || formatLegalName(args.firstName);
  const lastName =
    student?.lastName || pending?.lastName || formatLegalName(args.lastName);
  const phone = canonicalPhone(student?.phone || pending?.phone || args.phone);
  if (
    !firstName ||
    !lastName ||
    firstName.length > 160 ||
    lastName.length > 160 ||
    !validPhone(phone)
  )
    throw new ConvexError(
      "Enter the student’s legal first name, last name and phone number for a new or incomplete profile.",
    );
  return { session, email, user, student, firstName, lastName, phone };
}
// The only caller is the admin route after email verification. The verified
// identity is resolved from Clerk on the server, never from the admin form.
export const addAttendee = internalMutation({
  args: {
    input: v.object(manualInput),
    confirmation: v.string(),
    sessionHash: v.string(),
    identity: v.object({
      clerkUserId: v.string(),
      email: v.string(),
      created: v.number(),
      updated: v.number(),
    }),
  },
  handler: async (ctx, { input, confirmation, identity, sessionHash }) => {
    const access = await ctx.db.query("ownerAccess").unique();
    const now = Date.now();
    if (access?.sessionHash !== sessionHash || access.expiresAt <= now)
      throw new ConvexError("Unlock the dashboard again.");
    const { programId, sessionId, interestProgramId } = input;
    const { session, email, user, student, firstName, lastName, phone } =
      await manualTarget(ctx, input);
    const { clerkUserId } = identity;
    const tokenIdentifier = env.CLERK_JWT_ISSUER_DOMAIN + "|" + clerkUserId;
    const linked = await byToken(ctx, tokenIdentifier);
    if (
      identity.email !== email ||
      linked?._id !== user?._id ||
      (user && user.clerkUserId !== clerkUserId)
    )
      throw new ConvexError(
        "The verified account changed. Check the student email.",
      );
    if (
      !/^[0-9A-F]{12}$/.test(confirmation) ||
      (await codeTaken(ctx, confirmation))
    )
      return null;
    const userId =
      user?._id ??
      (await saveStudentIdentity(
        ctx,
        {
          clerkUserId,
          tokenIdentifier,
          email,
          clerkUpdatedAt: identity.updated,
          lastSignInAt: undefined,
        },
        identity.created,
      ));
    const profile =
      student ?? (await ctx.db.get(await ensureProfile(ctx, userId)))!;
    const existing = await prior(ctx, sessionId, profile._id);
    if (existing)
      return { duplicate: true, person: await attendee(ctx, existing) };
    const fields = {
      firstName,
      lastName,
      email,
      phone,
      sessionId,
      programId: interestProgramId,
      confirmation,
      attendedOn: session.details.date,
      sessionMode: session.details.mode,
      checkedInAt: now,
    };
    const saved = await recordManual(ctx, profile, fields);
    await logStaff(ctx, {
      programId,
      actor: "owner",
      action:
        "Recorded manual attendance · " +
        session.details.date +
        " " +
        session.details.start,
    });
    return { duplicate: false, person: await attendee(ctx, saved) };
  },
});

// An attendee contributes at most once to each stage, across all cohorts.
// Program-scoped reports never return the roster, student IDs, links or codes.
async function outcomes(
  ctx: QueryCtx,
  row: Doc<"infoSessions">,
  pathway?: Id<"programs">,
) {
  const attendance = await ctx.db
    .query("programAttendance")
    .withIndex("by_session_student", (q) => q.eq("sessionId", row._id))
    .collect();
  const pending = await ctx.db
    .query("pendingAttendance")
    .withIndex("by_pending_session", (q) => q.eq("sessionId", row._id))
    .collect();
  const people = attendance.filter((v) => !pathway || v.programId === pathway);
  const attendees =
    people.length +
    pending.filter((v) => !pathway || v.programId === pathway).length;
  const results = await Promise.all(
    people.map(async (v) => {
      const applications = await ctx.db
        .query("applicationProgress")
        .withIndex("by_application", (q) =>
          q.eq("studentId", v.studentId).eq("programId", v.programId),
        )
        .collect();
      const time = visitTime(row, v);
      const started = applications.filter((app) => app._creationTime >= time);
      const submitted = started.filter(
        (app) => app.submittedAt !== undefined && app.submittedAt >= time,
      );
      return {
        started: started.length > 0,
        submitted: submitted.length > 0,
        offered: submitted.some((app) =>
          app.offeredAt !== undefined
            ? app.offeredAt >= time
            : wasAdmitted(app.status),
        ),
      };
    }),
  );
  return {
    attendees,
    started: results.filter((r) => r.started).length,
    submitted: results.filter((r) => r.submitted).length,
    offered: results.filter((r) => r.offered).length,
  };
}
export const conversion = internalQuery({
  args: { programId, sessionId },
  handler: async (ctx, args) =>
    outcomes(ctx, await scoped(ctx, args.programId, args.sessionId)),
});
export const directorConversions = query({
  args: { programId },
  handler: async (ctx, { programId }) => {
    const me = await requireProgram(ctx, programId);
    if (!["program_director", "program_co_director"].includes(me.role))
      throw new ConvexError("Director access required.");
    const path = await activeProgram(ctx, programId);
    const hosts = await programPaths(ctx, path);
    const sessions = (
      await Promise.all(
        hosts.map((p) =>
          ctx.db
            .query("infoSessions")
            .withIndex("by_program_time", (q) => q.eq("programId", p._id))
            .order("desc")
            .collect(),
        ),
      )
    )
      .flat()
      .filter(
        (row) =>
          !!row.token &&
          (row.pathwayIds ?? [row.programId]).includes(programId),
      )
      .sort((a, b) => b.startsAt - a.startsAt);
    const rows = await Promise.all(
      sessions.map(async (row) => ({
        title: sessionName(row.details.name, departmentFor(path)),
        date: row.details.date,
        start: row.details.start,
        mode: row.details.mode,
        counts: await outcomes(ctx, row, programId),
      })),
    );
    return rows.filter((row) => row.counts.attendees > 0);
  },
});

// For back-entered visits use the original meeting time. QR submissions
// have a server timestamp. Editing the schedule must not move prior visits.
function visitTime(row: Doc<"infoSessions">, v: Doc<"programAttendance">) {
  if (v.manual) {
    if (v.sessionStartedAt !== undefined) return v.sessionStartedAt;
    if (row.details.date === v.attendedOn) return row.startsAt;
  }
  return v.checkedInAt ?? v._creationTime;
}
const range = v.union(v.literal(0), v.literal(30), v.literal(90));
async function report(
  ctx: QueryCtx,
  id: Id<"programs">,
  days: Period,
  director: boolean,
) {
  const path = await activeProgram(ctx, id);
  const hosts = await programPaths(ctx, path);
  const allowed = new Set(director ? [id] : hosts.map((h) => h._id));
  const today = calendarDay(Date.now(), sessionZone);
  const rows = (
    await Promise.all(
      hosts.map((host) =>
        ctx.db
          .query("infoSessions")
          .withIndex("by_program_time", (q) => q.eq("programId", host._id))
          .collect(),
      ),
    )
  )
    .flat()
    .filter(
      (row) =>
        !!row.token &&
        (!director || (row.pathwayIds ?? [row.programId]).includes(id)),
    );
  const visits: Visit[] = [],
    pending: string[] = [];
  const participants = new Map<Id<"students">, Set<Id<"programs">>>();
  for (const row of rows) {
    const paths = row.pathwayIds ?? [row.programId];
    const [records, unlinked] = await Promise.all([
      ctx.db
        .query("programAttendance")
        .withIndex("by_session_student", (q) => q.eq("sessionId", row._id))
        .collect(),
      ctx.db
        .query("pendingAttendance")
        .withIndex("by_pending_session", (q) => q.eq("sessionId", row._id))
        .collect(),
    ]);
    for (const item of unlinked)
      if (allowed.has(item.programId) && paths.includes(item.programId))
        pending.push(item.attendedOn);
    for (const v of records) {
      if (
        !allowed.has(v.programId) ||
        !paths.includes(v.programId) ||
        v.attendedOn > today
      )
        continue;
      const credits =
        participants.get(v.studentId) ?? new Set<Id<"programs">>();
      credits.add(v.programId);
      participants.set(v.studentId, credits);
      visits.push({
        student: v.studentId,
        session: row._id,
        program: v.programId,
        date: v.attendedOn,
        at: visitTime(row, v),
        title: sessionName(row.details.name, departmentFor(path)),
        start: row.details.date === v.attendedOn ? row.details.start : "",
      });
    }
  }
  // Join once per person and credited pathway, even with repeated sessions.
  // Never return identity, email, token, receipt or application answers.
  const profiles = new Map<string, Progress>();
  await Promise.all(
    Array.from(participants, async ([studentId, programs]) => {
      const student = await ctx.db.get(studentId);
      if (!student?.userId) return;
      const account = await ctx.db.get(student.userId);
      if (
        account?.status !== "active" ||
        account.role !== "student" ||
        account.tester
      )
        return;
      const apps = (
        await Promise.all(
          Array.from(programs, (program) =>
            ctx.db
              .query("applicationProgress")
              .withIndex("by_application", (q) =>
                q.eq("studentId", studentId).eq("programId", program),
              )
              .collect(),
          ),
        )
      ).flat();
      profiles.set(studentId, {
        began: student.onboardingStartedAt,
        priorProgress: !!(
          student.mailing ||
          student.contactConsent ||
          student.documentConsentAt ||
          (student.currentStep &&
            student.currentStep !== "personal-information")
        ),
        completed: student.completedAt,
        applications: apps.map((a) => ({
          program: a.programId,
          start: a._creationTime,
          submitted: a.submittedAt,
          offered: a.offeredAt,
          enrolled: a.enrolledAt,
          status: a.status,
        })),
      });
    }),
  );
  return attendanceReport(visits, profiles, today, days, pending);
}

export const analytics = internalQuery({
  args: { programId, days: range },
  handler: (ctx, { programId, days }) => report(ctx, programId, days, false),
});
export const directorAnalytics = query({
  args: { programId, days: range },
  handler: async (ctx, { programId, days }) => {
    const me = await requireProgram(ctx, programId);
    if (!["program_director", "program_co_director"].includes(me.role))
      throw new ConvexError("Director access required.");
    return report(ctx, programId, days, true);
  },
});

// Operator-only verification returns aggregate counts for the pilot.
export const verifyDevelopmentAnalytics = internalQuery({
  args: {},
  handler: async (ctx) => {
    if (
      env.CONVEX_CLOUD_URL !== "https://abundant-crocodile-963.convex.cloud" ||
      env.CLERK_JWT_ISSUER_DOMAIN !==
        "https://known-platypus-9562.clerk.accounts.dev"
    )
      throw new ConvexError("Development only.");
    const path = await programFor(ctx, lbccId, "adn");
    if (!path) throw unavailable();
    const result = await report(ctx, path._id, 0, false);
    const { all, attendances, meetings } = result;
    return {
      students: all.all.students,
      first: all.first.students,
      returning: all.returning.students,
      visits: attendances,
      sessions: meetings.length,
      progress: all.all,
      rosterTotal: meetings.reduce(
        (n, row) => n + row.first + row.returning,
        0,
      ),
    };
  },
});
