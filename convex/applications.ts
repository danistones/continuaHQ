import { reviewStatus } from "./poolModel.ts";
import { ConvexError, v } from "convex/values";
import {
  env as deployment,
  query,
  mutation,
  action,
  internalQuery,
  internalMutation,
  type QueryCtx,
} from "./_generated/server.js";
import { internal } from "./_generated/api.js";
import type { Doc, Id } from "./_generated/dataModel";
import { currentStudent, originalDocuments, profileFor } from "./onboarding.ts";
import { activeProgram, requireProgram } from "./portals.ts";
import { publishedProgram } from "./programRelease.ts";
import {
  applicationForm,
  calendarDay,
  attestation,
  phase,
  emptyForm,
  type Condition,
  type Packet,
} from "./applicationModel.ts";
import { college } from "../program-review/transfer.ts";
import { evidence, qualify, selectedPlans } from "./intake.ts";
import {
  hasCertificate,
  degreeShown,
  missingEvidence,
  proofFor,
  proofStatus,
} from "./evidence.ts";
import { cleanText, maxBytes, validateDraft } from "./setup.ts";
import {
  type Requirement,
  currentYearSession,
  requiresInPersonSession,
  validDay,
} from "./programPolicy.ts";
import { steps } from "./poolModel.ts";
import { workspaces, syncInterests } from "./poolInterests.ts";
import { confirmedRecords } from "../src/onboarding/confirmed.ts";
import { compareSaved } from "../src/onboarding/estimate.ts";
import { reviewEstimate } from "../src/onboarding/reviewEstimate.ts";

import { submittedRecord } from "./reviewModel.ts";

const target = { cohortId: v.id("programCohorts") };
const fail = (message: string): never => {
  throw new ConvexError(message);
};
async function student(ctx: QueryCtx) {
  const s = await currentStudent(ctx);
  if (s.completedAt === undefined)
    fail("Complete your student profile before applying.");
  return s;
}
function progress(ctx: QueryCtx, s: Doc<"students">, c: Doc<"programCohorts">) {
  return ctx.db
    .query("applicationProgress")
    .withIndex("by_application", (q) =>
      q
        .eq("studentId", s._id)
        .eq("programId", c.programId)
        .eq("cohort", c.settings.name),
    )
    .unique();
}
export function receipt(ctx: QueryCtx, id: Id<"applicationProgress">) {
  return ctx.db
    .query("applicationPackets")
    .withIndex("by_progress", (q) => q.eq("progressId", id))
    .unique();
}
async function resolve(
  ctx: QueryCtx,
  s: Doc<"students">,
  c: Doc<"programCohorts">,
) {
  const p = await activeProgram(ctx, c.programId);
  const institution = await ctx.db.get(p.institutionId);
  const pathway = institution!.code + ":" + p.code;
  if (!qualify(s.schools ?? [], s.pathways ?? []).includes(pathway))
    fail("Select this program in Pathways first.");
  const release = await publishedProgram(
    ctx,
    institution!.code,
    p.code,
    undefined,
    c.settings.name,
  );
  if (
    !release ||
    release.window?.name !== c.settings.name ||
    release.revision !== c.ruleRevision ||
    !release.rules.requirements.length
  )
    return fail("This cohort has no matching published requirements.");
  const zone = release.guide?.pathway.zone ?? "America/Los_Angeles";
  const today = calendarDay(Date.now(), zone);
  return {
    pathway,
    release,
    zone,
    today,
    period: phase(today, c.settings.opens, c.settings.closes),
  };
}

// Never treat a dated public guide or an onboarding preference as a receiving workspace.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const s = await student(ctx);
    const paths = qualify(s.schools ?? [], s.pathways ?? []);
    const assigned = await workspaces(ctx, paths);
    const terms = await Promise.all(
      assigned.map(async ({ programId, pathway }) => {
        const cohorts = await ctx.db
          .query("programCohorts")
          .withIndex("by_program_term", (q) => q.eq("programId", programId))
          .collect();
        const plans = await Promise.all(
          cohorts.map(async (c) => {
            const row = await progress(ctx, s, c);
            if (row?.submittedAt !== undefined) return null;
            const [school, code] = pathway.split(":");
            const release = await publishedProgram(
              ctx,
              school,
              code,
              undefined,
              c.settings.name,
            );
            if (
              !release?.window ||
              release.window.name !== c.settings.name ||
              release.revision !== c.ruleRevision ||
              !release.rules.requirements.length
            )
              return null;
            const zone = release.guide?.pathway.zone ?? "America/Los_Angeles";
            const { name, opens, closes } = c.settings;
            const period = phase(calendarDay(Date.now(), zone), opens, closes);
            return {
              cohortId: c._id,
              pathway,
              name,
              opens,
              closes,
              zone,
              period,
              step: row?.step ?? null,
            };
          }),
        );
        return plans.filter((x) => x !== null);
      }),
    );
    const packets = await ctx.db
      .query("applicationPackets")
      .withIndex("by_student", (q) => q.eq("studentId", s._id))
      .order("desc")
      .collect();
    const submitted = await Promise.all(
      packets.map(async (r) => {
        const item = await ctx.db.get(r.progressId);
        const { college, program, cohort, pathway } = r.packet;
        return {
          college,
          program,
          cohort,
          pathway,
          progressId: r.progressId,
          signedAt: r.signedAt,
          zone: r.packet.zone,
          status: reviewStatus(item?.status ?? "Submitted"),
        };
      }),
    );
    return {
      terms: terms.flat().sort((a, b) => a.opens.localeCompare(b.opens)),
      submitted,
    };
  },
});

async function envelope(ctx: QueryCtx, cohortId: Id<"programCohorts">) {
  const s = await student(ctx);
  const c = await ctx.db.get(cohortId);
  if (!c) return fail("This cohort is unavailable.");
  const row = await progress(ctx, s, c);
  return { s, c, row };
}

function academic(
  due: Condition[],
  title: string,
  detail: string,
  state: Condition["state"],
) {
  due.push({ title, detail, state });
}

async function sessionDateFor(
  ctx: QueryCtx,
  s: Doc<"students">,
  c: Doc<"programCohorts">,
  session: Requirement | undefined,
  year: string,
  today: string,
) {
  const candidates = session
    ? ctx.db
        .query("programAttendance")
        .withIndex("by_attendance", (q) =>
          q
            .eq("studentId", s._id)
            .eq("programId", c.programId)
            .gte(
              "attendedOn",
              currentYearSession(session) ? year + "-01-01" : "",
            )
            .lte("attendedOn", today),
        )
        .order("desc")
    : null;
  const eligible =
    session && requiresInPersonSession(session)
      ? candidates?.filter((q) => q.neq(q.field("sessionMode"), "Online"))
      : candidates;
  const attendance = await eligible?.first();
  const recorded =
    attendance && validDay(attendance.attendedOn)
      ? attendance.attendedOn
      : null;
  return recorded;
}

// This receipt can be opened during onboarding. It reads the same cohort
// release and attendance selection as prepare, without starting an application.
export const sessionPrefill = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const student = await currentStudent(ctx);
    if (!/^[a-f0-9]{32}$/.test(token)) return null;
    const event = await ctx.db
      .query("infoSessions")
      .withIndex("by_session_token", (q) => q.eq("token", token))
      .unique();
    if (!event) return null;
    const saved = await ctx.db
      .query("programAttendance")
      .withIndex("by_session_student", (q) =>
        q.eq("sessionId", event._id).eq("studentId", student._id),
      )
      .unique();
    if (!saved) return null;
    const own =
      saved.interestProgramId === saved.programId &&
      (event.pathwayIds ?? [event.programId]).includes(saved.programId);
    if (!own || !saved.interestCohortId)
      return {
        note: own
          ? "Choose an application cohort later to see whether this session qualifies."
          : "Your selected program differs from the host. This date applies to the host program only.",
        date: null,
        cohort: null,
      };
    const c = await ctx.db.get(saved.interestCohortId);
    if (!c || c.programId !== saved.programId) return null;
    const program = await activeProgram(ctx, saved.programId),
      school = await ctx.db.get(program.institutionId);
    if (!school?.active) return null;
    const cohort = c.settings.name;
    const row = await progress(ctx, student, c);
    if (row?.submittedAt !== undefined)
      return {
        note: "Your submitted application remains unchanged.",
        date: null,
        cohort,
      };
    const release = await publishedProgram(
      ctx,
      school.code,
      program.code,
      undefined,
      cohort,
    );
    if (
      !release ||
      release.window?.name !== cohort ||
      release.revision !== c.ruleRevision
    )
      return {
        note: "This cohort’s requirements are unavailable.",
        date: null,
        cohort,
      };
    const today = calendarDay(
      Date.now(),
      release.guide?.pathway.zone ?? "America/Los_Angeles",
    );
    if (today > c.settings.closes)
      return { note: "This application window is closed.", date: null, cohort };
    const session = release.rules.requirements.find(
      (r) =>
        r.due === "application" && r.kind === "attendance" && !r.conditional,
    );
    if (!session)
      return {
        note: "This cohort has no required session date.",
        date: null,
        cohort,
      };
    const year = (today < c.settings.opens ? c.settings.opens : today).slice(
      0,
      4,
    );
    const date = await sessionDateFor(ctx, student, c, session, year, today);
    // Older QR pages render a panel for any non-null response.
    if (
      !date &&
      currentYearSession(session) &&
      !saved.attendedOn.startsWith(year + "-")
    )
      return null;
    return {
      date,
      cohort,
      note: date
        ? "Information session attended"
        : "This cohort requires in-person attendance.",
    };
  },
});

async function prepare(
  ctx: QueryCtx,
  env: Awaited<ReturnType<typeof envelope>>,
  nextForm?: Packet["form"],
) {
  const { s, c, row } = env;
  const { pathway, release, zone, today, period } = await resolve(ctx, s, c);
  const { profile, catalog } = await profileFor(ctx, s, 2, {
    id: pathway,
    release,
  });
  const { draft, programRules } = profile;
  const plans = selectedPlans(draft, programRules);
  const plan = plans[0];
  if (!plan) return fail("Select this program in Pathways first.");
  const answers = nextForm ?? row?.form ?? emptyForm;
  const due = release.rules.requirements.filter((r) => r.due === "application");
  const idRule = due.find((r) => r.sourceKey === "id" && !r.conditional);
  const session = due.find((r) => r.kind === "attendance" && !r.conditional);
  const year = (period === "Upcoming" ? c.settings.opens : today).slice(0, 4);
  const recorded = await sessionDateFor(ctx, s, c, session, year, today);
  const form = recorded ? { ...answers, attendedOn: recorded } : answers;
  const questionIssues: string[] = [];
  const documentIssues: string[] = [];
  const academicIssues: string[] = [];
  const profileError = validateDraft(
    { ...draft, schools: [pathway.split(":")[0]], cohorts: undefined },
    true,
    today,
    false,
    programRules,
  );
  if (profileError) questionIssues.push(profileError);
  if (!profile.email)
    questionIssues.push("Verify your email before submitting.");
  if (!draft.documentConsent)
    documentIssues.push("Review document permission in your profile.");
  if (idRule && !form.studentNumber.trim())
    questionIssues.push("Enter your college student ID.");
  if (session && (!validDay(form.attendedOn) || form.attendedOn > today))
    questionIssues.push("Enter the date of the session you attended.");
  else if (session && currentYearSession(session)) {
    if (!form.attendedOn.startsWith(year + "-"))
      questionIssues.push(
        "Attend an information session in " + year + " before applying.",
      );
  }
  const scoped = profile.documents.filter(
    (d) =>
      !("requirement" in d) ||
      !d.requirement ||
      d.requirement.program === pathway,
  );
  const raw = await originalDocuments(ctx, s);
  const originals = [...raw.transcripts, ...raw.teas, ...raw.supplements];
  // Verify each PDF against storage before allowing a waiver, points or Review.
  const byDocument = new Map<
    (typeof scoped)[number],
    (typeof originals)[number]
  >();
  const available = new Set<(typeof scoped)[number]>();
  await Promise.all(
    scoped.map(async (d) => {
      const t = d.target,
        f = d.file;
      if (!f || (t.kind === "teas" && !plan.teas)) return;
      const original = originals.find(
        (o) =>
          o.fileKey === t.fileKey &&
          (t.kind === "school"
            ? "school" in o && o.school === t.school
            : t.kind === "supplemental"
              ? "label" in o && o.label === t.label
              : !("label" in o) && !("school" in o)),
      );
      if (!original?.file || original.file.uploadedAt !== f.uploadedAt)
        return fail("The files changed. Reopen your draft.");
      byDocument.set(d, original);
      const meta = await ctx.db.system.get("_storage", original.file.storageId);
      if (
        meta &&
        meta.size > 0 &&
        meta.size === f.size &&
        meta.size <= maxBytes &&
        meta.contentType === "application/pdf" &&
        f.uploadedAt > 0 &&
        f.name.trim()
      )
        available.add(d);
    }),
  );
  const docs = scoped.filter((d) => !d.file || available.has(d));
  const needs = evidence(
    plans,
    draft.responses ?? [],
    profile.requests,
    hasCertificate(docs),
    degreeShown(docs),
  );
  const labels = new Set([...needs.labels, ...needs.assigned]);
  for (const label of [...labels]) {
    const proof = proofFor(plans, docs, label);
    if (proof?.target.kind === "supplemental") labels.add(proof.target.label);
  }
  // An upload intent is only a draft selection. It can never become an attachment.
  type Target = (typeof scoped)[number]["target"];
  const uploads: { target: Target; required: boolean; key: string }[] = [];
  function request(target: Target, required: boolean) {
    uploads.push({ target, required, key: "upload:" + JSON.stringify(target) });
  }
  for (const d of docs)
    if (
      d.target.kind === "school" &&
      "collegeId" in d &&
      d.collegeId &&
      !d.file
    )
      request(d.target, true);
  if (
    needs.teas &&
    !scoped.some((d) => d.target.kind === "teas" && !d.target.fileKey)
  )
    request({ kind: "teas" }, true);
  for (const label of new Set([...labels, ...plan.required])) {
    if (
      !proofFor(plans, docs, label) &&
      !profile.documents.some(
        (d) =>
          d.target.kind === "supplemental" &&
          d.target.label === label &&
          !d.target.fileKey,
      )
    )
      request({ kind: "supplemental", label }, labels.has(label));
  }
  const options = scoped.flatMap((d) => {
    const t = d.target,
      f = d.file;
    if (!f || (t.kind === "teas" && !needs.teas)) return [];
    const original = byDocument.get(d);
    if (!original?.file) return fail("The files changed. Reopen your draft.");
    const key = original._id + "." + f.uploadedAt;
    const title =
      t.kind === "teas" ? "ATI TEAS" : t.kind === "school" ? t.school : t.label;
    const required =
      t.kind === "school" || t.kind === "teas" || labels.has(t.label);
    const selected = required || form.extras.includes(key);
    const valid =
      available.has(d) &&
      f.checkedKind === t.kind &&
      !!f.reading &&
      f.reading.method !== "unreadable" &&
      f.nameMatch !== "different" &&
      (t.kind !== "supplemental" || proofStatus(plans, d, t.label) !== "wrong");
    if (required && !valid)
      documentIssues.push(
        available.has(d)
          ? "Check the file and name for " + title + "."
          : "File unavailable. Replace " + title + ".",
      );

    return [
      {
        document: d,
        file: original.file,
        summary: { key, title, name: f.name, uploadedAt: f.uploadedAt },
        required,
        selected,
        valid,
      },
    ];
  });
  const attachments = options.filter((o) => o.selected && o.valid);
  const chosen = docs.filter(
    (d) => !d.file || attachments.some((a) => a.document === d),
  );
  const missing = missingEvidence(
    draft,
    chosen,
    profile.requests,
    profile.coverage,
    programRules,
  );
  documentIssues.push(...missing.map((m) => m.message));
  if (profile.coverage !== "complete")
    documentIssues.push(
      "Confirm that transcripts cover every college attended.",
    );
  const { files, choices } = confirmedRecords(
    { ...profile, documents: chosen },
    pathway,
  );
  const guide = release.guide;
  const evaluation =
    guide && catalog
      ? compareSaved(
          guide.pathway,
          files,
          choices,
          {
            ...catalog,
            guidance: guide.guidance,
            pathName: guide.pathway.name,
          },
          undefined,
          pathway,
        )
      : null;
  const estimate: ReturnType<typeof reviewEstimate> = evaluation
    ? reviewEstimate(evaluation, choices)
    : null;
  const conditions: Condition[] = [];
  const courseIndexes: number[] = [];
  for (const r of due.filter((r) => !r.conditional)) {
    const key = r.sourceKey;
    if (r.kind === "course") {
      courseIndexes.push(conditions.length);
      const match = evaluation?.matches.find((m) => m.row.key === key);
      const a = match?.attempt;
      const result = match?.status;
      const source = a
        ? [a.code, college(a.campus), a.term, a.grade && "Grade " + a.grade]
            .filter(Boolean)
            .join(" · ")
        : "";
      const need = [
        r.courses,
        r.grade && r.grade + " minimum",
        r.years && r.years + " yr",
        r.inPersonLab && "In-person lab",
      ]
        .filter(Boolean)
        .join(" · ");
      const blocked =
        result === "unmet" ||
        result === "planned" ||
        result === "missing" ||
        !!match?.lowGradeMatch ||
        !!(a && !a.grade);
      const matched =
        !!a &&
        !blocked &&
        (match?.courseStatus === "met" || !!match?.usableForEstimate);
      conditions.push({
        title: r.title,
        state: blocked ? "blocked" : result === "met" ? "matched" : "review",
        detail: [need, source, match?.reason].filter(Boolean).join(" — "),
        course: {
          source,
          matched,
          rule: need,
          note:
            matched && result !== "met"
              ? !match?.courseMatched
                ? "The college still needs to verify transfer credit" +
                  (r.inPersonLab ? " and the lab format." : ".")
                : match?.labOnly
                  ? "The college still needs to verify the lab format."
                  : "The college will confirm equivalency."
              : (match?.reason ?? "Check with the program"),
        },
      });
    } else if (r.kind === "gpa") {
      const science = key === "gpa-life";
      const value = science
        ? evaluation?.scienceGPA?.value
        : key === "gpa-cumulative"
          ? evaluation?.overall?.value
          : undefined;
      const complete = science
        ? evaluation?.scienceReady
        : !!evaluation?.overall;
      const minimum = r.minimum ?? 0;
      academic(
        conditions,
        r.title,
        (value === undefined
          ? "College calculation needed"
          : value.toFixed(2) + (complete ? "" : " provisional")) +
          " · " +
          minimum +
          " minimum",
        value !== undefined && complete
          ? value < minimum
            ? "blocked"
            : "matched"
          : "review",
      );
    } else if (r.kind === "exam") {
      const exam = key === "teas" ? evaluation?.exam : undefined;
      academic(
        conditions,
        r.title,
        (exam
          ? exam.score + "% · " + exam.date
          : "No eligible result verified") +
          " · " +
          (r.minimum ?? 0) +
          "% minimum",
        key !== "teas"
          ? "review"
          : exam && exam.date <= today && exam.score >= (r.minimum ?? 0)
            ? "matched"
            : "blocked",
      );
    }
  }
  if (guide && due.some((r) => r.kind === "course") && !evaluation)
    documentIssues.push(
      "Resolve conflicting or unreadable transcripts in Documents.",
    );
  const requiredIssues = [...new Set(documentIssues)];
  if (form.extras.some((k) => !attachments.some((a) => a.summary.key === k)))
    documentIssues.push(
      form.extras.some((k) => k.startsWith("upload:"))
        ? "Upload the selected PDF or clear Include."
        : "An optional file changed. Check your selection in Documents.",
    );
  for (const condition of conditions)
    if (condition.state === "blocked")
      academicIssues.push("Check " + condition.title + " before applying.");
  const notices = due
    .filter(
      (r) =>
        (r.conditional && r.sourceKey !== "school") ||
        (r.kind === "document" && r.sourceKey === "files"),
    )
    .map((r) => r.title + " · " + r.evidence);
  const { firstName, lastName, phone, mailing } = draft;
  // Prefer the admissions page over a form URL that can change by cycle.
  const references = [
    ...(guide?.pathway.entries.find((e) => e.value.kind === "window")
      ?.evidence ?? []),
    ...(guide?.pathway.entries.find((e) => e.key === "files")?.evidence ?? []),
  ];
  const instructionsUrl = references
    .map(
      (ref) =>
        guide?.sources.find(
          (s) =>
            s.key === ref.source &&
            s.state === "Captured" &&
            s.url.startsWith("https://"),
        )?.url,
    )
    .find(Boolean);
  const packet: Packet = {
    instructionsUrl,
    pathway,
    college: plan.college,
    program: plan.name,
    cohort: c.settings.name,
    opens: c.settings.opens,
    closes: c.settings.closes,
    zone,
    ruleRevision: release.revision,
    deadlineRevision: c.revision,
    guideDigest: guide?.pathway.digest,
    applicant: {
      name: (firstName + " " + lastName).trim(),
      email: profile.email ?? "",
      phone,
      mailing: [
        mailing.street,
        s.mailing?.unit,
        mailing.city,
        mailing.state + " " + mailing.zip,
      ]
        .filter(Boolean)
        .join(", "),
    },
    form,
    ...(recorded ? { sessionRecorded: true as const } : {}),
    questions: plan.questions.flatMap((q) =>
      q.options.filter((o) => choices.includes(o.id)).map((o) => o.label),
    ),
    responses: draft.responses ?? [],
    conditions,
    metrics:
      estimate?.rows.flatMap((row) => {
        const factor = evaluation?.results.find((f) => f.row.key === row.key);
        if (
          !factor ||
          (!factor.row.value.gpaScope && row.key !== "points-teas")
        )
          return [];
        const value = factor.numericValue;
        return [
          {
            title: row.title,
            value:
              value === undefined
                ? factor.summary
                : row.key === "points-teas"
                  ? value + "%"
                  : value.toFixed(2),
            maximum: factor.row.value.max,
            points: factor.points,
            provisional: !!factor.provisional,
          },
        ];
      }) ?? [],
    notices,
    files: attachments.map((a) => a.summary),
    score: estimate
      ? {
          documented: estimate.documented,
          projected: estimate.projected,
          maximum: estimate.maximum,
        }
      : null,
  };
  // Bind a signature to the exact review, including the PDF versions, the rules and all submitted fields.
  const stamp = JSON.stringify([
    attestation,
    packet,
    attachments.map((a) => [a.file.storageId, a.file.confirmedAt]),
    s.revision,
    row?.revision ?? 0,
  ]);
  const version = btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(stamp)),
      ),
    ),
  );
  return {
    attachments,
    academics: (at: number) =>
      submittedRecord(
        { firstName, lastName },
        attachments.map(({ document, file, summary }) => ({
          target: document.target,
          reading: file.reading!,
          uploadedAt: summary.uploadedAt,
          key: summary.key,
        })),
        guide && catalog
          ? {
              path: guide.pathway,
              catalog: {
                ...catalog,
                guidance: guide.guidance,
                pathName: guide.pathway.name,
              },
            }
          : undefined,
        evaluation,
        choices,
        new Date(at),
        release.rules.gradeScale,
      ),
    view: {
      packet,
      version,
      issues: [
        ...new Set([...questionIssues, ...documentIssues, ...academicIssues]),
      ],
      readiness: {
        courseIndexes,
        requiredIssues,
        questionIssues: [...new Set(questionIssues)],
        documentIssues: [...new Set(documentIssues)],
      },
      scoring: plan.method === "points" || plan.method === "hybrid",
      breakdown:
        estimate?.rows.map(({ key, title, documented, projected, scored }) => ({
          key,
          title,
          documented,
          projected,
          scored,
        })) ?? [],
      period,
      today,
      step: row?.step ?? 0,
      revision: row?.revision ?? 0,
      idPrompt: idRule?.evidence,
      attendancePrompt:
        session && currentYearSession(session)
          ? session.evidence + " Apply with a " + year + " session."
          : session?.evidence,
      uploads,
      options: options.map((o) => ({
        ...o.summary,
        target: o.document.target,
        requirement:
          "requirement" in o.document ? o.document.requirement : undefined,
        required: o.required,
        valid: o.valid,
      })),
      attestation,
    },
  };
}

// Read the actual application packet for a recent synthetic manual entry.
// Never start, complete or sign an application to test the attendance field.
export const manualTestPacket = internalQuery({
  args: { email: v.string(), token: v.string() },
  handler: async (ctx, { email, token }) => {
    if (
      deployment.CONVEX_CLOUD_URL !==
        "https://abundant-crocodile-963.convex.cloud" ||
      deployment.CLERK_JWT_ISSUER_DOMAIN !==
        "https://known-platypus-9562.clerk.accounts.dev" ||
      !/^continua-session-[a-f0-9]{12}\+clerk_test@example\.com$/.test(email) ||
      !/^[a-f0-9]{32}$/.test(token)
    )
      return fail("Development session tests only.");
    const event = await ctx.db
      .query("infoSessions")
      .withIndex("by_session_token", (q) => q.eq("token", token))
      .unique();
    if (
      !event?.testCohortId ||
      event.details.place !== "Development test · LBCC ADN"
    )
      return fail("Missing development session.");
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (!user || user.role !== "student" || user.status !== "active")
      return null;
    const s = await ctx.db
      .query("students")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .unique();
    if (!s) return null;
    const visit = await ctx.db
      .query("programAttendance")
      .withIndex("by_session_student", (q) =>
        q.eq("sessionId", event._id).eq("studentId", s._id),
      )
      .unique();
    if (!visit) return null;
    if (
      !visit.manual ||
      !visit.confirmation ||
      !visit.checkedInAt ||
      Date.now() - visit.checkedInAt > 3600000 ||
      visit.interestCohortId !== event.testCohortId ||
      visit.programId !== event.programId
    )
      return fail("Check manual attendance and selected cohort.");
    const c = await ctx.db.get(event.testCohortId);
    if (!c || c.programId !== visit.programId || (await progress(ctx, s, c)))
      return fail("Expected a fresh test cohort application.");
    const { view } = await prepare(ctx, {
      s: { ...s, userId: user._id },
      c,
      row: null,
    });
    return {
      recorded: view.packet.sessionRecorded === true,
      date: view.packet.form.attendedOn,
      cohort: c.settings.name,
      matches:
        view.packet.form.attendedOn === visit.attendedOn &&
        visit.attendedOn === event.details.date,
    };
  },
});

export const review = query({
  args: target,
  handler: async (ctx, { cohortId }) => {
    const env = await envelope(ctx, cohortId);
    if (env.row?.submittedAt !== undefined) return null;
    const selected = await workspaces(
      ctx,
      qualify(env.s.schools ?? [], env.s.pathways ?? []),
    );
    if (!selected.some((w) => w.programId === env.c.programId)) return null;
    return (await prepare(ctx, env)).view;
  },
});

export const save = mutation({
  args: {
    ...target,
    revision: v.number(),
    step: v.number(),
    form: applicationForm,
  },
  handler: async (ctx, { cohortId, revision, step, form }) => {
    const { s, c, row } = await envelope(ctx, cohortId);
    if (row?.submittedAt !== undefined)
      return fail("Application already submitted.");
    if ((row?.revision ?? 0) !== revision)
      return fail("This draft changed. Reopen it before saving.");
    if (!Number.isInteger(step) || step < 0 || step > steps.length)
      return fail("Unknown step.");
    const { period, release } = await resolve(ctx, s, c);
    if (period === "Closed") return fail("This application window has closed.");
    const required = release.rules.requirements.filter(
      (r) => r.due === "application" && !r.conditional,
    );
    const studentNumber = required.some((r) => r.sourceKey === "id")
      ? cleanText(form.studentNumber)
      : "";
    const attendedOn = required.some((r) => r.kind === "attendance")
      ? form.attendedOn
      : "";
    if (
      studentNumber.length > 40 ||
      (attendedOn && !validDay(attendedOn)) ||
      form.extras.length > 100 ||
      form.extras.some((k) => k.length > (k.startsWith("upload:") ? 512 : 120))
    )
      return fail("Check your application details.");
    const state = {
      form: { studentNumber, attendedOn, extras: [...new Set(form.extras)] },
      revision: revision + 1,
      step,
    };
    if (step === steps.length) {
      const { view } = await prepare(ctx, { s, c, row }, state.form);
      if (view.readiness.documentIssues.length)
        return fail(view.readiness.documentIssues[0]);
    }
    if (row) await ctx.db.patch(row._id, state);
    else {
      await syncInterests(ctx, s._id, s.schools ?? []);
      await ctx.db.insert("applicationProgress", {
        ...state,
        studentId: s._id,
        programId: c.programId,
        cohort: c.settings.name,
        status: "Draft",
      });
    }
    return state.revision;
  },
});

export const submit = mutation({
  args: {
    ...target,
    version: v.string(),
    signature: v.string(),
    certify: v.boolean(),
  },
  handler: async (ctx, { cohortId, version, signature, certify }) => {
    const env = await envelope(ctx, cohortId);
    const { row, c, s } = env;
    if (!row || row.step !== steps.length)
      return fail("Review the application before submitting.");
    if (row.submittedAt !== undefined) {
      const prior = await receipt(ctx, row._id);
      if (prior?.version === version) return row._id;
      return fail("Already submitted. Open the receipt in your profile.");
    }
    if (
      deployment.CONVEX_CLOUD_URL ===
        "https://kindred-shark-107.convex.cloud" &&
      s.userId &&
      (await ctx.db.get(s.userId))?.tester
    )
      return fail(
        "Test accounts can save drafts but cannot sign a production application.",
      );
    const { attachments, view, academics } = await prepare(ctx, env);
    if (view.period !== "Open")
      return fail("This application window is not open.");
    if (view.readiness.documentIssues.length)
      return fail(view.readiness.documentIssues[0]);
    if (view.version !== version)
      return fail(
        "The record, files or requirements changed. Review and sign again.",
      );
    if (view.issues.length) return fail(view.issues[0]);
    if (!attachments.length) return fail("Check your application documents.");
    if (
      !certify ||
      !cleanText(signature) ||
      cleanText(signature).toLowerCase() !==
        view.packet.applicant.name.toLowerCase()
    )
      return fail("Confirm the statement and type your full legal name.");
    const signedAt = Date.now();
    for (const { file, summary } of attachments) {
      const meta = await ctx.db.system.get("_storage", file.storageId);
      if (
        !meta ||
        meta.size !== file.size ||
        meta.size > maxBytes ||
        meta.contentType !== "application/pdf"
      )
        return fail("File unavailable. Check " + summary.title + ".");
      const { corrections, ...original } = file;
      await ctx.db.insert("applicationFiles", {
        progressId: row._id,
        key: summary.key,
        storageId: file.storageId,
        hash: meta.sha256,
        file: original,
      });
    }
    await ctx.db.insert("applicationAcademics", {
      progressId: row._id,
      snapshot: JSON.stringify(academics(signedAt)),
    });
    await ctx.db.insert("applicationPackets", {
      progressId: row._id,
      studentId: s._id,
      programId: c.programId,
      cohortId,
      packet: view.packet,
      signedAt,
      signature: cleanText(signature),
      attestation,
      version,
    });
    await ctx.db.patch(row._id, {
      submittedAt: signedAt,
      status: "Submitted",
      revision: row.revision + 1,
      form: undefined,
    });
    return row._id;
  },
});

const packetRef = {
  progressId: v.id("applicationProgress"),
  asStaff: v.optional(v.boolean()),
};
export async function authorizedPacket(
  ctx: QueryCtx,
  progressId: Id<"applicationProgress">,
  asStaff = false,
) {
  const app = await ctx.db.get(progressId);
  if (!app?.submittedAt) return fail("Receipt unavailable.");
  const viewer = asStaff ? await requireProgram(ctx, app.programId) : null;
  if (viewer) {
    if (viewer.role === "counselor") return fail("Admissions access required.");
  } else if (app.studentId !== (await student(ctx))._id)
    return fail("Receipt unavailable.");
  const copy = await receipt(ctx, progressId);
  if (
    !copy ||
    copy.programId !== app.programId ||
    copy.studentId !== app.studentId ||
    copy.packet.cohort !== app.cohort
  )
    return fail("Receipt unavailable.");
  return { copy, app, viewer };
}
export const submitted = query({
  args: packetRef,
  handler: async (ctx, { progressId, asStaff }) => {
    const { copy, app } = await authorizedPacket(ctx, progressId, asStaff);
    return {
      packet: copy.packet,
      signedAt: copy.signedAt,
      signature: copy.signature,
      attestation: copy.attestation,
      status: reviewStatus(app.status),
    };
  },
});
const fileRef = { ...packetRef, key: v.string() };
export const source = internalQuery({
  args: fileRef,
  handler: async (ctx, { progressId, key, asStaff }) => {
    const { copy } = await authorizedPacket(ctx, progressId, asStaff);
    if (!copy.packet.files.some((f) => f.key === key))
      return fail("Unknown attachment.");
    const f = await ctx.db
      .query("applicationFiles")
      .withIndex("by_progress_key", (q) =>
        q.eq("progressId", progressId).eq("key", key),
      )
      .unique();
    if (!f) return fail("File unavailable.");
    return { id: f.storageId, hash: f.hash };
  },
});
export const logAccess = internalMutation({
  args: { progressId: packetRef.progressId, key: v.string() },
  handler: async (ctx, { progressId, key }) => {
    const { copy, viewer } = await authorizedPacket(ctx, progressId, true);
    if (!viewer || !copy.packet.files.some((f) => f.key === key))
      return fail("Unknown attachment.");
    await ctx.db.insert("applicantDownloads", {
      progressId,
      key,
      member: viewer.membershipId,
      at: Date.now(),
    });
  },
});
export const download = action({
  args: fileRef,
  handler: async (ctx, args): Promise<ArrayBuffer> => {
    const ref = internal.applications.source;
    const { id, hash } = await ctx.runQuery(ref, args);
    const blob = await ctx.storage.get(id);
    if (!blob) return fail("File unavailable.");
    const bytes = await blob.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    if (
      btoa(String.fromCharCode(...new Uint8Array(digest))) !== hash ||
      (await ctx.runQuery(ref, args)).id !== id
    )
      return fail("Check this document with the program.");
    if (args.asStaff)
      await ctx.runMutation(internal.applications.logAccess, {
        progressId: args.progressId,
        key: args.key,
      });
    return bytes;
  },
});
