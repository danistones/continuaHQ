import { ConvexError, v } from "convex/values";
import {
  query,
  internalQuery,
  internalMutation,
  mutation,
  type MutationCtx,
  env,
  type QueryCtx,
} from "./_generated/server.js";
import type { Doc, Id } from "./_generated/dataModel";
import {
  activeProgram,
  currentAssignment,
  requireProgram,
  departmentFor,
} from "./portals.ts";
import { displayPhone } from "./setup.ts";
import {
  canReadAttendance,
  mainProgramName,
  sessionName,
} from "./sessionModel.ts";
import { programFor } from "./programRelease.ts";
import { identity } from "./users.ts";
import { lbccId } from "./intake.ts";

const programId = v.id("programs");
const sessionId = v.id("infoSessions");
const denied = () =>
  new ConvexError("Session roster unavailable for this program.");
type Host = Doc<"programs">;
type Event = Doc<"infoSessions">;
type College = Doc<"institutions">;
const credited = (session: Event) => session.pathwayIds ?? [session.programId];

async function programsAt(ctx: QueryCtx, college: College) {
  const rows = await ctx.db
    .query("programs")
    .withIndex("by_institution_code", (q) => q.eq("institutionId", college._id))
    .collect();
  return new Map(rows.filter((p) => p.active).map((p) => [p._id, p]));
}

// Use the signed-in member's assignments, never a school or role supplied by the browser.
// A shared event may be hosted by another pathway. Access follows each student's credit.
async function scope(ctx: QueryCtx, id: Id<"programs">) {
  const gate = await requireProgram(ctx, id);
  if (!canReadAttendance(gate.role)) throw denied();
  const member = await ctx.db.get(gate.membershipId);
  const college = await ctx.db.get(gate.institutionId);
  if (!member?.userId || !college?.active) throw denied();
  const programs = await programsAt(ctx, college);
  const memberships = await ctx.db
    .query("programMemberships")
    .withIndex("by_user", (q) => q.eq("userId", member.userId))
    .collect();
  const allowed = new Set(
    memberships
      .filter(
        (m) =>
          currentAssignment(m) &&
          canReadAttendance(m.role) &&
          programs.has(m.programId),
      )
      .map((m) => m.programId),
  );
  if (!allowed.has(id)) throw denied();
  return { college, programs, allowed, member };
}
function describe(college: College, host: Host, session: Event) {
  return {
    id: session._id,
    school: college.name,
    schoolCode: college.code,
    program: mainProgramName(departmentFor(host)),
    name: sessionName(session.details.name, departmentFor(host)),
    date: session.details.date,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    mode: session.details.mode,
    place: session.details.place,
  };
}
export const sessions = query({
  args: { programId },
  handler: async (ctx, { programId }) => {
    const { college, programs, allowed } = await scope(ctx, programId);
    const schedules = await Promise.all(
      Array.from(programs.values(), async (host) => {
        const events = await ctx.db
          .query("infoSessions")
          .withIndex("by_program_time", (q) => q.eq("programId", host._id))
          .collect();
        return events
          .filter((s) => s.token && credited(s).some((id) => allowed.has(id)))
          .map((s) => describe(college, host, s));
      }),
    );
    return schedules.flat().sort((a, b) => b.startsAt - a.startsAt);
  },
});

async function read(
  ctx: QueryCtx,
  college: College,
  programs: Map<Id<"programs">, Host>,
  allowed: Set<Id<"programs">>,
  event: Event,
) {
  const host = programs.get(event.programId);
  if (!host || !event.token || !credited(event).some((p) => allowed.has(p)))
    throw denied();
  const visits = await ctx.db
    .query("programAttendance")
    .withIndex("by_session_student", (q) => q.eq("sessionId", event._id))
    .collect();
  const seen = new Set<string>();
  const visible = visits.filter((v) => {
    if (
      !allowed.has(v.programId) ||
      !credited(event).includes(v.programId) ||
      seen.has(v.studentId)
    )
      return false;
    seen.add(v.studentId);
    return true;
  });
  const people = await Promise.all(
    visible.map(async (v) => {
      const student = await ctx.db.get(v.studentId);
      const user = student?.userId && (await ctx.db.get(student.userId));
      if (
        !student ||
        !user ||
        user.status !== "active" ||
        user.role !== "student"
      )
        return null;
      const saved = v.submittedDetails;
      const term =
        !saved && v.interestCohortId
          ? await ctx.db.get(v.interestCohortId)
          : null;
      return {
        firstName: saved?.firstName ?? student.firstName ?? "",
        lastName: saved?.lastName ?? student.lastName ?? "",
        email: saved?.email ?? user.email ?? "",
        phone: displayPhone(saved?.phone ?? student.phone ?? ""),
        pathway: saved?.pathway ?? programs.get(v.programId)?.name ?? "",
        cohort:
          saved?.cohort ??
          (term?.programId === v.programId ? term.settings.name : ""),
        at: v.checkedInAt ?? v._creationTime,
        source: v.manual ? "Manual" : "QR",
        snapshot: !!saved,
      };
    }),
  );
  return {
    session: describe(college, host, event),
    people: people
      .filter((p) => p !== null)
      .sort(
        (a, b) =>
          a.lastName.localeCompare(b.lastName) ||
          a.firstName.localeCompare(b.firstName) ||
          a.at - b.at,
      ),
  };
}
async function staffRead(
  ctx: QueryCtx,
  id: Id<"programs">,
  sessionId: Id<"infoSessions">,
) {
  const { college, programs, allowed, member } = await scope(ctx, id);
  const event = await ctx.db.get(sessionId);
  if (!event) throw denied();
  const data = await read(ctx, college, programs, allowed, event);
  return { data, actor: member._id, host: event.programId };
}
export const roster = query({
  args: { programId, sessionId },
  handler: async (ctx, { programId, sessionId }) =>
    (await staffRead(ctx, programId, sessionId)).data,
});

async function adminRead(
  ctx: QueryCtx,
  id: Id<"programs">,
  sessionId: Id<"infoSessions">,
) {
  const host = await activeProgram(ctx, id);
  const event = await ctx.db.get(sessionId);
  const college = await ctx.db.get(host.institutionId);
  if (!event || event.programId !== id || !college?.active) throw denied();
  const programs = await programsAt(ctx, college);
  // Include historical credits for pathways retired after this session.
  for (const key of credited(event))
    if (!programs.has(key)) {
      const p = await ctx.db.get(key);
      if (p?.institutionId === college._id) programs.set(key, p);
    }
  return read(ctx, college, programs, new Set(programs.keys()), event);
}
export const adminRoster = internalQuery({
  args: { programId, sessionId },
  handler: (ctx, args) => adminRead(ctx, args.programId, args.sessionId),
});

// Deployment check returns totals only, never a QR token or a participant.
export const verifyDevelopment = internalQuery({
  args: {},
  handler: async (ctx) => {
    if (
      env.CONVEX_CLOUD_URL !== "https://abundant-crocodile-963.convex.cloud" ||
      env.CLERK_JWT_ISSUER_DOMAIN !==
        "https://known-platypus-9562.clerk.accounts.dev"
    )
      throw denied();
    const host = await programFor(ctx, lbccId, "adn");
    if (!host) throw denied();
    const events = await ctx.db
      .query("infoSessions")
      .withIndex("by_program_time", (q) => q.eq("programId", host._id))
      .collect();
    const latest = await ctx.db
      .query("sessionExports")
      .withIndex("by_program", (q) => q.eq("programId", host._id))
      .order("desc")
      .first();
    if (latest) {
      const row = await ctx.db
        .query("sessionExports")
        .withIndex("by_session", (q) => q.eq("sessionId", latest.sessionId))
        .order("desc")
        .first();
      if (!row || row._id !== latest._id) throw denied();
    }
    let sessions = 0,
      participants = 0,
      qr = 0,
      manual = 0,
      legacy = 0;
    for (const event of events.filter((r) => r.token)) {
      const { people } = await adminRead(ctx, host._id, event._id);
      if (people.length) sessions++;
      participants += people.length;
      for (const p of people) {
        if (p.source === "QR") qr++;
        else manual++;
        if (!p.snapshot) legacy++;
        if ("code" in p || "studentId" in p || "ref" in p) throw denied();
      }
    }
    return { sessions, participants, qr, manual, legacy };
  },
});

// Create the event and the exact authorized payload in the same transaction.
// Neither roster views nor a refresh of the staff page issue a workbook.
async function issue(
  ctx: MutationCtx,
  host: Id<"programs">,
  actor: Doc<"sessionExports">["actor"],
  data: Awaited<ReturnType<typeof read>>,
) {
  const exportId = await ctx.db.insert("sessionExports", {
    programId: host,
    sessionId: data.session.id,
    actor,
    staffEmail: actor === "admin" ? undefined : (await identity(ctx)).email,
    title: data.session.name,
    startsAt: data.session.startsAt,
    participants: data.people.length,
  });
  return { ...data, exportId };
}

export const staffExport = mutation({
  args: { programId, sessionId },
  handler: async (ctx, { programId, sessionId }) => {
    const { data, actor, host } = await staffRead(ctx, programId, sessionId);
    return issue(ctx, host, actor, data);
  },
});
export const adminExport = internalMutation({
  args: { programId, sessionId },
  handler: async (ctx, { programId, sessionId }) =>
    issue(ctx, programId, "admin", await adminRead(ctx, programId, sessionId)),
});

// The browser can report handing a file to its download manager, never a disk save.
const ack = { programId, sessionId, exportId: v.id("sessionExports") };
async function started(
  ctx: MutationCtx,
  host: Id<"programs">,
  session: Id<"infoSessions">,
  actor: Doc<"sessionExports">["actor"],
  id: Id<"sessionExports">,
) {
  const event = await ctx.db.get(id);
  if (
    !event ||
    event.actor !== actor ||
    event.programId !== host ||
    event.sessionId !== session
  )
    throw denied();
  if (event.startedAt !== undefined) return;
  const now = Date.now();
  if (now - event._creationTime > 15 * 60_000) throw denied();
  await ctx.db.patch(id, { startedAt: now });
}
export const staffStarted = mutation({
  args: ack,
  handler: async (ctx, { programId, sessionId, exportId }) => {
    const { member, programs, allowed } = await scope(ctx, programId);
    const session = await ctx.db.get(sessionId);
    if (
      !session?.token ||
      !programs.has(session.programId) ||
      !credited(session).some((id) => allowed.has(id))
    )
      throw denied();
    await started(ctx, session.programId, sessionId, member._id, exportId);
  },
});
export const adminStarted = internalMutation({
  args: ack,
  handler: async (ctx, { programId, sessionId, exportId }) => {
    await activeProgram(ctx, programId);
    await started(ctx, programId, sessionId, "admin", exportId);
  },
});

// The admin dashboard is the only reader of the audit log.
export const exportHistory = internalQuery({
  args: {
    programId,
    sessionId: v.optional(sessionId),
    cursor: v.union(v.string(), v.null()),
  },
  handler: async (ctx, { programId, sessionId, cursor }) => {
    await activeProgram(ctx, programId);
    if (sessionId && (await ctx.db.get(sessionId))?.programId !== programId)
      throw denied();
    const query = ctx.db.query("sessionExports");
    const scope = sessionId
      ? query.withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      : query.withIndex("by_program", (q) => q.eq("programId", programId));
    const result = await scope.order("desc").paginate({ numItems: 25, cursor });
    const entries = await Promise.all(
      result.page.map(async (row) => {
        if (row.programId !== programId) throw denied();
        const member =
          row.actor === "admin" ? null : await ctx.db.get(row.actor);
        const email = row.staffEmail;
        const name =
          row.actor === "admin"
            ? "Continua admin"
            : member?.displayName?.trim() || email || "Former staff member";
        return {
          id: row._id,
          actor: name,
          email: name === email ? undefined : email,
          title: row.title,
          startsAt: row.startsAt,
          participants: row.participants,
          requestedAt: row._creationTime,
          startedAt: row.startedAt,
        };
      }),
    );
    return { entries, cursor: result.isDone ? null : result.continueCursor };
  },
});
