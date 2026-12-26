import { meetsCourseMinimum } from "./programPolicy.ts";
import { supplementalMatch, type Catalog } from "../program-review/transfer.ts";
import {
  courseProof,
  generic,
  evidence,
  schoolProof,
  selectedPlans,
  type Coverage,
  type Response,
  type Request,
  type Plan,
  type ProgramRules,
  type RequirementLink,
} from "./intake.ts";
import type { Reading } from "./readings.ts";
import type { Guidance } from "./guideSchema.ts";

type DraftChoices = {
  schools: string[];
  pathways: string[];
  responses?: Response[];
};
type FileInfo = {
  reading?: Reading;
  checkedKind?: string;
  confirmedAt?: number;
  name: string;
  uploadedAt: number;
};
type Document = {
  target: { fileKey?: string } & (
    | { kind: "school"; school: string }
    | { kind: "teas" }
    | { kind: "supplemental"; label: string }
  );
  collegeId?: string;
  requirement?: RequirementLink;
  file: FileInfo | null;
};

const postedByToday = (date: string) =>
  date <= new Date().toISOString().slice(0, 10);

export function degreeShown(rows: Document[]) {
  return rows.some(
    (r) =>
      r.target.kind === "school" &&
      (r.file?.checkedKind === "school" || r.file?.confirmedAt) &&
      r.file.reading?.record?.awards?.some(
        (a) =>
          postedByToday(a.date) &&
          a.level !== "certificate" &&
          (["AS", "BS", "MS"].includes(a.level) ||
            /^(?:associate|bachelor|master|doctor)\b|^(?:A\.?A\.?|B\.?A\.?|M\.?A\.?|Ph\.?D\.?)(?:\s|,|$)/i.test(
              a.title,
            )),
      ),
  );
}
export function hasCertificate(rows: Document[]) {
  return rows.some(
    (r) =>
      r.target.kind === "school" &&
      (r.file?.checkedKind === "school" || r.file?.confirmedAt) &&
      r.file.reading?.record?.awards?.some(
        (a) =>
          postedByToday(a.date) &&
          a.field === "healthcare" &&
          a.level === "certificate",
      ),
  );
}

// One piece of evidence can serve several answers. Reuse by requirement
// and classified content, never by an arbitrary filename or a student's claim.
import {
  awardBand,
  pilotCalculation,
  emptyCalculation,
} from "./calculation.ts";
function rule(plans: Plan[], link: RequirementLink) {
  const p = plans.find((p) => p.id === link.program);
  if (!p) return;
  const o = p.questions
    .flatMap((g) => g.options)
    .find((o) => o.id === link.key);
  if (o?.id.startsWith("course-"))
    return { label: courseProof(o.id, o.label), course: o.label };
  if (o?.proof) return { label: o.proof, kind: o.clue ?? o.id };
  if (link.key.startsWith("request:")) return { label: link.key.slice(8) };
  if (link.key.startsWith("proof:") && p.required.includes(link.key.slice(6)))
    return { label: link.key.slice(6) };
}
export function confirmedProviders(guidance?: Guidance) {
  return (
    guidance?.notes.flatMap((n) =>
      n.status === "confirmed" && n.completion ? [n.completion] : [],
    ) ?? []
  );
}
export function acceptedCertificate(
  r: Reading,
  course: string,
  rules: ReturnType<typeof confirmedProviders>,
) {
  const c = r.completion;
  if (!c?.provider || r.alternateName) return false;
  const norm = (s: string) =>
    s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  const provider = norm(c.provider);
  return rules.some(
    (rule) =>
      norm(rule.provider) === provider &&
      rule.course === course &&
      (c.title
        ? [course, ...(rule.aliases ?? [])].some(
            (v) => norm(v) === norm(c.title!),
          )
        : r.certificates?.some(
            (cert) => cert.course === course && cert.page === c.page,
          )),
  );
}
export function proofStatus(plans: Plan[], r: Document, label?: string) {
  const read = r.file?.reading;
  if (!read || read.method === "unreadable") return "review";
  if (read.record?.kind === "schedule") return "review";
  const linked = r.requirement && rule(plans, r.requirement);
  const target = label ?? linked?.label;
  if (!target) return "review";
  const expected = plans
    .flatMap((p) =>
      p.questions.flatMap((g) =>
        g.options.map((o) => rule([p], { program: p.id, key: o.id })),
      ),
    )
    .find((v) => v?.label === target);
  if (expected?.course)
    return read.certificates?.some((c) => c.course === expected.course)
      ? "matched"
      : "review";
  const kind = target === schoolProof ? "school" : expected?.kind;
  if (!kind) return "review";
  if (read.clues.some((c) => c.kind === kind)) return "matched";
  return target === schoolProof ? "wrong" : "review";
}
export function proofFor<T extends Document>(
  plans: Plan[],
  rows: T[],
  label: string,
) {
  rows = rows.filter((r) => !r.target.fileKey);
  const direct = rows.find(
    (r) => r.target.kind === "supplemental" && r.target.label === label,
  );
  if (direct?.file && proofStatus(plans, direct, label) === "matched")
    return direct;
  return (
    rows.find(
      (r) =>
        r.target.kind === "supplemental" &&
        r.file &&
        r.requirement &&
        rule(plans, r.requirement)?.label === label &&
        (label !== schoolProof || proofStatus(plans, r, label) === "matched"),
    ) ?? direct
  );
}
export function missingEvidence(
  data: DraftChoices,
  rows: Document[],
  requests: Request[],
  coverage?: Coverage,
  rules?: ProgramRules,
) {
  const plans = selectedPlans(data, rules);
  const { labels, assigned, teas } = evidence(
    plans,
    data.responses ?? [],
    requests,
    hasCertificate(rows),
    degreeShown(rows),
  );
  const missing: { message: string; target: string }[] = [];
  const add = (target: string, message: string) =>
    missing.push({ target, message });
  const colleges = rows.filter(
    (r) => !r.target.fileKey && r.target.kind === "school",
  );
  const verified = colleges.filter(
    (r) => r.collegeId && r.file?.checkedKind === "school",
  ).length;
  if (
    verified &&
    (!coverage || (coverage === "partial" && verified === colleges.length))
  )
    add("coverage", "Confirm which colleges you’ve included.");
  if (!colleges.length) add("transcripts", "Add a college and its transcript.");
  for (const r of colleges) {
    if (r.target.kind !== "school") continue;
    if (!r.collegeId)
      add(
        "transcripts",
        "Select a directory match for " + r.target.school + ".",
      );
    else if (
      r.file?.checkedKind !== "school" &&
      !(coverage === "partial" && verified)
    )
      add(
        "school:" + r.target.school,
        "Upload a transcript for " + r.target.school + ".",
      );
  }
  if (
    teas &&
    !rows.some(
      (r) => r.target.kind === "teas" && r.file?.checkedKind === "teas",
    )
  )
    add("teas", "Upload your ATI TEAS score report.");
  for (const label of [...labels, ...assigned]) {
    const row = proofFor(plans, rows, label);
    if (!row?.file) add("proof:" + label, "Upload " + label + ".");
    else if (
      label === schoolProof &&
      proofStatus(plans, row, label) !== "matched"
    )
      add("proof:" + label, "Upload a high school transcript, diploma or GED.");
  }
  for (const p of plans) {
    const answer = data.responses?.find((a) => a.program === p.id);
    for (const option of p.questions.flatMap((g) => g.options)) {
      if (
        !answer?.choices.includes(option.id) ||
        !option.id.startsWith("course-")
      )
        continue;
      const source = answer.sources?.find((s) => s.choice === option.id);
      if (
        !source ||
        (source.via === "college" &&
          (!source.collegeId ||
            !colleges.some((r) => r.collegeId === source.collegeId)))
      )
        add(
          p.id + ":" + option.id,
          "Choose the source for " + option.label + ".",
        );
    }
  }
  return missing;
}

export function requirements(
  data: DraftChoices,
  requests: Request[],
  courses: { key: string; title: string }[] = [],
  rules?: ProgramRules,
) {
  return selectedPlans(data, rules).flatMap((p) => {
    const entries = [
      ...(p.teas
        ? [{ key: "teas-remediation", title: "TEAS remediation approval" }]
        : []),
      ...p.required.map((label) => ({
        key: "proof:" + label,
        title: label === schoolProof ? "High school completion" : label,
      })),
      ...p.questions.flatMap((g) =>
        g.options.map((o) => ({ key: o.id, title: o.label })),
      ),
      ...requests
        .filter((r) => r.program === p.id)
        .map((r) => ({ key: "request:" + r.label, title: r.label })),
      ...(rules
        ?.find((r) => r.id === p.id)
        ?.requirements.flatMap((r, i) =>
          r.kind === "course"
            ? [
                {
                  key: r.sourceKey ?? "custom-requirement-" + i,
                  title: r.title,
                },
              ]
            : [],
        ) ?? (p.method === "points" ? courses : [])),
    ];
    return entries.map(({ key, title }) => ({
      program: p.id,
      key,
      title,
      plan: p.name,
    }));
  });
}

// Resolve catalog matches once per document version, independently of answers.
// Only return the matching course positions to the browser.
export function supplementaryIndex(
  rows: Document[],
  guidance?: Guidance,
  catalog?: Catalog,
) {
  return rows.flatMap((r) =>
    r.target.kind === "school" && guidance && r.collegeId
      ? (r.file?.reading?.record?.courses ?? []).flatMap((c, index) => {
          const match = supplementalMatch(c, guidance, catalog);
          return match
            ? [
                {
                  collegeId: r.collegeId,
                  ...(r.target.fileKey ? { fileKey: r.target.fileKey } : {}),
                  index,
                  title: match.title,
                },
              ]
            : [];
        })
      : [],
  );
}

export function waitingForGrade(course: { grade?: string }) {
  return !course.grade || course.grade === "IP" || course.grade === "I";
}

// A candidate is a linked upload, even if its contents still need review.
// Use the same source and program boundaries in the checklist and profile.
export function evidenceDocuments<T extends Document>(
  plans: Plan[],
  rows: T[],
  program: string,
  o: Plan["questions"][number]["options"][number],
  source?: NonNullable<Response["sources"]>[number],
) {
  const isCourse = o.id.startsWith("course-");
  const label =
    source?.via === "external" ? courseProof(o.id, o.label) : o.proof;
  return rows.filter((r) => {
    if (!r.file) return false;
    if (r.target.kind === "supplemental") {
      if (r.requirement && r.requirement.program !== program) return false;
      if (isCourse && source?.via !== "external") return false;
      return (
        r.target.label === label ||
        (!!label &&
          r.requirement &&
          rule(plans, r.requirement)?.label === label) ||
        (r.requirement?.program === program && r.requirement.key === o.id)
      );
    }
    if (r.target.kind !== "school") return false;
    if (isCourse)
      return (
        source?.via === "college" &&
        !!source.collegeId &&
        r.collegeId === source.collegeId
      );
    return o.id === "degree" || o.id === "certificate";
  });
}

// Run on the current observations every time an answer, file version or
// confirmation changes. Persist the facts and references, never a stale verdict.
export function evidenceChecks(
  data: DraftChoices,
  rows: Document[],
  guidance?: Guidance,
  catalog?: Catalog,
  awardScope: "healthcare" | "anyField" = "healthcare",
  courseIndex?: ReturnType<typeof supplementaryIndex>,
  providers = confirmedProviders(guidance),
  rules?: ProgramRules,
) {
  const plans = selectedPlans(data, rules);
  return plans.flatMap((p) => {
    const answer = data.responses?.find((a) => a.program === p.id);
    const release = rules?.find((r) => r.id === p.id);
    const criteria = release?.criteria;
    const config =
      release?.calculation ??
      guidance?.calculation ??
      (p.id === generic ? pilotCalculation : emptyCalculation);
    const courses = criteria?.find(
      (c) => c.sourceKey === "points-courses",
    )?.policy;
    const minimum =
      courses?.kind === "courses" ? courses.minimumGrade : undefined;
    const degree = criteria?.find((c) => c.sourceKey === "points-degree");
    return p.questions.flatMap((g) =>
      g.options
        .filter((o) => answer?.choices.includes(o.id))
        .map((o) => {
          const source = answer?.sources?.find((s) => s.choice === o.id);
          const isCourse = o.id.startsWith("course-");
          const candidates = evidenceDocuments(plans, rows, p.id, o, source);
          const base = {
            program: p.id,
            key: o.id,
            title: o.label,
            detail: undefined as string | undefined,
          };
          let awardInfo:
            | {
                status: "award_review" | "award_other";
                detail: string;
                page: number;
                file: FileInfo;
              }
            | undefined;
          let review = o.id === "location";
          let pending: { page: number; file: FileInfo } | undefined;
          for (const r of candidates) {
            const f = r.file!,
              read = f.reading;
            if (
              !read ||
              read.method === "unreadable" ||
              (!read.record && r.target.kind === "school")
            ) {
              review = true;
              continue;
            }
            if (r.target.kind === "supplemental") review = true;
            let page: number | undefined;
            let detail: string | undefined;
            if (isCourse) {
              if (source?.via === "external") {
                if (!acceptedCertificate(read, o.label, providers)) continue;
                page = read.completion?.page;
                detail = read.completion?.provider + " · " + o.label;
              } else
                for (const [index, c] of (
                  read.record?.courses ?? []
                ).entries()) {
                  const match = courseIndex
                    ? courseIndex.find(
                        (x) =>
                          x.collegeId === r.collegeId &&
                          x.fileKey === r.target.fileKey &&
                          x.index === index,
                      )
                    : guidance && supplementalMatch(c, guidance, catalog);
                  if (match?.title !== o.label) continue;
                  if (waitingForGrade(c)) {
                    pending = { page: c.page, file: f };
                    continue;
                  }
                  if (!meetsCourseMinimum(c.grade, minimum) || c.units <= 0) {
                    review = true;
                    continue;
                  }
                  page = c.page;
                  break;
                }
            } else if (r.target.kind === "school") {
              const cert = o.id === "certificate";
              if (read.record?.checkAwardPage) review = true;
              for (const a of read.record?.awards ?? []) {
                if ((a.level === "certificate") !== cert) continue;
                const level = degree
                  ? degree.bands.some(
                      (b) => b.label === awardBand(config, a.level),
                    )
                  : !!awardBand(config, a.level);
                const posted = postedByToday(a.date);
                if (
                  level &&
                  posted &&
                  (awardScope === "anyField" || a.field === "healthcare")
                ) {
                  page = a.page;
                  detail = a.title;
                  break;
                }
                const status =
                  !posted || !level || a.field === "unknown"
                    ? "award_review"
                    : "award_other";
                if (!awardInfo || status === "award_review")
                  awardInfo = {
                    status,
                    detail: a.title,
                    page: a.page,
                    file: f,
                  };
              }
            } else
              page = read.clues.find((c) => c.kind === (o.clue ?? o.id))?.page;
            if (page)
              return {
                ...base,
                status: "found",
                detail,
                document: f.name,
                uploadedAt: f.uploadedAt,
                page,
                confirmed: !!f.confirmedAt,
              };
          }
          if (
            awardInfo &&
            !(
              o.id === "certificate" &&
              candidates.some((r) => r.target.kind === "supplemental")
            )
          )
            return {
              ...base,
              status: awardInfo.status,
              detail: awardInfo.detail,
              document: awardInfo.file.name,
              uploadedAt: awardInfo.file.uploadedAt,
              page: awardInfo.page,
              confirmed: !!awardInfo.file.confirmedAt,
            };
          if (pending)
            return {
              ...base,
              status: "pending_grade",
              document: pending.file.name,
              uploadedAt: pending.file.uploadedAt,
              page: pending.page,
              confirmed: !!pending.file.confirmedAt,
            };
          return {
            ...base,
            status: review
              ? "review"
              : candidates.length
                ? "not_found"
                : "missing",
            document: undefined,
            page: undefined,
            uploadedAt: undefined,
            confirmed: false,
          };
        }),
    );
  });
}

// Re-evaluate unsaved answers against the same program-specific facts used by
// the server. A certificate provider or course match is never global.
export function programChecks(
  data: DraftChoices,
  rows: Document[],
  rules: ProgramRules,
  facts: {
    id: string;
    providers: ReturnType<typeof confirmedProviders>;
    courseIndex: ReturnType<typeof supplementaryIndex>;
    awardScope?: "healthcare" | "anyField";
  }[],
) {
  return facts.flatMap(({ id, providers, courseIndex, awardScope }) =>
    data.pathways.includes(id)
      ? evidenceChecks(
          { ...data, pathways: [id] },
          rows,
          undefined,
          undefined,
          awardScope,
          courseIndex,
          providers,
          rules,
        )
      : [],
  );
}
