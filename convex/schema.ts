import { equivalencyTable, determination } from "./courseDeterminations.ts";
import { documentEvent, filePurpose } from "./profileEvent.ts";
import { pdfStatusFields } from "./pdfStatus.ts";
import { providerIssue } from "./providerIssue.ts";
import { photoPositions } from "./photoPositions.ts";
import { details } from "./sessionModel.ts";
import { applicationForm, packet } from "./applicationModel.ts";
import { settings } from "./cohorts.ts";
import { requirement } from "./programPolicy.ts";
import { criterion, applicationStatus } from "./poolModel.ts";
import { coursework, edit } from "./recordFields.ts";
import { guideTables, guideFields, gradeScale } from "./guideSchema.ts";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { coverage, request, requirementLink } from "./intake.ts";
import { reading } from "./readings.ts";
import { draftValidator, step } from "./setup.ts";

export const staffRole = v.union(
  v.literal("program_administrator"),
  v.literal("program_director"),
  v.literal("program_co_director"),
  v.literal("program_coordinator"),
  v.literal("counselor"),
);
const editor = v.union(v.id("programMemberships"), v.literal("owner"));
export const documentFile = v.object({
  corrections: v.optional(v.array(edit)),
  checkedKind: v.optional(
    v.union(v.literal("school"), v.literal("teas"), v.literal("supplemental")),
  ),
  reading: v.optional(reading),
  confirmedAt: v.optional(v.number()),
  storageId: v.id("_storage"),
  name: v.string(),
  size: v.number(),
  uploadedAt: v.number(),
});
export const userFields = {
  tokenIdentifier: v.string(),
  clerkUserId: v.string(),
  // Pre-sync accounts have no email or sign-in claim until Clerk supplies one.
  email: v.optional(v.string()),
  role: v.union(v.literal("student"), v.literal("staff")),
  deletionHold: v.optional(v.boolean()),
  tester: v.optional(v.boolean()),
  testerVersion: v.optional(v.number()),
  status: v.union(
    v.literal("active"),
    v.literal("suspended"),
    v.literal("pending_deletion"),
  ),
  createdAt: v.number(),
  updatedAt: v.number(),
  lastSignInAt: v.optional(v.number()),
  clerkUpdatedAt: v.optional(v.number()),
};
export const studentFields = {
  ...draftValidator.partial().fields,
  userId: v.union(v.id("users"), v.null()),
  retiredAt: v.optional(v.number()),
  schemaVersion: v.literal(3),
  revision: v.number(),
  documentRequests: v.optional(v.array(request)),
  documentsDeferred: v.optional(v.boolean()),
  currentStep: v.optional(step),
  onboardingStartedAt: v.optional(v.number()),
  completedAt: v.optional(v.number()),
  contactConsent: v.boolean(),
  contactConsentAt: v.optional(v.number()),
  documentConsentAt: v.optional(v.number()),
  transcriptCoverage: v.optional(coverage),
  // Short-lived server result only. A name discrepancy never stores the PDF
  // or replaces a valid file before the owner resolves it.
  pendingName: v.optional(
    v.object({ key: v.string(), expires: v.number(), reading }),
  ),
};

// Store a pseudonym and operational counts only. No files, names or provider IDs.
const readerFields = {
  student: v.string(),
  process: v.union(
    v.literal("school"),
    v.literal("teas"),
    v.literal("supplemental"),
    v.literal("syllabus"),
  ),
  pages: v.optional(v.number()),
  credits: v.optional(v.number()),
};
export const readerEvent = {
  ...readerFields,
  failed: v.boolean(),
  duration: v.number(),
  cleanupFailed: v.boolean(),
};
export const readerRate = {
  unit: v.union(v.literal("credit"), v.literal("page")),
  usd: v.number(),
};
export default defineSchema({
  // Guard is scoped to one deployment and issuer. Remove the user link on closure.
  deletionRequests: defineTable({
    key: v.string(),
    deployment: v.string(),
    userId: v.optional(v.id("users")),
    state: v.union(
      v.literal("pending"),
      v.literal("closed"),
      v.literal("review"),
    ),
    clerkGone: v.boolean(),
    legacyReader: v.optional(v.boolean()),
    deliveredMail: v.optional(v.boolean()),
    retained: v.boolean(),
    attempts: v.number(),
    generation: v.number(),
    due: v.optional(v.number()),
    issue: v.optional(
      v.union(
        v.literal("hold"),
        v.literal("identity"),
        v.literal("provider"),
        v.literal("stalled"),
        v.literal("inconsistent"),
      ),
    ),
  })
    .index("by_key", ["key"])
    .index("by_due", ["due"]),
  // Encrypted provider references are isolated from the user and usage tables.
  deletionTasks: defineTable({
    issue: v.optional(providerIssue),
    owner: v.string(),
    deployment: v.string(),
    kind: v.union(v.literal("upload"), v.literal("job")),
    handle: v.optional(v.string()),
    state: v.union(v.literal("pending"), v.literal("review")),
    checking: v.boolean(),
    attempts: v.number(),
    generation: v.number(),
    due: v.optional(v.number()),
  })
    .index("by_due", ["due"])
    .index("by_owner", ["owner"]),
  // This link carries no permission. A revoked grant never authorizes another read.
  revokedGrants: defineTable({
    shareId: v.id("recordShares"),
    studentId: v.id("students"),
  }).index("by_student", ["studentId"]),
  // Audit references are deployment-scoped digests, never login identifiers.
  testerEvents: defineTable({
    account: v.string(),
    actor: v.literal("owner"),
    action: v.union(
      v.literal("grant"),
      v.literal("revoke"),
      v.literal("reset"),
    ),
    version: v.number(),
  }),
  readerImport: defineTable({
    before: v.number(),
    source: v.number(),
    cursor: v.union(v.string(), v.null()),
  }),
  pdfUploadStatus: defineTable(pdfStatusFields),
  readerUsage: defineTable({
    ...readerFields,
    at: v.number(),
    historical: v.boolean(),
    tracked: v.optional(v.boolean()),
    tester: v.optional(v.boolean()),
    // Performance fields do not exist on recovered uploads.
    failed: v.optional(v.boolean()),
    duration: v.optional(v.number()),
    cleanupFailed: v.optional(v.boolean()),
  })
    .index("by_time", ["at"])
    .index("by_reader", ["student"]),
  readerPricing: defineTable(readerRate),
  collegeBrands: defineTable({
    institutionId: v.id("institutions"),
    photo: v.optional(v.id("_storage")),
    photos: v.optional(
      v.array(
        v.object({
          file: v.id("_storage"),
          name: v.string(),
          focusX: v.number(),
          focusY: v.number(),
          positions: v.optional(photoPositions),
        }),
      ),
    ),
    logo: v.optional(v.id("_storage")),
    color: v.string(),
    headline: v.string(),
    focusX: v.number(),
    focusY: v.number(),
    revision: v.number(),
    updatedAt: v.number(),
  }).index("by_institution", ["institutionId"]),
  // Roster release metadata only. Resolve staff identity from the original membership.
  sessionExports: defineTable({
    programId: v.id("programs"),
    sessionId: v.id("infoSessions"),
    actor: v.union(v.literal("admin"), v.id("programMemberships")),
    staffEmail: v.optional(v.string()),
    title: v.string(),
    startsAt: v.number(),
    participants: v.number(),
    startedAt: v.optional(v.number()),
  })
    .index("by_session", ["sessionId"])
    .index("by_program", ["programId"]),
  ownerAccess: defineTable({
    hardStop: v.optional(v.number()),
    sessionHash: v.string(),
    expiresAt: v.number(),
    failures: v.array(v.number()),
  }),
  ...guideTables,
  collegeDirectory: defineTable({
    unit: v.string(),
    name: v.string(),
    search: v.string(),
    campusName: v.optional(v.string()),
  })
    .index("by_unit", ["unit"])
    .index("by_name", ["name"])
    .searchIndex("by_text", { searchField: "search" }),
  recordCourses: defineTable({
    studentId: v.id("students"),
    course: coursework,
    school: v.string(),
    updatedAt: v.number(),
  }).index("by_student", ["studentId"]),
  // Course changes are append-only, even after a file is replaced or an entry removed.
  recordHistory: defineTable({
    studentId: v.id("students"),
    actorId: v.id("users"),
    at: v.number(),
    source: v.union(
      v.object({ manualId: v.id("recordCourses") }),
      v.object({
        documentId: v.string(),
        uploadedAt: v.number(),
        key: v.string(),
      }),
    ),
    action: v.union(
      v.literal("Added"),
      v.literal("Edited"),
      v.literal("Removed"),
      v.literal("Corrected"),
      v.literal("Restored"),
    ),
    before: v.record(v.string(), v.string()),
    after: v.record(v.string(), v.string()),
  })
    .index("by_student", ["studentId"])
    .index("by_actor", ["actorId"]),
  courseSyllabi: defineTable({
    studentId: v.id("students"),
    anchor: v.string(),
    code: v.string(),
    school: v.string(),
    term: v.string(),
    uploadedAt: v.number(),
    storageId: v.id("_storage"),
    size: v.number(),
    consentAt: v.number(),
  })
    .index("by_student_anchor", ["studentId", "anchor"])
    .index("by_storage", ["storageId"]),
  recordShares: defineTable({
    studentId: v.id("students"),
    programId: v.id("programs"),
    pathway: v.string(),
    sharedAt: v.number(),
    pdfKeys: v.optional(v.array(v.string())),
    recordNotice: v.optional(v.union(v.literal(1), v.literal(2))),
  })
    .index("by_student_program", ["studentId", "programId"])
    .index("by_program", ["programId"]),
  applicationAcademics: defineTable({
    progressId: v.id("applicationProgress"),
    snapshot: v.string(),
  }).index("by_progress", ["progressId"]),
  courseEquivalencies: equivalencyTable,
  applicantReviews: defineTable({
    determination: v.optional(determination),
    document: v.optional(documentEvent),
    share: v.union(v.id("recordShares"), v.id("applicationPackets")),
    row: v.string(),
    cohort: v.string(),
    revision: v.number(),
    version: v.string(),
    member: v.id("programMemberships"),
    science: v.array(v.number()),
    relevant: v.array(v.number()),
    values: v.array(v.union(v.number(), v.null())),
    included: v.array(v.string()),
    reviewer: v.optional(v.string()),
    role: v.optional(staffRole),
    before: v.optional(v.array(v.union(v.number(), v.null()))),
    added: v.optional(v.array(v.string())),
    removed: v.optional(v.array(v.string())),
    reason: v.optional(v.string()),
    at: v.number(),
  })
    .index("by_determination", [
      "share",
      "cohort",
      "version",
      "determination.index",
      "revision",
    ])
    .index("by_scope", ["share", "cohort", "revision"])
    .index("by_document", ["share", "cohort", "document.key", "revision"])
    .index("by_record", ["share", "row", "cohort", "revision"])
    .index("by_reviewer", ["member", "reviewer"]),
  applicantDownloads: defineTable({
    purpose: v.optional(filePurpose),
    progressId: v.optional(v.id("applicationProgress")),
    shareId: v.optional(v.id("recordShares")),
    programId: v.optional(v.id("programs")),
    member: v.id("programMemberships"),
    key: v.string(),
    at: v.number(),
  })
    .index("by_progress", ["progressId"])
    .index("by_share", ["shareId"]),
  collegeInterests: defineTable({
    studentId: v.id("students"),
    schoolCode: v.string(),
    listed: v.boolean(),
  })
    .index("by_interest_student", ["studentId"])
    .index("by_school_code", ["schoolCode"]),
  attendanceChallenges: defineTable({
    scope: v.string(),
    emailDigest: v.string(),
    verifier: v.string(),
    createdAt: v.number(),
    attempts: v.number(),
    used: v.boolean(),
  })
    .index("by_recipient", ["emailDigest", "createdAt"])
    .index("by_sent", ["createdAt"]),
  pendingAttendance: defineTable({
    sessionId: v.id("infoSessions"),
    programId: v.id("programs"),
    email: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    phone: v.string(),
    confirmation: v.string(),
    attendedOn: v.string(),
    checkedInAt: v.number(),
    sessionMode: v.union(v.literal("In person"), v.literal("Online")),
  })
    .index("by_pending_email", ["email", "sessionId"])
    .index("by_pending_session", ["sessionId"])
    .index("by_confirmation", ["confirmation"]),
  infoSessions: defineTable({
    openedAt: v.optional(v.number()),
    pathwayIds: v.optional(v.array(v.id("programs"))),
    testCohortId: v.optional(v.id("programCohorts")),
    programId: v.id("programs"),
    details,
    startsAt: v.number(),
    endsAt: v.number(),
    revision: v.number(),
    token: v.optional(v.string()),
    closed: v.boolean(),
  })
    .index("by_program_time", ["programId", "startsAt"])
    .index("by_session_token", ["token"]),
  // Older program check-ins predate session receipts. A draft cannot create either kind.
  programAttendance: defineTable({
    manual: v.optional(v.boolean()),
    // Capture the actual submission. Do not rewrite attendance on a later profile edit.
    submittedDetails: v.optional(
      v.object({
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        phone: v.string(),
        pathway: v.string(),
        cohort: v.optional(v.string()),
      }),
    ),
    sessionStartedAt: v.optional(v.number()),
    studentId: v.id("students"),
    programId: v.id("programs"),
    attendedOn: v.string(),
    sessionId: v.optional(v.id("infoSessions")),
    checkedInAt: v.optional(v.number()),
    confirmation: v.optional(v.string()),
    interestProgramId: v.optional(v.id("programs")),
    interestCohortId: v.optional(v.id("programCohorts")),
    sessionMode: v.optional(
      v.union(v.literal("In person"), v.literal("Online")),
    ),
  })
    .index("by_attendance", ["studentId", "programId", "attendedOn"])
    .index("by_session_student", ["sessionId", "studentId"])
    .index("by_confirmation", ["confirmation"])
    .index("by_session_code", ["sessionId", "confirmation"]),
  applicationProgress: defineTable({
    studentId: v.id("students"),
    programId: v.id("programs"),
    cohort: v.string(),
    step: v.number(),
    status: applicationStatus,
    form: v.optional(applicationForm),
    request: v.optional(v.string()),
    offeredAt: v.optional(v.number()),
    enrolledAt: v.optional(v.number()),
    enrollmentBy: v.optional(v.id("programMemberships")),
    enrollmentUpdatedAt: v.optional(v.number()),
    submittedAt: v.optional(v.number()),
    revision: v.number(),
  })
    .index("by_application", ["studentId", "programId", "cohort"])
    .index("by_student_status", ["studentId", "status"]),
  applicationPackets: defineTable({
    progressId: v.id("applicationProgress"),
    studentId: v.id("students"),
    programId: v.id("programs"),
    cohortId: v.id("programCohorts"),
    packet,
    signedAt: v.number(),
    signature: v.string(),
    attestation: v.string(),
    version: v.string(),
  })
    .index("by_progress", ["progressId"])
    .index("by_student", ["studentId"]),
  applicationFiles: defineTable({
    progressId: v.id("applicationProgress"),
    key: v.string(),
    file: documentFile,
    storageId: v.id("_storage"),
    hash: v.string(),
  })
    .index("by_storage", ["storageId"])
    .index("by_file", ["file.storageId"])
    .index("by_progress_key", ["progressId", "key"]),
  programCohorts: defineTable({
    programId: v.id("programs"),
    termKey: v.string(),
    settings,
    revision: v.number(),
    ruleRevision: v.number(),
    snapshot: v.string(),
    held: v.number(),
    editor,
    updatedAt: v.number(),
  }).index("by_program_term", ["programId", "termKey"]),
  programRuleVersions: defineTable({
    programId: v.id("programs"),
    revision: v.number(),
    rules: v.string(),
    reference: v.optional(v.object(guideFields)),
    actor: editor,
    at: v.number(),
  }).index("by_program_revision", ["programId", "revision"]),
  rubricDrafts: defineTable({
    programId: v.id("programs"),
    revision: v.number(),
    criteria: v.array(criterion),
    gradeScale: v.optional(gradeScale),
    requirements: v.optional(v.array(requirement)),
    library: v.optional(v.array(criterion)),
    updatedAt: v.number(),
    editor,
  }).index("by_program", ["programId"]),
  staffEvents: defineTable({
    programId: v.id("programs"),
    actor: v.optional(editor),
    member: v.optional(v.id("programMemberships")),
    action: v.string(),
    at: v.number(),
  }).index("by_program", ["programId"]),
  programChecks: defineTable({
    programId: v.id("programs"),
    item: v.string(),
    state: v.union(
      v.literal("open"),
      v.literal("blocked"),
      v.literal("prepared"),
      v.literal("reviewed"),
    ),
    reference: v.string(),
    owner: editor,
    revision: v.number(),
    updatedAt: v.number(),
  })
    .index("by_program_item", ["programId", "item"])
    .index("by_owner", ["owner"]),
  studentEmails: defineTable({
    studentId: v.id("students"),
    kind: v.union(
      v.literal("welcome"),
      v.literal("checklist"),
      v.literal("reminder"),
    ),
    channel: v.union(v.literal("preview"), v.literal("live")),
    status: v.union(
      v.literal("pending"),
      v.literal("previewed"),
      v.literal("accepted"),
      v.literal("skipped"),
      v.literal("failed"),
    ),
    dueAt: v.number(),
    attempts: v.number(),
    step: v.optional(step),
  }).index("by_student_kind", ["studentId", "kind"]),
  users: defineTable(userFields)
    .index("by_token", ["tokenIdentifier"])
    .index("by_tester_token", ["tester", "tokenIdentifier"])
    .index("by_clerk", ["clerkUserId"])
    .index("by_email", ["email"]),
  institutions: defineTable({
    name: v.string(),
    code: v.string(),
    active: v.boolean(),
  }).index("by_code", ["code"]),
  programs: defineTable({
    department: v.optional(v.string()),
    activeRules: v.optional(v.string()),
    activeRevision: v.optional(v.number()),
    institutionId: v.id("institutions"),
    name: v.string(),
    code: v.string(),
    active: v.boolean(),
  }).index("by_institution_code", ["institutionId", "code"]),
  staffInvitations: defineTable({
    pathwayIds: v.optional(v.array(v.id("programs"))),
    institutionId: v.optional(v.id("institutions")),
    department: v.optional(v.string()),
    programId: v.id("programs"),
    email: v.string(),
    firstName: v.string(),
    lastName: v.string(),
    role: staffRole,
    state: v.union(
      v.literal("creating"),
      v.literal("pending"),
      v.literal("revoked"),
      v.literal("accepted"),
      v.literal("failed"),
    ),
    providerId: v.optional(v.string()),
    revocationPending: v.optional(v.boolean()),
    member: v.optional(v.id("programMemberships")),
    createdAt: v.number(),
    updatedAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_invitee", ["email"])
    .index("by_member", ["member"]),
  programMemberships: defineTable({
    groupProgramId: v.optional(v.id("programs")),
    userId: v.union(v.id("users"), v.null()),
    retiredAt: v.optional(v.number()),
    programId: v.id("programs"),
    role: staffRole,
    displayName: v.optional(v.string()),
    paused: v.optional(v.boolean()),
    revision: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_program_user", ["programId", "userId"])
    .index("by_user", ["userId"]),
  students: defineTable(studentFields).index("by_user", ["userId"]),
  transcripts: defineTable({
    fileKey: v.optional(v.string()),
    studentId: v.id("students"),
    school: v.string(),
    collegeId: v.optional(v.string()),
    awardExpected: v.optional(v.boolean()),
    file: v.optional(documentFile),
  })
    .index("by_student_school", ["studentId", "school"])
    .index("by_file", ["file.storageId"]),
  teasTranscripts: defineTable({
    fileKey: v.optional(v.string()),
    studentId: v.id("students"),
    file: documentFile,
  })
    .index("by_student", ["studentId"])
    .index("by_file", ["file.storageId"]),
  supplementalDocuments: defineTable({
    fileKey: v.optional(v.string()),
    studentId: v.id("students"),
    label: v.string(),
    requirement: v.optional(requirementLink),
    file: documentFile,
  })
    .index("by_student_label", ["studentId", "label"])
    .index("by_file", ["file.storageId"]),
});
