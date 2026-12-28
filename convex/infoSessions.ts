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
  sessionName,
  mainProgramName,
  sessionState,
  sessionWindow,
  formDeadline,
  sessionZone,
  type Details,
} from "./sessionModel.ts";
import { activeProgram, departmentFor } from "./portals.ts";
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

// These operations are only dispatched by the owner route after its access checks.
export const list = internalQuery({
  args: { programId },
  handler: async (ctx, { programId }) => {
    await activeProgram(ctx, programId);
    const rows = await ctx.db
      .query("infoSessions")
      .withIndex("by_program_time", (q) => q.eq("programId", programId))
      .order("desc")
      .collect();
    return Promise.all(
      rows.map(async (row) => ({
        id: row._id,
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
    if (prior) await ctx.db.patch(prior._id, fields);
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
    command: v.union(v.literal("activate"), v.literal("close")),
    token: v.string(),
  },
  handler: async (ctx, { programId, sessionId, revision, command, token }) => {
    const row = await scoped(ctx, programId, sessionId);
    if (
      row.revision !== revision ||
      row.closed ||
      formDeadline(row.endsAt) <= Date.now() ||
      Boolean(row.token) !== (command === "close")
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
    } else
      await ctx.db.patch(row._id, { closed: true, revision: revision + 1 });
    await logStaff(ctx, {
      programId,
      actor: "owner",
      action:
        (command === "activate" ? "Activated" : "Closed") +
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
    const confirmation = code.toUpperCase().replace(/[\s-]/g, "");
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
      program: mainProgramName(departmentFor(program)),
      name: sessionName(row.details.name, departmentFor(program)),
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
        "This form is only available from the session start through 11:59 PM Pacific that day, unless closed early.",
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
    const taken = await ctx.db
      .query("programAttendance")
      .withIndex("by_confirmation", (q) => q.eq("confirmation", confirmation))
      .first();
    if (taken) return null;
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
    await ctx.db.insert("programAttendance", {
      studentId: s._id,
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
    return { at: now, code: confirmation, mode: row.details.mode, excluded };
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
