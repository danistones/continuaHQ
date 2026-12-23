import {
  courseProof,
  evidence,
  schoolProof,
  selectedPlans,
  type Response,
  type Request,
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

export function degreeShown(rows: Document[]) {
  return rows.some(
    (r) =>
      r.target.kind === "school" &&
      r.file?.confirmedAt &&
      r.file.reading?.record?.awards?.some(
        (a) =>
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
        (a) => a.field === "healthcare" && a.level === "certificate",
      ),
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
  const missing: string[] = [];
  const colleges = rows.filter((r) => r.target.kind === "school");
  if (!colleges.length) missing.push("Add a college and its transcript.");
  for (const r of colleges) {
    if (r.target.kind !== "school") continue;
    if (!r.collegeId)
      missing.push("Select a directory match for " + r.target.school + ".");
    else if (r.file?.checkedKind !== "school")
      missing.push("Upload a transcript for " + r.target.school + ".");
  }
  if (
    teas &&
    !rows.some(
      (r) => r.target.kind === "teas" && r.file?.checkedKind === "teas",
    )
  )
    missing.push("Upload your ATI TEAS score report.");
  for (const label of [...labels, ...assigned]) {
    const file = rows.find(
      (r) => r.target.kind === "supplemental" && r.target.label === label,
    )?.file;
    if (!file) missing.push("Upload " + label + ".");
    else if (
      label === schoolProof &&
      !file.reading?.clues.some((c) => c.kind === "school")
    )
      missing.push(
        "Check your high school proof. We couldn’t identify a diploma, transcript or GED.",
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
        missing.push("Choose the source for " + option.label + ".");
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
const clue: Record<string, string> = {
  income: "financial",
  first: "financial",
  calvet: "dependent",
};
export function evidenceChecks(
  data: DraftChoices,
  rows: Document[],
  guidance?: Guidance,
) {
  return selectedPlans(data).flatMap((p) => {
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
          const base = { program: p.id, key: o.id, title: o.label };
          let review = o.id === "location";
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
            if (isCourse) {
              if (source?.via === "external")
                page = read.certificates?.find(
                  (c) => c.course === o.label,
                )?.page;
              else
                for (const c of read.record?.courses ?? []) {
                  const title = c.title?.trim().toLowerCase();
                  const exact =
                    title === o.label.toLowerCase() ||
                    (o.label === "Introduction to nursing" &&
                      /^intro to nursing( course)?$/.test(title ?? "")) ||
                    guidance?.courseMappings?.some(
                      (m) =>
                        m.estimateCampus === c.campus &&
                        m.code === c.code &&
                        m.supplement === o.label,
                    );
                  if (!exact) continue;
                  if (!c.grade || !/^[ABC]$/.test(c.grade) || c.units <= 0) {
                    review = true;
                    continue;
                  }
                  page = c.page;
                  break;
                }
            } else if (r.target.kind === "school") {
              page = read.record?.awards?.find(
                (a) =>
                  a.field === "healthcare" &&
                  (o.id === "certificate"
                    ? a.level === "certificate"
                    : ["AS", "BS", "MS"].includes(a.level)),
              )?.page;
            } else
              page = read.clues.find(
                (c) => c.kind === (clue[o.id] ?? o.id),
              )?.page;
            if (page)
              return {
                ...base,
                status: "found",
                document: f.name,
                uploadedAt: f.uploadedAt,
                page,
                confirmed: !!f.confirmedAt,
              };
          }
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
