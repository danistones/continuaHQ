import { supplementalMatch, type Catalog } from "../program-review/transfer.ts";
import {
  courseProof,
  evidence,
  schoolProof,
  selectedPlans,
  type Response,
  type Request,
  type Plan,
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
  target:
    | { kind: "school"; school: string }
    | { kind: "teas" }
    | { kind: "supplemental"; label: string };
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
      r.file?.confirmedAt &&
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
      r.file?.confirmedAt &&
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
const clue: Record<string, string> = {
  income: "financial",
  first: "financial",
  calvet: "dependent",
};
function rule(plans: Plan[], link: RequirementLink) {
  const p = plans.find((p) => p.id === link.program);
  if (!p) return;
  const o = p.questions
    .flatMap((g) => g.options)
    .find((o) => o.id === link.key);
  if (o?.id.startsWith("course-"))
    return { label: courseProof(o.id), course: o.label };
  if (o?.proof) return { label: o.proof, kind: clue[o.id] ?? o.id };
  if (link.key.startsWith("request:")) return { label: link.key.slice(8) };
  if (link.key.startsWith("proof:") && p.required.includes(link.key.slice(6)))
    return { label: link.key.slice(6) };
}
export function proofStatus(plans: Plan[], r: Document, label?: string) {
  const read = r.file?.reading;
  if (!read || read.method === "unreadable") return "review";
  if (read.record?.kind === "schedule")
    return label || r.requirement ? "wrong" : "matched";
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
      : "wrong";
  const kind = target === schoolProof ? "school" : expected?.kind;
  if (!kind) return "review";
  if (read.clues.some((c) => c.kind === kind)) return "matched";
  return read.clues.length ||
    read.certificates?.length ||
    target === schoolProof
    ? "wrong"
    : "review";
}
export function proofFor<T extends Document>(
  plans: Plan[],
  rows: T[],
  label: string,
) {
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
        proofStatus(plans, r, label) === "matched",
    ) ?? direct
  );
}
export function missingEvidence(
  data: DraftChoices,
  rows: Document[],
  requests: Request[],
) {
  const plans = selectedPlans(data);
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
  const colleges = rows.filter((r) => r.target.kind === "school");
  if (!colleges.length) add("transcripts", "Add a college and its transcript.");
  for (const r of colleges) {
    if (r.target.kind !== "school") continue;
    if (!r.collegeId)
      add(
        "transcripts",
        "Select a directory match for " + r.target.school + ".",
      );
    else if (r.file?.checkedKind !== "school")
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
    else if (proofStatus(plans, row, label) === "wrong")
      add(
        "proof:" + label,
        label === schoolProof
          ? "Check your high school proof. We couldn’t identify a diploma, transcript or GED."
          : "Replace " + label + ". The file doesn’t match.",
      );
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
) {
  return selectedPlans(data).flatMap((p) => {
    const entries = [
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
      ...(p.method === "points" ? courses : []),
    ];
    return entries.map(({ key, title }) => ({
      program: p.id,
      key,
      title,
      plan: p.name,
    }));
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
) {
  const plans = selectedPlans(data);
  return plans.flatMap((p) => {
    const answer = data.responses?.find((a) => a.program === p.id);
    return p.questions.flatMap((g) =>
      g.options
        .filter((o) => answer?.choices.includes(o.id))
        .map((o) => {
          const source = answer?.sources?.find((s) => s.choice === o.id);
          const isCourse = o.id.startsWith("course-");
          const label =
            source?.via === "external" ? courseProof(o.id) : o.proof;
          const candidates = rows.filter((r) => {
            if (!r.file) return false;
            if (r.target.kind === "supplemental") {
              if (isCourse && source?.via !== "external") return false;
              return (
                r.target.label === label ||
                (!!label &&
                  r.requirement &&
                  rule(plans, r.requirement)?.label === label) ||
                (r.requirement?.program === p.id && r.requirement.key === o.id)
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
            let page: number | undefined;
            let detail: string | undefined;
            if (isCourse) {
              if (source?.via === "external")
                page = read.certificates?.find(
                  (c) => c.course === o.label,
                )?.page;
              else
                for (const c of read.record?.courses ?? []) {
                  const match =
                    guidance && supplementalMatch(c, guidance, catalog);
                  if (match?.title !== o.label) continue;
                  if (!c.grade) {
                    pending = { page: c.page, file: f };
                    continue;
                  }
                  if (!/^(?:[AB][+-]?|C\+?)$/.test(c.grade) || c.units <= 0) {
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
                const level = cert || ["AS", "BS", "MS"].includes(a.level);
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
              page = read.clues.find(
                (c) => c.kind === (clue[o.id] ?? o.id),
              )?.page;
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
          if (awardInfo)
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
