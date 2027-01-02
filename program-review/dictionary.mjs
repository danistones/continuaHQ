// Descriptions are editorial. Columns, optionality, IDs, choices and indexes come
// from the actual validators. Fail the build on unexplained fields.
import schema, { catalogTables } from "./tables.ts";
const address = {
  street: "Street address or PO Box and number.",
  boxName:
    "PO Box recipient selected from the student's names. Defaults to the current legal name.",
  boxStreet:
    "Post office street address when the student uses street addressing.",
  unit: "Apartment, suite or unit when provided.",
  city: "City used for the address.",
  state: "Two-letter US state or territory code.",
  zip: "US ZIP or ZIP+4.",
};
const file = {
  checkedKind:
    "Document category checked on the server before storing the original PDF.",
  "reading.regions":
    "Optional bounded source locations from the document reader.",
  "reading.regions[].term": "Search term from an existing structured fact.",
  "reading.regions[].page": "Source page starting at one.",
  "reading.regions[].top": "Top offset as a fraction of page height.",
  "reading.regions[].left": "Left offset as a fraction of page width.",
  "reading.regions[].width": "Source width as a fraction of page width.",
  "reading.regions[].height": "Source height as a fraction of page height.",
  "reading.holder": "Name printed on the document, when labeled.",
  "reading.alternateName":
    "Student acknowledged a different name for this version.",
  "reading.history":
    "Declared academic programs, independent of posted awards.",
  "reading.history[].title": "Program or concentration as printed.",
  "reading.history[].date": "Effective date printed in program history.",
  "reading.history[].page": "Source page for the declaration.",
  "reading.completion": "Possible external course completion for review.",
  "reading.completion.title":
    "Course title explicitly labeled on the certificate.",
  "reading.completion.page": "Page with the certificate.",
  "reading.completion.provider": "Provider as identified on the certificate.",
  "reading.certificates":
    "Possible course certificates. External training needs program review.",
  "reading.certificates[].course": "Subject named by a completion certificate.",
  "reading.certificates[].page": "Certificate page in the uploaded PDF.",
  confirmedAt:
    "Legacy acknowledgment time. Current uploads are checked automatically.",
  reading:
    "Current PDF observations for evidence checks and provisional estimates.",
  "reading.issuer":
    "Issuing institution verified against the PDF, separate from the selected college.",
  "reading.consent": "Approval to process this file version with Reducto.",
  "reading.consent.version": "Consent disclosure version.",
  "reading.consent.at": "Server time of the permission grant in milliseconds.",
  "reading.method":
    "Reducto for new uploads. Older files retain their original reader.",
  "reading.pages": "Number of PDF pages processed. Zero if reading failed.",
  "reading.clues": "Document hints for review without storing raw text.",
  "reading.clues[].kind":
    "Type of possible supporting evidence. Does not determine eligibility.",
  "reading.clues[].page": "First matching page in the file, starting at one.",
  "reading.clues[].hours":
    "Hours stated in a volunteer letter, subject to verification.",
  "reading.record": "Recognized academic record for this version of the file.",
  ...Object.fromEntries(
    Object.entries({
      kind: "Detected transcript layout, schedule or TEAS report.",
      courses: "Detected course attempts, including unfinished work.",
      "courses[].campus": "Campus where the course was taken.",
      "courses[].code": "Subject and catalog number as printed.",
      "courses[].title": "Course title to check against the worksheet.",
      "courses[].term": "Term and year of attendance.",
      "courses[].units": "Credit units as printed.",
      "courses[].inProgress":
        "Explicit IP designation, separate from a final grade.",
      "courses[].grade": "Posted letter grade, absent for unfinished work.",
      "courses[].page": "Source page for the attempt.",
      campuses: "Campus codes covered by this record.",
      total: "Reconciled cumulative GPA inputs.",
      "total.points": "Total grade points in the original unit system.",
      "total.units": "GPA units used by the issuing college.",
      "total.page": "Source page for the totals.",
      unitSystem: "Semester or quarter system for weighting.",
      transfers: "Transfer origins for missing transcript checks.",
      "transfers[].campus": "Origin of transferred work.",
      "transfers[].page": "Page of the transfer listing.",
      repeatPage: "Page indicating a repeat exclusion.",
      noAwardPage: "Page explicitly showing no degree conferred.",
      checkAwardPage: "Page with an ambiguous credential.",
      awards: "Posted credentials only.",
      "awards[].level": "Credential level used by the rubric.",
      "awards[].field": "Healthcare, other or unknown discipline.",
      "awards[].title": "Award name on the transcript.",
      "awards[].date": "Posted award date.",
      "awards[].page": "Source page for the award.",
      exams: "Dated TEAS attempts, excluding practice.",
      "exams[].date": "Test date.",
      "exams[].score": "Reported TEAS percentage.",
      "exams[].page": "Source page for the test.",
    }).map(([k, v]) => ["reading.record." + k, v]),
  ),

  corrections:
    "Student changes for the current upload only. The source reading remains unchanged.",
  "corrections[].key": "Stable item key within this file version.",
  "corrections[].values": "Changed fields and their student-reported values.",
  "corrections[].note": "Optional explanation for staff and the student.",
  "corrections[].at": "Last edit time used to reject stale saves.",
  storageId:
    "Private file reference in Convex storage. The file bytes live separately.",
  name: "Server-assigned filename using last name, first initial and document type. Older files retain their original name.",
  size: "File size in bytes for validation and display.",
  uploadedAt: "Upload time in milliseconds since the Unix epoch.",
};
const evidence = {
  evidence: "One or more citations for this record.",
  "evidence[].versionId": "Exact captured version supporting this claim.",
  "evidence[].locator":
    "Section, table row or PDF page where a reviewer can verify it.",
};
const owner = "Profile that owns this private record.";
const catalog = {
  collegeDirectory: [
    "College directory",
    "IPEDS institutions for transcript selection, independent of application interests.",
    {
      unit: "NCES UnitID. The stable reference used for transcript selection.",
      name: "Institution name with campus information where needed.",
      campusName:
        "Unique campus name without a verified university system prefix for transcript checks.",
      search: "Indexed by by_text for name, alias, city and state searches.",
    },
  ],
  guideCatalogs: [
    "Course catalog",
    "One college per version of the imported C-ID catalog, shared across guides.",
    {
      version: "Content hash of the imported catalog.",
      college: "College that offers the courses.",
      subjects: "C-ID groups for this college.",
      "subjects[].descriptor": "Shared subject and number.",
      "subjects[].approvals": "Alternative single courses or sequences.",
      "subjects[].approvals[].codes":
        "Required members of this approval, in order.",
      "subjects[].approvals[].titles":
        "Catalog title corresponding to each code at the same position.",
      "subjects[].approvals[].term": "Course outline term.",
      "subjects[].approvals[].date": "Approval date.",
      "subjects[].approvals[].sequence": "Whether all members are required.",
      "subjects[].approvals[].hold": "Whether catalog details need review.",
    },
  ],
  programGuides: [
    "Student program guides",
    "One public planning guide per route. Replaced atomically after checking the source references and catalog.",
    {
      slug: "College and pathway route.",
      catalogVersion: "Pins the matching shared catalog.",
      publishedAt: "Publication time in milliseconds.",
      school: "College name.",
      schoolCode: "Institution code.",
      program: "Program name.",
      programCode: "Program code.",
      location: "City and state.",
      pathway: "Current pathway revision.",
      "pathway.code": "Pathway code.",
      "pathway.name": "Pathway name.",
      "pathway.credential": "Degree awarded.",
      "pathway.zone": "Time zone for deadlines.",
      "pathway.cohort": "Entry term.",
      "pathway.digest": "Reviewed revision fingerprint.",
      "pathway.gaps": "Blocking missing facts, empty on publication.",
      "pathway.entries": "Ordered public facts.",
      "pathway.entries[].key": "Reference within this version.",
      "pathway.entries[].title": "Student-facing heading.",
      "pathway.entries[].issue": "Open question for the college.",
      "pathway.entries[].value":
        "Typed fact using the same variants as programEntries.",
      "pathway.entries[].evidence": "Supporting source references.",
      "pathway.entries[].evidence[].source": "Key in this release.",
      "pathway.entries[].evidence[].locator": "Page or section.",
      sources: "Public source register.",
      "sources[].key": "Source identifier.",
      "sources[].title": "Resource label.",
      "sources[].kind": "Page or PDF.",
      "sources[].state": "Only captured documents can support published facts.",
      "sources[].url": "Official link.",
      "sources[].capturedAt": "Capture time.",
      guidance: "Program-specific advising rules.",
      "guidance.calculation":
        "Published mappings for answers, evidence and awards.",
      "guidance.calculation.awards": "Accepted award levels for the pathway.",
      "guidance.calculation.awards[].level":
        "Structured award level on a transcript.",
      "guidance.calculation.awards[].band": "Credited band for a posted award.",
      "guidance.calculation.groups": "Groups of intake questions.",
      "guidance.calculation.groups[].title": "Question shown to the student.",
      "guidance.calculation.groups[].note": "Guidance for answering.",
      "guidance.calculation.groups[].options":
        "Choices supported by this release.",
      "guidance.calculation.groups[].options[].id": "Stable saved choice key.",
      "guidance.calculation.groups[].options[].label": "Student-facing answer.",
      "guidance.calculation.groups[].options[].proof":
        "Document requested for a choice.",
      "guidance.calculation.groups[].options[].factor":
        "Matching rubric criterion.",
      "guidance.calculation.groups[].options[].band": "Scoring band label.",
      "guidance.calculation.groups[].options[].clue":
        "Structured observation required in the source file.",
      "guidance.calculation.groups[].options[].credit":
        "How an observation supports documented credit or requires review.",
      "guidance.calculation.groups[].options[].projection":
        "How a selection contributes to planning points.",
      "guidance.scoring": "Versioned estimation rules for this pathway.",
      "guidance.scoring.revision": "Rule release identifier.",
      "guidance.scoring.scienceKeys": "Required course keys for science GPA.",
      "guidance.scoring.quarterRatio":
        "Quarter to semester unit conversion multiplier.",
      "guidance.scoring.gradeScale": "Posted grade weights.",
      "guidance.scoring.gradeScale[].grade": "Transcript grade.",
      "guidance.scoring.gradeScale[].points": "Grade points per unit.",
      "guidance.scoring.partialScience":
        "Allow provisional incomplete science GPA.",
      "guidance.scoring.teasMonths": "Exam lookback in calendar months.",
      "guidance.scoring.teasAttempt": "Attempt selection rule.",
      "guidance.scoring.remediationReview":
        "Require review of retakes after a failure.",
      "guidance.scoring.volunteerAggregate": "Multiple letter policy.",
      "guidance.shortName": "College abbreviation.",
      "guidance.defaultSender": "Initial sending college.",
      "guidance.numberingUrl": "Official course numbering reference.",
      "guidance.subjects[].listings":
        "Catalog examples that do not establish a C-ID equivalence.",
      "guidance.subjects[].listings[].campus": "College offering the course.",
      "guidance.subjects[].listings[].code":
        "Course identifier at that college.",
      "guidance.subjects[].listings[].title": "Catalog title.",
      "guidance.courseMappings":
        "Review candidates and historical identifiers for this pathway.",
      "guidance.courseMappings[].requirement": "Course or factor key.",
      "guidance.courseMappings[].code": "Original transcript identifier.",
      "guidance.courseMappings[].estimateCampus":
        "Only this campus may support a planning estimate.",
      "guidance.courseMappings[].renamed":
        "Current home-college course number.",
      "guidance.courseMappings[].supplement":
        "Worksheet band associated with this course.",
      "guidance.subjects[].supplemental":
        "Show the subject as an extra points option.",
      "guidance.subjects": "Articulation rows.",
      "guidance.subjects[].title": "Subject heading.",
      "guidance.subjects[].descriptor": "C-ID code, blank for a local match.",
      "guidance.subjects[].note": "What to check.",
      "guidance.subjects[].description": "Course explanation.",
      "guidance.subjects[].requirement": "Matching rule key.",
      "guidance.subjects[].excludes":
        "Requirements this sequence cannot satisfy.",
      "guidance.notes": "Program notes.",
      "guidance.notes[].category": "Group in Notes.",
      "guidance.notes[].title": "Short label.",
      "guidance.notes[].text": "Advising guidance.",
      "guidance.notes[].status": "College confirmation state.",
      "guidance.notes[].completion":
        "Structured certificate rule for this program.",
      "guidance.notes[].completion.provider":
        "Expected issuer as printed on the certificate.",
      "guidance.notes[].completion.course": "Supplemental rubric course title.",
      "guidance.notes[].completion.aliases":
        "Approved alternative titles for this provider and course.",
      "guidance.notes[].match": "Optional direct match.",
      "guidance.notes[].match.campus": "Sending college.",
      "guidance.notes[].match.code": "Sending course.",
      "guidance.notes[].match.title": "Sending course name.",
      "guidance.notes[].match.target": "Receiving course.",
      "guidance.notes[].match.requirement": "Linked program requirement.",
      "guidance.ranking": "Selection GPA scope.",
      "guidance.ranking.basis": "Course set used for the estimate.",
      "guidance.ranking.exclude": "Excluded course categories.",
    },
  ],
  institutions: [
    "College",
    "One institution per stable directory code. Interest selections can resolve to this record without creating an application.",
    {
      name: "Official display name on program pages.",
      code: "Stable school slug shared with the school picker.",
      active:
        "Whether the institution is active. Local imports start inactive.",
    },
  ],
  programs: [
    "Program",
    "A department or training program at one institution. Several entry pathways can share a program.",
    {
      department: "Staff program shared by pathways within one college.",
      activeRules:
        "Current published configuration for students and new cohorts.",
      activeRevision: "Revision of the active program configuration.",
      institutionId: "College responsible for the program.",
      name: "Program title, such as Registered Nursing.",
      code: "Short identifier unique within this college by convention.",
      active: "Whether this program is enabled. Draft imports start inactive.",
    },
  ],
  programPathways: [
    "Entry pathway",
    "A specific route to a credential, such as Generic ADN.",
    {
      programId: "Parent program.",
      code: "Stable route code under the program, such as adn.",
      name: "Pathway label shown to applicants.",
      credential: "Award that completing this route leads to.",
    },
  ],
  admissionCycles: [
    "Entry cohort",
    "One intake for one pathway. The dates used to apply are kept in versioned window entries.",
    {
      pathwayId: "Pathway receiving this cohort.",
      cohort: "Term of entry, such as Fall 2027.",
      timeZone:
        "IANA zone used to interpret local deadlines and session times.",
    },
  ],
  programSources: [
    "Source register",
    "One canonical source for a program. The contents can change while its URL stays the same.",
    {
      programId: "Program that uses this source.",
      url: "Canonical location of the source.",
      title: "Short label used in resource lists and review.",
      kind: "Web, PDF or future staff-provided evidence.",
      use: "Candidate evidence, context only or archived. Only candidate material supports current entries.",
    },
  ],
  sourceVersions: [
    "Evidence capture",
    "An immutable capture of one source. Repeated captures with identical bytes reuse the existing row in the local importer.",
    {
      sourceId: "Source that was read.",
      capturedAt: "Time this copy was retrieved in epoch milliseconds.",
      rawHash:
        "SHA-256 digest of the retrieved bytes for identity and deduplication.",
      textHash:
        "SHA-256 digest of normalized text, used to flag content changes.",
      artifact:
        "Optional stored original. This pilot keeps raw captures on disk.",
    },
  ],
  programRevisions: [
    "Program draft",
    "Pins a pathway, optional intake and its full set of program entries to a content version.",
    {
      pathwayId: "Pathway described by this draft.",
      cycleId: "Target intake, omitted when no confirmed cohort is available.",
      digest:
        "Fingerprint of program identity, scoped content and source text. Review packets must match it.",
      capturedAt:
        "Time the importer created this revision, separate from source retrieval.",
      previousId:
        "Earlier revision within the same pathway and cycle, if one exists.",
      gaps: "Missing or unverified sections blocking a complete review.",
    },
  ],
  programEntries: [
    "Program content",
    "One reviewable fact under a revision. Each row uses exactly one of nine typed value formats.",
    {
      revisionId: "Draft that owns the entry.",
      key: "Stable topic within that revision, for example math.",
      title: "Human-readable label used in the program page or review queue.",
      value:
        "Typed requirement, rule, event, outcome or other detail. Expand its formats below.",
      issue:
        "A specific unresolved question. A disputed entry cannot be confirmed.",
      ...evidence,
    },
  ],
  courseArticulations: [
    "Transfer equivalencies",
    "A general decision for courses at a sending college. An individual student's exception must stay private.",
    {
      entryId:
        "Version-specific requirement this mapping satisfies or addresses.",
      fromInstitutionId: "College where the outside courses were taken.",
      fromCodes:
        "Sending course codes covered by the decision, including combinations.",
      catalogYear: "Catalog version to which the decision applies.",
      validThrough: "Optional end date for relying on the mapping.",
      decision:
        "Whether the combination counts, does not count or needs review.",
      ...evidence,
    },
  ],
  entryReviews: [
    "Review history",
    "One reviewer action against one precise entry. The preview exports local history for test replay. School decisions are reserved for later.",
    {
      entryId: "Entry under review.",
      reviewerId:
        "Identity responsible for the decision. Local replay uses a synthetic operator.",
      stage: "Founder or school review. This field alone grants no privileges.",
      decision: "Confirm the item, request correction or place it on hold.",
      note: "Reviewer explanation, required by the preview for a correction.",
      reviewedAt: "Timestamp of this individual decision.",
    },
  ],
  programReleases: [
    "Publication history",
    "Reserved for a future approved release. No catalog publication is enabled in this build.",
    {
      revisionId: "Exact immutable version to publish.",
      cycleId: "Intake this publication governs. Must match the revision.",
      reviewIds:
        "List of supporting approval decisions, to be checked by the future release service.",
      publishedBy: "Authorized user responsible for publication.",
      publishedAt: "Publication timestamp.",
      supersedes:
        "Prior release replaced by this version. Preserve it for historical evaluations.",
    },
  ],
  deletionRequests: [
    "Account closure",
    "One request per deployment and verified identity. A closed request may still have provider tasks.",
    {
      key: "Digest of the deployment and issuer-qualified identity for replay protection.",
      deployment: "Convex deployment that accepted the request.",
      userId: "Account being closed. Removed after the local cleanup completes.",
      state: "Current local cleanup state.",
      legacyReader: "Past reads lack a complete provider deletion history.",
      deliveredMail: "A live delivery attempt may have reached the mail service.",
      clerkGone: "Whether Clerk confirmed identity removal.",
      retained: "Whether a college record or historical actor remains.",
      attempts: "Consecutive attempts since the last completed batch.",
      generation: "Lease version that rejects stale results.",
      due: "Next worker attempt or replay guard expiry in milliseconds.",
      issue: "Reason an operator needs to intervene.",
    },
  ],
  deletionTasks: [
    "Document provider cleanup",
    "One tracked obligation per upload or processing attempt.",
    {
      issue: "Last cleanup failure category, when recorded. Excludes provider messages and IDs.",
      owner: "Opaque student digest, replaced with the closure key during removal.",
      deployment: "Environment that created the provider reference.",
      kind: "Provider resource to remove.",
      handle: "Encrypted provider reference for a retry, when available.",
      state: "Pending work or a request for manual review.",
      checking: "Poll for a completed deletion on the next attempt.",
      attempts: "Number of retries made.",
      generation: "Lease version for the current provider attempt.",
      due: "Next retry time or current lease expiry in milliseconds.",
    },
  ],
  revokedGrants: [
    "Former record grants",
    "Keeps historical reviews traceable to a student without granting file access.",
    {
      shareId: "Former grant identifier used by a review or download.",
      studentId: "Student whose record was shared.",
    },
  ],
  users: [
    "Account identity",
    "One identity per person. Sign-in comes from Clerk. Public registration creates a student account.",
    {
      tokenIdentifier:
        "Issuer-qualified authentication identity used to locate this account.",
      clerkUserId: "Clerk subject used for account synchronization.",
      email: "Verified email supplied by Clerk. A legacy record may have none.",
      role: "Selects the student or staff experience. Detailed staff permissions come from memberships.",
      deletionHold: "Pauses destructive work for a documented preservation request.",
      tester: "Admin-assigned testing designation, separate from the login role.",
      testerVersion: "Incremented for each permission change and reset to reject stale requests.",
      status: "Account access state, independent of school admissions.",
      createdAt: "Recorded account creation time.",
      updatedAt: "Last local change to the account record.",
      lastSignInAt: "Most recent known sign-in time from Clerk.",
      clerkUpdatedAt:
        "Latest source update seen from Clerk, used to prevent stale updates.",
    },
  ],
  testerEvents: [
    "Tester change history",
    "Admin actions on test accounts, without email addresses or student details.",
    {
      account: "Deployment-specific digest of the account identity.",
      actor: "Admin dashboard authority.",
      action: "Grant, removal or private profile reset.",
      version: "New account testing revision.",
    },
  ],
  readerImport: [
    "Historical read import",
    "Progress through retained uploads when reader metrics start.",
    {
      before: "Only recover uploads before live metering started.",
      source: "Current document collection number, or four when complete.",
      cursor: "Resume point for the next page of metadata.",
    },
  ],
  readerPricing: [
    "Reader pricing",
    "Admin-entered pricing for estimating Reducto usage in any period.",
    {
      unit: "Billable page or provider credit.",
      usd: "Current estimated USD cost per reported unit.",
    },
  ],
  readerUsage: [
    "Document reader usage",
    "One provider attempt, separate from the private document and its contents.",
    {
      at: "Time of the attempt, or original upload time for a recovered read.",
      tracked: "Whether the reader started durable cleanup tracking.",
      tester: "The account was designated for testing when the usage was recorded.",
      historical: "Recovered from a retained upload without performance data.",
      student: "Pseudonym for grouping reads. Empty after account closure.",
      process: "Transcript, TEAS, supporting document or syllabus.",
      pages: "Pages reported by Reducto when available.",
      credits: "Credits reported by Reducto when available.",
      failed: "The reader did not return usable pages.",
      duration: "Elapsed provider time in milliseconds, including cleanup.",
      cleanupFailed: "Deletion of the upload was not confirmed by the provider.",
    },
  ],
  pdfUploadStatus: [
    "PDF upload health",
    "One synthetic validation result per environment with the latest incident. No student or file references.",
    {
      startedAt: "Probe start time used to discard older results.",
      checkedAt: "Time when the latest result was recorded.",
      lastPassedAt: "Time when all checks most recently passed.",
      incident: "Current or most recently resolved incident.",
      "incident.since": "Time of the first failed check in this incident.",
      "incident.lastFailedAt": "Time of the most recent failed check.",
      "incident.count": "Number of consecutive failed checks.",
      "incident.failed": "Checks that failed on the most recent unsuccessful run.",
      "incident.recoveredAt": "First passing check after the failure.",
    },
  ],
  ownerAccess: [
    "Admin access",
    "One time-limited dashboard session and its verification attempt history.",
    {
      hardStop: "End of the eight-hour admin session, regardless of activity.",
      sessionHash:
        "Digest of the active session bound to the current code verifier.",
      expiresAt: "Time when the dashboard locks, in milliseconds.",
      failures: "Recent failed attempts within the ten-minute window.",
    },
  ],
  staffInvitations: [
    "Staff invitations",
    "Admin-only invitation and provider delivery state. No sign-in ticket is retained.",
    {
      pathwayIds: "Exact pathways authorized when the invitation was issued.",
      institutionId: "College selected at review.",
      department: "Program selected at review.",
      programId: "Authorized program.",
      email: "Expected verified primary address.",
      firstName: "Recipient given name.",
      lastName: "Recipient family name.",
      role: "Role to apply after verification.",
      state: "One-time invitation lifecycle.",
      providerId: "Clerk invitation identifier.",
      revocationPending: "Clerk cancellation awaits confirmation.",
      member: "Assignment created at acceptance.",
      createdAt: "Creation time.",
      updatedAt: "Latest change.",
      expiresAt: "Last valid instant, exclusive.",
    },
  ],
  programMemberships: [
    "Program staff",
    "Links a staff user to a program with a scoped role. No program access follows from a student saving the school.",
    {
      groupProgramId:
        "First pathway of a shared program grant for this staff member.",
      userId: "Staff account, or null for a former actor without sign-in access.",
      retiredAt: "Time the former assignment became a historical reference.",
      programId: "Program governed by the assignment.",
      role: "Program-specific responsibility used for role checks.",
      displayName: "Operator-provided name for program staff.",
      paused:
        "Disables this program membership without affecting sibling programs.",
      revision: "Version checked before editing access.",
      updatedAt: "Last time the assignment was written.",
    },
  ],
  students: [
    "Student profile",
    "One profile per student account. Supports partial autosaves while onboarding is in progress.",
    {
      userId: "Linked account, or null on a retained application reference.",
      retiredAt: "Time when private fields were removed from this application reference.",
      schemaVersion: "Profile format version. Current format is 3.",
      revision: "Edit counter for detecting conflicting saves.",
      documentRequests:
        "Documents requested through the trusted operator tool.",
      "documentRequests[].program": "Selected college and pathway ID.",
      "documentRequests[].label":
        "Requested document title matched to the private file.",
      documentsDeferred: "Legacy deferral flag. Cleared on the next save.",
      sciencePicks:"Student-selected science attempts for a published program.",
      "sciencePicks[].program":"College and pathway identifier.",
      "sciencePicks[].release":"Cohort, revision and digest of published rules.",
      "sciencePicks[].key":"Key of the science requirement.",
      "sciencePicks[].source":"Exact uploaded attempt. Absent for an explicit skip.",
      "sciencePicks[].source.collegeId":"Originating college identifier.",
      "sciencePicks[].source.fileKey":"Transcript identifier within the college.",
      "sciencePicks[].source.uploadedAt":"Timestamp of this transcript version.",
      "sciencePicks[].source.index":"Zero-based transcript course position.",
      responses: "Student questionnaire responses by selected pathway.",
      "responses[].program":
        "College and pathway associated with these answers.",
      "responses[].sources":
        "Where to look for each selected supplemental course.",
      "responses[].sources[].choice": "One selected course ID.",
      "responses[].sources[].via":
        "College transcript or external certificate.",
      "responses[].sources[].collegeId":
        "IPEDS UnitID of the selected transcript.",
      "responses[].choices":
        "Selected evidence categories. Checked boxes alone never earn points.",
      currentStep: "Step to resume during onboarding.",
      onboardingStartedAt: "First successful student setup save. Excludes identity creation and session prefill.",
      completedAt: "When the student finished setup.",
      contactConsent: "Explicit permission to make contact by email or phone.",
      documentConsent:
        "Permission for storage and Reducto processing of new uploads.",
      documentConsentAt:
        "Server time when the current document permission began.",
      transcriptCoverage:
        "Student indicated all transcripts are present or identified missing colleges.",
      pendingName:
        "Temporary reading held for up to ten minutes during a name check.",
      "pendingName.key":
        "Binds confirmation to the PDF, student profile, destination and current version.",
      "pendingName.expires": "Time after which the name check is invalid.",
      ...Object.fromEntries(
        Object.entries(file)
          .filter(([k]) => k.startsWith("reading"))
          .map(([k, v]) => ["pendingName." + k, v]),
      ),
      contactConsentAt: "Time consent was recorded.",
      firstName: "Legal given name.",
      lastName: "Legal surname.",
      preferredFirstName:
        "Name to use when addressing the student. Also checked with their legal surname.",
      otherNames: "Additional full names used for document holder checks.",
      "otherNames[].firstName": "Given name as printed on a record.",
      "otherNames[].lastName": "Surname paired with this given name.",
      phone: "Contact phone number, normalized when complete.",
      dateOfBirth: "Birth date entered in personal information.",
      mailing: "Mail delivery address.",
      physical: "Home address. A null value means use the mailing address.",
      schools:
        "School interest codes. No application is created by selecting one.",
      cohorts:
        "The student's intended entry term for each selected pathway. Separate from submitted applications.",
      "cohorts[].program": "Directory college and pathway pair.",
      "cohorts[].name": "Published intake name within this program.",
      pathways:
        "College and pathway pairs. Older unqualified choices are mapped on resume.",
      ...Object.fromEntries(
        ["mailing", "physical"].flatMap((k) =>
          Object.entries(address).map(([a, b]) => [k + "." + a, b]),
        ),
      ),
    },
  ],
  transcripts: [
    "College records",
    "Transcript versions and additional files grouped by student and attended college.",
    {
      studentId: owner,
      fileKey:
        "Stable key within one upload group. Absent on the original file.",
      collegeId:
        "IPEDS UnitID. Older free-text rows require a directory match.",
      school:
        "Name of the institution attended, independent of saved interests.",
      awardExpected: "Student expects an award on this college transcript.",
      file: "Optional PDF metadata for the current transcript.",
    },
  ],
  teasTranscripts: [
    "Exam reports",
    "Stores the student's TEAS file independently of the attended school list.",
    {
      studentId: owner,
      fileKey:
        "Stable key within one upload group. Absent on the original file.",
      file: "Metadata for the current TEAS report. A verified numeric result needs a separate record.",
    },
  ],
  supplementalDocuments: [
    "Supporting files",
    "Student-owned evidence such as certificates and letters.",
    {
      studentId: owner,
      fileKey:
        "Stable key within one upload group. Absent on the original file.",
      label: "Title of the evidence slot or additional document.",
      requirement:
        "Optional link from an additional file to a program requirement.",
      "requirement.program": "Selected college and pathway ID.",
      "requirement.key":
        "Question, prerequisite, required document or counselor request.",
      file: "Metadata for this supporting document.",
    },
  ],
  recordCourses: [
    "Student coursework",
    "Courses added separately from the uploaded record.",
    {
      studentId: owner,
      course: "One student-reported attempt.",
      "course.collegeId": "IPEDS UnitID from the directory.",
      "course.term": "Season and year used to group attempts.",
      "course.code": "Course identifier for program matching.",
      "course.title": "Student-entered catalog title.",
      "course.units": "Credit value in the chosen unit system.",
      "course.unitSystem": "Semester or quarter units.",
      "course.lab": "Lab format when known.",
      "course.status": "Planned, in progress or completed.",
      "course.grade": "Self-reported grade, blank until completion.",
      school: "College name resolved by the server.",
      updatedAt: "Last save time in milliseconds for concurrent edit checks.",
    },
  ],
  courseSyllabi: [
    "Course syllabi",
    "Student-owned supporting PDFs attached to specific attempts.",
    {
      studentId: owner,
      anchor: "Stable manual course ID or transcript, upload time and row key.",
      code: "Course code when attached.",
      school: "Teaching college when attached.",
      term: "Term when attached.",
      uploadedAt: "Upload timestamp and replacement version.",
      storageId: "Private PDF in Convex Storage.",
      size: "File size in bytes.",
      consentAt: "Document processing permission used for this upload.",
    },
  ],
  recordHistory: [
    "Course history",
    "Append-only audit of edits to coursework and plans.",
    {
      studentId: owner,
      actorId: "User who made this change.",
      at: "Time the edit was saved in milliseconds.",
      source: "The specific manual attempt or document row changed.",
      "source.manualId": "ID of the manual attempt, retained after removal.",
      "source.documentId": "Source document row at the time of the change.",
      "source.uploadedAt": "Version of the extracted document.",
      "source.key": "Stable course index within that file.",
      action: "Type of change, including removal and restoration.",
      before: "Previous course fields including the prior note.",
      after: "Resulting fields including the correction note.",
    },
  ],
  collegeInterests: [
    "College interest",
    "A student-selected college, separate from permission to read a record.",
    {
      studentId: owner,
      schoolCode: "Canonical school directory key.",
      listed:
        "The student saw the school listing notice when selecting this college.",
    },
  ],
  attendanceChallenges: [
    "Student email checks",
    "Short-lived admin-initiated challenges. No raw email, student data or email code is stored here.",
    {
      scope:
        "Binds one admin session and the submitted form to this challenge.",
      emailDigest: "Address digest used for send limits.",
      verifier: "One-time email code verifier.",
      createdAt: "Start of the ten-minute verification window.",
      attempts: "Incorrect code attempts.",
      used: "Redeemed or superseded challenge.",
    },
  ],
  pendingAttendance: [
    "Unclaimed session attendance",
    "Admin-entered attendance pending a verified student sign-in. Moves to the linked student on verification.",
    {
      sessionId: "Activated session attended by the student.",
      programId: "Selected college pathway.",
      email: "Unverified email entered by an administrator.",
      firstName: "Legal first name.",
      lastName: "Legal last name.",
      phone: "Contact number with country code.",
      confirmation: "Private code retained after the student verifies their email.",
      attendedOn: "Original Pacific session date.",
      checkedInAt: "Time the admin recorded attendance.",
      sessionMode: "Format at the time of attendance.",
    },
  ],
  infoSessions: [
    "Information sessions",
    "Program events that accept student forms while active.",
    {
      openedAt: "Time the admin opened submissions early. Otherwise submissions start 90 minutes after the session begins.",
      pathwayIds: "Pathways offered by the same college and program when the form was activated.",
      testCohortId: "Cohort selected for a development phone test only.",
      programId: "Program hosting this information session.",
      details: "Schedule and meeting details managed by the admin.",
      "details.name": "Optional session title. A blank title uses the main program name.",
      "details.date": "Local session day in California.",
      "details.start": "Start time in 24-hour Pacific time.",
      "details.end": "End time on the same day in Pacific time.",
      "details.mode": "Online or in person.",
      "details.place": "Building and room or meeting platform.",
      "details.link": "HTTPS meeting link, empty for in-person sessions.",
      startsAt: "Scheduled start time in epoch milliseconds.",
      endsAt: "Scheduled end in epoch milliseconds. Forms close at the next Pacific midnight unless closed earlier.",
      revision: "Rejects changes to a stale schedule.",
      token: "Random QR link identifier issued on activation.",
      closed: "The admin closed the form early.",
    },
  ],
  collegeBrands: [
    "College brand kit",
    "Published artwork and presentation settings for all sessions at one college.",
    {
      institutionId: "College that controls this kit.",
      photo: "Public session background in file storage.",
      photos:
        "Saved photo choices for this college. Only the selected image appears in public sessions.",
      "photos[].file": "Background image in storage.",
      "photos[].name": "Admin label.",
      "photos[].focusX": "Saved horizontal crop percentage.",
      "photos[].focusY": "Saved vertical crop percentage.",
      "photos[].positions": "Independent flyer, QR page and student form crops.",
      "photos[].positions.flyer": "Flyer photo position and zoom.",
      "photos[].positions.flyer.x": "Horizontal position from 0 to 100%.",
      "photos[].positions.flyer.y": "Vertical position from 0 to 100%.",
      "photos[].positions.flyer.zoom": "Photo zoom from 100 to 200%.",
      "photos[].positions.qr": "QR page photo position and zoom.",
      "photos[].positions.qr.x": "Horizontal position from 0 to 100%.",
      "photos[].positions.qr.y": "Vertical position from 0 to 100%.",
      "photos[].positions.qr.zoom": "Photo zoom from 100 to 200%.",
      "photos[].positions.form": "Student form photo position and zoom.",
      "photos[].positions.form.x": "Horizontal position from 0 to 100%.",
      "photos[].positions.form.y": "Vertical position from 0 to 100%.",
      "photos[].positions.form.zoom": "Photo zoom from 100 to 200%.",
      logo: "Optional public college logo in file storage.",
      color: "College accent in hexadecimal format.",
      headline: "Optional message on the public page and flyer.",
      focusX: "Horizontal crop position as a percentage.",
      focusY: "Vertical crop position as a percentage.",
      revision: "Version checked before each change.",
      updatedAt: "Time of the last publication.",
    },
  ],
  sessionExports: [
    "Session roster exports",
    "A request for a session workbook and its browser download acknowledgement. No participant details.",
    {
      programId: "Host program at the time of export.",
      sessionId: "Session selected for download.",
      actor: "Authenticated staff membership or the shared admin access code role.",
      staffEmail: "Verified staff account at the time of the export. Absent for the shared admin role.",
      title: "Session name at export.",
      startsAt: "Session start time at export.",
      participants: "Number of authorized participants included in this workbook.",
      startedAt: "Server time when the browser reported starting the download. Blank for unconfirmed requests.",
    },
  ],
  programAttendance: [
    "Information session attendance",
    "Attendance recorded by the program for a student, separate from applicant answers.",
    {
      studentId: owner,
      manual: "True for attendance entered by an admin.",
      submittedDetails: "Contact details, pathway and optional cohort saved at attendance. Removed with the attendance record.",
      "submittedDetails.firstName": "Legal first name at attendance.",
      "submittedDetails.lastName": "Legal last name at attendance.",
      "submittedDetails.email": "Verified email at attendance.",
      "submittedDetails.phone": "Phone at attendance.",
      "submittedDetails.pathway": "Selected pathway at attendance.",
      "submittedDetails.cohort": "Cohort at attendance, if selected.",
      programId: "One pathway credited for this session submission.",
      attendedOn: "Local date of the information session.",
      sessionId: "Source event for a QR submission.",
      sessionStartedAt: "Original session start for manually recorded attendance.",
      checkedInAt: "Server timestamp when attendance was first recorded.",
      confirmation: "Unique private code saved for this student and session. Repeat submissions keep the same code.",
      interestProgramId: "Student’s program preference at the host college.",
      interestCohortId: "Selected intake when one is available.",
      sessionMode: "Meeting format evaluated against each cohort’s attendance rule.",
    },
  ],
  applicationProgress: [
    "Application progress",
    "Backend milestones per applicant, program and cohort.",
    {
      studentId: owner,
      programId: "Selected program.",
      cohort: "Application intake.",
      step: "Zero at start, then the last active application section.",
      form: "Student-only answers for an unsigned application.",
      "form.studentNumber": "Student ID at the receiving college.",
      "form.attendedOn":
        "Date the student reports attending an information session.",
      "form.extras":
        "Additional file versions selected by the student. A draft may also hold upload requests that must be resolved before review.",
      status: "Latest operational state.",
      request: "Outstanding evidence request.",
      offeredAt: "First recorded admission offer, retained after a decline.",
      enrolledAt: "Time program staff confirmed actual enrollment.",
      enrollmentBy: "Membership that last verified or corrected enrollment.",
      enrollmentUpdatedAt: "Time of the most recent enrollment verification or correction.",
      submittedAt: "First submission time in milliseconds.",
      revision: "Concurrent write protection.",
    },
  ],
  applicationPackets: [
    "Submitted applications",
    "One signed copy of the reviewed answers, evidence list and eligibility checks per submission.",
    {
      progressId: "Application with the current review status.",
      studentId: owner,
      programId: "Receiving program with admissions access.",
      cohortId: "Specific intake that received the submission.",
      signedAt: "Server time of submission in milliseconds.",
      signature: "Typed legal name confirmed by the applicant.",
      attestation: "Exact statement the applicant accepted.",
      version:
        "Digest of the reviewed form, rules, record and selected file versions.",
      packet: "Immutable application as reviewed at submission.",
      "packet.program": "Program label at submission.",
      "packet.college": "Receiving institution.",
      "packet.pathway": "College and program directory pair.",
      "packet.cohort": "Entry term.",
      "packet.opens": "First local application date.",
      "packet.closes": "Last local application date.",
      "packet.zone": "Time zone used to check the deadline.",
      "packet.ruleRevision":
        "Published program policy version assigned to this intake.",
      "packet.deadlineRevision":
        "Cohort settings version used to check submission dates.",
      "packet.guideDigest": "Scoring guide identifier when available.",
      "packet.instructionsUrl":
        "College instructions cited by the active guide.",
      "packet.applicant": "Contact details provided with the application.",
      "packet.applicant.name": "Legal name shown at signing.",
      "packet.applicant.email": "Verified student email.",
      "packet.applicant.phone": "Phone number on the signed application.",
      "packet.applicant.mailing": "Mailing address shown to the student.",
      "packet.sessionRecorded": "The attendance date came from program check-in.",
      "packet.form": "Answers included with the signed application.",
      "packet.questions": "Selected criterion labels from this program.",
      "packet.conditions":
        "Individual checks against the selected cohort requirements.",
      "packet.conditions[].course":
        "Transcript match, separate from final program eligibility.",
      "packet.conditions[].course.source":
        "Course, college, term and grade on the transcript.",
      "packet.conditions[].course.matched":
        "A single course matches the prerequisite for planning.",
      "packet.conditions[].course.rule":
        "Published course, grade, recency and lab requirements.",
      "packet.conditions[].course.note":
        "Reason for further verification or student action.",
      "packet.metrics": "Scored GPA and test criteria for this release.",
      "packet.metrics[].title": "Scoring criterion label.",
      "packet.metrics[].value": "GPA or percentage used by the scoring rule.",
      "packet.metrics[].points":
        "File-based estimate, null if not yet scorable.",
      "packet.metrics[].maximum": "Points available under this criterion.",
      "packet.metrics[].provisional":
        "Whether incomplete evidence can affect the estimate.",
      "packet.conditions[].title": "Requirement label.",
      "packet.conditions[].detail": "Evidence and policy behind the result.",
      "packet.conditions[].state": "Match, manual review or outstanding issue.",
      "packet.notices": "Additional instructions from the program.",
      "packet.files": "Manifest of included PDF versions.",
      "packet.files[].key": "Attachment key within this submission.",
      "packet.files[].name": "Display filename at signing.",
      "packet.files[].title": "Issuing college or evidence label.",
      "packet.files[].uploadedAt": "File version time in milliseconds.",
      "packet.score": "Provisional point estimate if a rubric is available.",
      "packet.score.documented": "Points supported by the included files.",
      "packet.score.projected": "Estimate including the selected claims.",
      "packet.score.maximum": "Maximum under this rubric.",
    },
  ],
  applicationFiles: [
    "Application attachments",
    "Copies of document metadata that retain the exact signed PDFs in private storage.",
    {
      progressId: "Application that authorized this file.",
      key: "Attachment key from the signed manifest.",
      file: "Original file metadata and reading at submission.",
      storageId: "Retained original PDF reference.",
      hash: "SHA-256 digest checked when reading the signed PDF.",
    },
  ],
  applicationAcademics: [
    "Submitted academic record",
    "Point explanations and transcript courses frozen when a student signs an application.",
    {
      progressId: "Application receiving this record.",
      snapshot: "Versioned academic evidence for the submitted files and cohort rules.",
    },
  ],
  courseEquivalencies: [
    "Program equivalencies","Versioned matches for exact course descriptions. Staff must apply a match to each applicant.",
    {programId:"Receiving program.",practice:"Separate practice records from live decisions.",release:"Cohort and published rule version.",identity:"Source college, campus, course, title, units and term system.",target:"Program course requirement.",active:"Whether to offer this match.",member:"Authorizing membership.",at:"Time recorded."}
  ],
  applicantReviews: [
    "Applicant GPA reviews",
    "Staff course selections and calculated averages for a particular record and cohort.",
    {
      determination:"Course equivalency decision tied to this academic version.",
      "determination.index":"Source course position.",
      "determination.target":"Program requirement key.",
      "determination.title":"Requirement title.",
      "determination.label":"Reviewed course, school and term.",
      "determination.action":"Decision or subsequent correction.",
      "determination.publish":"Whether to suggest this match in future.",
      "determination.reference":"Program equivalency event.",
      document:"Preliminary program review of one original upload.",
      "document.noteRevision":"Original private note for resolution or reopening.",
      "document.key":"Upload identifier bound to the sharing grant.",
      "document.action":"Staff note, pre-approval, pre-decline or reopening.",
      "document.message":"Private comment or student-visible decision feedback.",
      "document.area":"A rectangular highlight within a PDF page.",
      "document.area.page":"One-based PDF page number.",
      "document.area.left":"Horizontal inset as a fraction of the page.",
      "document.area.top":"Vertical inset as a fraction of the page.",
      "document.area.width":"Fraction of page width.",
      "document.area.height":"Fraction of page height.",
      share: "Signed receipt or record grant authorizing this review.",
      row: "Applicant pool entry.",
      cohort: "Application cycle or prospective term.",
      revision: "Sequential review number for conflict detection.",
      version: "File, course and program rule versions used to calculate the review.",
      member: "Reviewer's active program membership at save time.",
      science: "Science course positions in that version.",
      relevant: "Relevant coursework positions in that version.",
      included: "Course, college, term, grade and units for each saved selection.",
      reviewer: "Staff display name at the time of the review.",
      role: "Program role at the time of the review.",
      before: "Science and relevant averages immediately before the change.",
      added: "Course selections added to each GPA in this review.",
      removed: "Course selections removed from each GPA in this review.",
      values: "Science and relevant averages. Empty selections have no average.",
      reason: "Optional explanation retained from an earlier review.",
      at: "Review time in milliseconds.",
    },
  ],
  applicantDownloads: [
    "Applicant PDF access",
    "Program staff access to student-approved PDF versions.",
    {
      purpose: "Requested PDF format for record access. Preview, original, or annotated staff copy.",
      progressId: "Application authorizing this download.",
      member: "Staff membership that accessed the PDF.",
      shareId: "Live record grant authorizing a preview before submission.",
      programId: "Program that accessed the shared file.",
      key: "Exact attachment in the signed application or shared file version.",
      at: "Access time in milliseconds.",
    },
  ],
  programCohorts: [
    "Program cohorts",
    "Program intake windows, capacity and pinned rule snapshots.",
    {
      programId: "Owning program.",
      termKey: "Normalized cohort key.",
      revision: "Edit version.",
      ruleRevision: "Program revision at creation.",
      snapshot: "Immutable JSON copy of requirements and scoring rules.",
      held: "Seats reserved by active offers or confirmations.",
      editor: "Last program editor.",
      updatedAt: "Time of latest cohort edit.",
      settings: "Application and offer schedule.",
      "settings.name": "Cohort name.",
      "settings.opens": "First local application date.",
      "settings.closes": "Last local application date.",
      "settings.seats": "Maximum seats.",
      "settings.confirmBy": "Optional response deadline.",
      "settings.session": "Mandatory session after confirmation.",
      "settings.sessionDate": "Session date.",
      "settings.location": "Meeting details.",
    },
  ],
  programRuleVersions: [
    "Published rules",
    "Immutable versions of the rules for each pathway.",
    {
      programId: "Owning pathway.",
      revision: "Published version.",
      rules: "Snapshot of eligibility and scoring.",
      actor: "Publishing admin or director.",
      at: "Publication time.",
    },
  ],
  rubricDrafts: [
    "Rubric drafts",
    "Internal scoring sandbox, separate from published guides.",
    {
      programId: "Owning program.",
      revision: "Draft version.",
      updatedAt: "Last change time.",
      editor: "Last staff editor.",
      requirements: "Eligibility rules.",
      "requirements[].title": "Name.",
      "requirements[].sourceKey": "Stable guide entry reference.",
      "requirements[].kind": "Check type.",
      "requirements[].due": "When due.",
      "requirements[].conditional": "Applies only in specific cases.",
      "requirements[].evidence": "Proof instructions.",
      "requirements[].courses": "Included course codes.",
      "requirements[].grade": "Required grade.",
      "requirements[].years": "Recency limit.",
      "requirements[].inPersonLab": "Physical lab required.",
      "requirements[].inPersonSession": "Only an in-person check-in meets this attendance rule.",
      "requirements[].sameCalendarYear":
        "Whether attendance must be in the calendar year of submission.",
      "requirements[].minimum": "GPA or score minimum.",
      gradeScale: "Program grade points saved with this draft.",
      "gradeScale[].grade": "Letter grade, including plus or minus.",
      "gradeScale[].points": "Grade points per unit from 0 to 4.",
      criteria: "Evaluation criteria.",
      library: "Previously saved criteria.",
      ...Object.fromEntries(
        ["criteria", "library"].flatMap((prefix) =>
          Object.entries({
            sourceKey: "Stable scoring reference.",
            title: "Criterion name.",
            proof: "Required evidence.",
            maximum: "Point cap.",
            mode: "How options combine.",
            bands: "Scoring options.",
            "bands[].label": "Evidence category or range.",
            "bands[].points": "Points awarded.",
            "bands[].low": "Lower threshold.",
            "bands[].high": "Upper threshold.",
            "bands[].excludeLow": "Exclusive minimum.",
            "bands[].aliases": "Approved equivalents.",
            "bands[].evidence": "Additional proof.",
            policy: "Calculation and evidence inputs.",
            "policy.kind": "Rule type.",
            "policy.scope": "GPA basis.",
            "policy.included": "Courses included.",
            "policy.excluded": "Courses excluded.",
            "policy.repeats": "Repeat handling.",
            "policy.weighting": "GPA weighting.",
            "policy.precision": "Treatment of decimals.",
            "policy.fields": "Eligible award fields.",
            "policy.posted": "Conferred or issued.",
            "policy.accreditation": "Issuer conditions.",
            "policy.minimumGrade": "Course completion standard.",
            "policy.languages": "Qualifying language groups.",
            "policy.issuers": "Accepted letter writers.",
            "policy.letterhead": "Official letterhead required.",
            "policy.contact": "Contact details required.",
            "policy.codes": "ZIP pool.",
            "policy.source": "ZIP list provenance.",
            "policy.asOf": "Pool version date.",
            "policy.approved": "Staff approval of the list.",
            "policy.attempt": "Exam attempt selection.",
            "policy.minimum": "Exam threshold.",
          }).map(([key, description]) => [prefix + "[]." + key, description]),
        ),
      ),
    },
  ],
  recordShares: [
    "Record access",
    "Revocable permission for program staff to read the live record.",
    {
      studentId: owner,
      programId: "Authorized program workspace.",
      pathway:
        "Selected college and pathway checked against both workspace codes.",
      sharedAt: "Time the program received access, in milliseconds.",
      pdfKeys: "Individual PDF permissions from before automatic sharing.",
      recordNotice: "Access notice. Version 1 shares academic data. Version 2 also covers admissions contact information and current program PDFs.",
    },
  ],
  staffEvents: [
    "Staff activity",
    "Program-specific policy, membership and assessment changes.",
    {
      programId: "Workspace that owns this event.",
      actor: "Acting staff membership. Absent for operator actions.",
      member: "Target staff membership.",
      action: "Server-defined change label.",
      at: "Server time in milliseconds.",
    },
  ],
  programChecks: [
    "Assessment preparation",
    "Internal preparation checklist for college review.",
    {
      programId: "Workspace that owns this check.",
      item: "Stable assessment item key.",
      state: "Current internal review state.",
      reference: "Evidence locator or obstacle description.",
      owner: "Staff member who recorded the current revision.",
      revision: "Checked on each update to reject stale reviews.",
      updatedAt: "Last change in milliseconds.",
    },
  ],
  studentEmails: [
    "Onboarding messages",
    "Scheduled delivery state for account and onboarding messages.",
    {
      studentId: owner,
      kind: "The welcome, checklist or reminder template.",
      channel: "Whether the job previews content or can send live mail.",
      status:
        "Progress of the job, including skipped, previewed and failed cases.",
      dueAt: "Earliest scheduled processing time.",
      attempts: "Recorded processing attempts used for retry decisions.",
      step: "Onboarding step selected for the message link when processed.",
    },
  ],
};
for (const [table, prefix] of [
  ["students", "responses"],
  ["applicationProgress", "form."],
])
  for (const [key, note] of Object.entries(catalog[table][2]))
    if (key.startsWith(prefix))
      catalog.applicationPackets[2]["packet." + key] = note;
for (const name of [
  "transcripts",
  "teasTranscripts",
  "supplementalDocuments",
  "applicationFiles",
])
  for (const [key, description] of Object.entries(file))
    catalog[name][2]["file." + key] = description;
// Each revision archives a complete reference without the mutable publication time.
catalog.programRuleVersions[2].reference =
  "Public guide and catalog version used when scoring this revision.";
for (const [key, note] of Object.entries(catalog.programGuides[2]))
  if (key !== "publishedAt")
    catalog.programRuleVersions[2]["reference." + key] = note;
const formats = {
  course: {
    group: "Where the rule belongs in the academic plan.",
    rule: "All options, any one option or a qualifying GE area.",
    options: "Course alternatives, examples or recommendations.",
    "options[].code": "Catalog course identifier.",
    "options[].title": "Course name shown beside its code.",
    "options[].relation":
      "Distinguishes a listing, example, recommendation or approved alternative.",
    "options[].minUnits": "Minimum acceptable units for this option.",
    area: "General education designation when applicable.",
    grade: "Minimum grade for the course.",
    years: "Maximum years before the deadline when a recency rule applies.",
    lab: "Lab format required, allowed, absent or unconfirmed.",
    due: "When completion is needed.",
    advice: "Planning guidance for the student.",
    transfer: "How to verify outside credit.",
    restrictions: "Specific exceptions and exclusions such as online labs.",
  },
  selection: {
    method: "Program-wide selection model.",
    stages: "Ordered steps in selection.",
    "stages[].method": "Mechanism for the current step.",
    "stages[].description": "How this step is performed.",
    "stages[].minimumPoints":
      "Cutoff to enter or pass the step, when specified.",
    "stages[].seatShare": "Percentage of seats allocated to this group.",
    maxPoints: "Worksheet maximum when points apply.",
    tieBreak: "Documented policy for tied applicants.",
    drawRules: "Rules governing random selection, when used.",
    summary: "Student-facing explanation of the selection process.",
  },
  factor: {
    gpaScope:
      "Coursework used for points. All college grades, relevant coursework, life sciences or an explicit selection. Independent of admission minimums.",
    gpaCourseKeys:
      "Requirement keys in this revision for an explicit GPA or a confirmed relevant-course list. Never infer the list from titles.",
    precision: "GPA precision before selecting a points range.",
    weighting: "Weight graded courses equally or by semester units.",
    minimumGrade: "Minimum posted grade for supplemental course points.",
    awardScope:
      "Whether credentials must be in health care or any field can qualify. The award must be posted and documented.",
    max: "Point ceiling for a single criterion.",
    calculation: "How to award points within the criterion.",
    bands: "Numeric ranges or selectable options.",
    "bands[].label": "Range or option as displayed.",
    "bands[].points": "Points awarded when matched.",
    "bands[].low": "Lower boundary for a numeric band.",
    "bands[].high": "Upper boundary for a numeric band.",
    "bands[].excludeLow": "True makes the lower boundary exclusive.",
    "bands[].excludeHigh": "True makes the upper boundary exclusive.",
    proof: "Supporting evidence required for these points.",
    guidance: "How to interpret or document the criterion.",
    optional: "Whether the student can choose to pursue these points.",
    unit: "Unit for numeric inputs.",
    upperLimit: "Highest valid input, such as 4.0 for GPA.",
  },
  condition: {
    gpaScope:
      "Coursework for this eligibility threshold. The ranking factor has its own scope.",
    gpaCourseKeys:
      "Course requirements in this revision that determine a defined eligibility GPA.",
    applicability:
      "Required, conditional or recommended. An absent value means the rule still needs classification.",
    due: "When the condition must be met.",
    category: "Type of admission or enrollment check.",
    minimum: "Published minimum, if numeric.",
    scope: "Which coursework or population the rule includes.",
    guidance: "What the student needs to do.",
  },
  window: {
    opensOn: "First local application date.",
    closesOn: "Last local application date.",
    opensAtLocal: "Opening time, if explicitly published.",
    closesAtLocal:
      "Closing time, if explicitly published. Missing does not imply midnight.",
  },
  session: {
    date: "Calendar day of this session.",
    starts: "Scheduled local start time.",
    ends: "Scheduled local end time.",
    location: "Campus, room or virtual meeting description.",
    mode: "Attendance format.",
    registrationUrl:
      "Verified event-specific registration link, when available.",
  },
  detail: {
    category: "Section where the content belongs.",
    text: "Display copy for a resource, contact or program detail.",
    link: "Direct action URL, when available. Evidence citations are stored separately.",
  },
  cost: {
    currency: "Currency used for the estimate.",
    min: "Lower cost estimate.",
    max: "Upper cost estimate.",
    note: "Scope and components of the quoted cost.",
  },
  outcome: {
    period: "Reporting year or period.",
    sample: "Number of people represented by the measure.",
    percent:
      "Published percentage for that group, never the applicant's admission odds.",
  },
};
const indexNotes = {
  by_key: "Deduplicate account closure requests.",
  by_due: "Resume eligible work and expire old replay guards.",
  by_owner: "Find work associated with one owner.",
  by_reviewer: "Find copied reviewer names for a former staff member.",
  by_member: "Find invitations attached to the exact staff grant.",
  by_actor: "Check for remaining account attribution before removal.",
  by_reader: "Unlink usage counts without losing cost totals.",
  by_share: "Find access history even without an application.",
  by_student_status: "Separate draft work from submitted applications.",
  by_file: "Check remaining file references before releasing storage.",
  by_match: "Look up exact matches for a course within one program, practice scope and rule release.",
  by_determination: "Look up the newest determination for a course in one academic version.",
  by_document: "Read the review history for one exact upload within a program and cohort.",
  by_record: "Find GPA reviews for a specific applicant and cohort.",
  by_time: "Find reader activity by its original date.",
  by_unit: "Check the IPEDS identifier before adding an attended college.",
  by_name: "Browse the directory in alphabetical order.",
  by_slug: "Fetch a released guide by its program URL.",
  by_school_pathway: "Find a published guide for one college and pathway.",
  by_version_college: "Find a specific college or load a pinned catalog.",
  by_code: "Resolve a school code.",
  by_institution: "Resolve the college brand kit.",
  by_institution_code: "Find one program within a school.",
  by_program_code: "Find a route within a program.",
  by_pathway_cohort: "Find the selected intake.",
  by_program_url: "Avoid duplicate source locations.",
  by_source_hash: "Reuse an identical source capture.",
  by_capture: "List a source's history in time order.",
  by_pathway_digest: "Reuse an unchanged draft.",
  by_scope: "List versions for one pathway and cohort.",
  by_revision_key: "Retrieve a particular fact or list a revision's entries.",
  by_requirement_school:
    "Check the sending college and catalog year for a requirement.",
  by_entry_stage: "Read chronologically ordered decisions for a review stage.",
  by_cycle: "Find releases for the cohort in publication order.",
  by_revision: "Locate releases using this revision.",
  by_invitee: "Check outstanding invitations by normalized recipient address.",
  by_token: "Resolve the current authenticated identity.",
  by_tester_token: "List Tester accounts for the current Clerk issuer.",
  by_clerk: "Locate a synchronized Clerk account.",
  by_email:
    "Look up accounts by verified email. Email is not an ownership key.",
  by_program_user: "Check a staff assignment within a program.",
  by_user: "Look up the user's linked records.",
  by_student_anchor:
    "Retrieve the student’s syllabus for one attempt or document row.",
  by_student_school: "Find the transcript for one attended school.",
  by_student: "Load the student's records in this table.",
  by_program_time: "Order one program’s sessions by start time.",
  by_recipient: "Limit requests for one student address.",
  by_sent: "Limit global attendance code requests.",
  by_pending_email: "Link unclaimed attendance to the newly verified student.",
  by_pending_session: "Include manual entries in the session roster.",
  by_session: "List the roster exports for a single session, newest first.",
  by_session_token: "Resolve the QR link issued for an activated session.",
  by_session_student: "Find a student's existing session receipt before recording attendance.",
  by_confirmation: "Prevent reuse of a private confirmation code across students and sessions.",
  by_session_code: "Check a private confirmation code for one session.",
  by_attendance: "Find a student’s program check-ins by local date.",
  by_student_program: "Find grants from one student to a program.",
  by_program_revision:
    "Find the exact published rules for a pathway and version.",
  by_program_term: "Find cohorts by program and normalized name.",
  by_program: "List grants or staff events for an authorized program.",
  by_program_item: "Resolve one program checklist item.",
  by_interest_student: "Synchronize saved college selections.",
  by_school_code: "Load the authorized college pool.",
  by_application: "Find a student’s program and cohort progress.",
  by_progress: "Load the receipt, academic record or access events for an application.",
  by_storage: "Check for signed copies before removing a profile file.",
  by_progress_key: "Find an authorized attachment from a receipt.",
  by_student_label: "Find a supporting file by student and title.",
  by_student_kind: "Locate a scheduled message by student and template.",
};
function describe(t) {
  switch (t.type) {
    case "id":
      return "ID → " + t.tableName;
    case "literal":
      return String(t.value);
    case "record":
      return "Field map";
    case "object":
      return "Object";
    case "array":
      return "List of " + describe(t.value);
    case "union":
      return t.value
        .map((x) =>
          x.type === "object" && x.value.kind
            ? x.value.kind.fieldType.value
            : describe(x),
        )
        .join(" / ");
    default:
      return t.type;
  }
}
function fields(obj, notes) {
  const rows = [];
  function visit(items, prefix = "") {
    for (const [key, { fieldType: t, optional }] of Object.entries(items)) {
      const name = prefix + key,
        usage = notes[name];
      if (!usage) throw Error("Unmapped field " + name);
      const item = t.type === "array" ? t.value : t;
      // Union members can share one discriminator path (for example policy.kind).
      const discriminator =
        key === "kind" &&
        t.type === "literal" &&
        rows.find((r) => r.name === name);
      if (discriminator) {
        discriminator.type += " / " + describe(t);
        continue;
      }
      rows.push({
        name,
        type: describe(t),
        optional,
        usage,
        target: item.type === "id" ? item.tableName : undefined,
      });
      if (item.type === "object")
        visit(item.value, name + (t.type === "array" ? "[]." : "."));
      else if (
        item.type === "union" &&
        name !== "value" &&
        !name.endsWith(".value")
      ) {
        for (const child of item.value)
          if (child.type === "object") visit(child.value, name + ".");
      }
    }
  }
  visit(obj);
  if (rows.length !== Object.keys(notes).length)
    throw Error("Stale field documentation");
  return rows;
}
export function dictionary() {
  if (Object.keys(schema.tables).length !== Object.keys(catalog).length)
    throw Error("Table map mismatch");
  return Object.entries(catalog).map(([name, [label, description, notes]]) => {
    const t = schema.tables[name],
      obj = t.validator.json.value;
    const indexes = t.indexes.map((i) => {
      const usage = indexNotes[i.indexDescriptor];
      if (!usage) throw Error("Missing index description");
      return { name: i.indexDescriptor, columns: i.fields, usage };
    });
    const variants =
      name === "programEntries"
        ? obj.value.fieldType.value.map((v) => {
            const kind = v.value.kind.fieldType.value;
            return {
              kind,
              rows: fields(v.value, {
                kind: "Selects the " + kind + " format for this entry.",
                ...formats[kind],
              }),
            };
          })
        : [];
    const group = [
      "programGuides",
      "guideCatalogs",
      "collegeDirectory",
      "institutions",
      "collegeBrands",
      "programs",
      "programPathways",
      "admissionCycles",
      "programCohorts",
      "infoSessions",
    ].includes(name)
      ? "Program structure"
      : ["readerImport", "readerUsage", "readerPricing"].includes(name) ? "Admin analytics"
      : name in catalogTables
        ? "Evidence & policy"
        : [
              "users",
              "testerEvents",
              "deletionRequests",
              "deletionTasks",
              "revokedGrants",
              "programMemberships",
              "ownerAccess",
              "staffInvitations",
              "students",
              "recordShares",
              "collegeInterests",
              "programAttendance",
              "applicationProgress",
              "applicationPackets",
              "applicantReviews",
              "courseEquivalencies",
              "applicantDownloads",
              "programRuleVersions",
              "rubricDrafts",
              "programChecks",
              "staffEvents",
              "recordCourses",
              "recordHistory",
            ].includes(name)
          ? "People & access"
          : "Files & messages";
    return {
      name,
      label,
      group,
      description,
      local: name in catalogTables,
      rows: fields(obj, notes),
      indexes,
      variants,
    };
  });
}
