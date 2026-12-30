import { selection } from "./highlights.ts";
import { eligibleSelection, estimatePackage } from "./estimates.mjs";

export const shortTitle = (s) =>
  s.replace(/\s*[·–—-]?\s*certificate of completion\s*$/i, "").trim() ||
  "Course certificate";
const equalSource = (a, b) =>
  a?.target.kind === b?.target.kind &&
  a?.collegeId === b?.collegeId &&
  a?.target.fileKey === b?.target.fileKey &&
  a?.file?.uploadedAt === b?.file?.uploadedAt;
export function marksFor(row, requirements, picks, rows, resolve) {
  if (row.target.kind !== "school" || !row.file?.reading) return [];
  const seen = new Set();
  return requirements.flatMap((req) => {
    const pick = picks.find(
      (p) =>
        p.program === req.program &&
        p.release === req.release &&
        p.key === req.key,
    );
    const match = resolve(rows, pick?.source);
    if (!match || !equalSource(row, match.row) || seen.has(pick.source.index))
      return [];
    seen.add(pick.source.index);
    return [selection(match.course, req.title, row.file.reading)];
  });
}

export function packageModel({
  plan,
  files,
  items,
  tasks,
  student,
  revision,
  criteriaKnown,
  requirements,
  picks,
  rows,
  guide,
  answer,
  checks,
  assessment,
  options,
  volunteer,
  estimates,
  resolve,
  band,
  tally,
}) {
  const selected = [];
  for (const file of files) {
    file.marks = marksFor(file.row, requirements, picks, rows, resolve);
    file.title = shortTitle(file.title);
  }
  for (const req of requirements) {
    const pick = picks.find(
      (p) =>
        p.program === req.program &&
        p.key === req.key &&
        p.release === req.release,
    );
    const source = resolve(rows, pick?.source);
    if (!source) continue;
    const ix = files.findIndex((file) => equalSource(file.row, source.row));
    if (ix < 0) continue;
    const match = assessment?.matches.find((m) => m.row.key === req.key);
    selected.push({
      key: req.key,
      id: files[ix].id,
      course: source.course,
      source: ix,
      quarter: source.row.file.reading.record.unitSystem === "quarter",
      verified: eligibleSelection(source, match, ix),
    });
  }
  const steps = new Map(
    plan.questions.flatMap((q) =>
      q.options.map((o) => [plan.id + ":" + o.id, o]),
    ),
  );
  const names = {
    "points-courses": "Supplemental courses",
    "points-degree": "Degrees and credentials",
    "points-veteran": "Military service",
    "points-life": "Life experiences",
    "points-location": "Residence",
    "points-hours": "Volunteer experience",
    "points-language": "Language proficiency",
  };
  for (const item of items) {
    const target = item.target ?? "";
    const file = files[item.source],
      option = steps.get(target);
    item.title = shortTitle(item.title);
    if (option) item.option = option.id;
    const science = requirements.find((r) => r.target === target);
    if (science) {
      const choice = selected.find((s) => s.key === science.key);
      item.group = "Science coursework";
      item.title = science.title;
      item.caption = choice
        ? [
            choice.course.code,
            choice.course.term,
            choice.course.grade || "Grade pending",
          ]
            .filter(Boolean)
            .join(" · ")
        : file
          ? "Confirm the suggested course"
          : "No course selected";
      if (choice) {
        item.search = choice.course.code;
        item.page = choice.course.page;
        item.source = choice.source;
        if (choice.verified && item.status === "College review")
          item.displayStatus = "Grade matched";
        if (!choice.verified && item.status === "Satisfied")
          item.status = "College review";
      }
    } else if (item.overviewOnly || !target) continue;
    else if (target === "teas") item.group = "TEAS exam";
    else if (
      target === "school" ||
      target === "proof:High school transcript, diploma or GED" ||
      file?.folder === "High school completion"
    )
      item.group = "High school completion";
    else if (item.courseKey) {
      item.group = "Other coursework";
      const attempt = assessment?.matches.find(
        (m) => m.row.key === item.courseKey,
      )?.attempt;
      if (attempt) {
        item.search = attempt.code;
        item.caption = [
          attempt.code,
          attempt.term,
          attempt.grade || "Grade pending",
        ].join(" · ");
      }
    } else if (option)
      item.group = names[option.factor] ?? "Supporting documents";
    else if (target.startsWith("school:") || target === "transcripts")
      item.group = "College transcripts";
    else item.group = file?.folder ?? "Supporting documents";
    const kind = file?.row.target.kind;
    const reading = file?.row.file?.reading;
    const matched = checks.find(
      (c) =>
        c.key === option?.id &&
        c.status === "found" &&
        c.document === file?.row.file?.name &&
        c.uploadedAt === file?.row.file?.uploadedAt,
    );
    if (kind === "supplemental") {
      if (
        item.group === "High school completion" &&
        reading?.completion &&
        !reading.completion.title
      )
        item.status = "College review";
      const course =
        option?.factor === "points-courses" ||
        reading?.completion ||
        reading?.certificates?.length;
      // File type, document title and self-reported provider alone are never verification.
      if (
        item.status === "Satisfied" &&
        (course ||
          !matched ||
          option?.credit !== "matched" ||
          !reading?.clues?.some((c) => c.kind === option.clue))
      )
        item.status = "College review";
      if (item.status === "College review" && option?.credit !== "hours")
        item.detail = "The college must verify this evidence.";
    }
    if (
      item.status === "Satisfied" &&
      (!file || (option && !matched && kind === "school"))
    )
      item.status = "College review";
    if (
      item.status === "Satisfied" &&
      item.group === "College transcripts" &&
      (!reading?.record ||
        reading.record.kind === "schedule" ||
        !(
          reading.record.courses?.length ||
          reading.record.total ||
          reading.record.awards?.length
        ))
    )
      item.status = "College review";
    if (target === "teas" && assessment?.exam)
      item.caption = assessment.exam.score + "% · " + assessment.exam.date;
    if (item.detail === "Included on district transcript")
      item.caption = item.detail;
    if (option?.credit === "hours" && answer?.hours)
      item.caption = answer.hours + " hours reported";
    if (
      item.status === "Needs attention" &&
      !item.caption &&
      item.detail &&
      !item.detail.includes(" · ")
    )
      item.caption = item.detail;
    if (
      option?.factor === "points-courses" &&
      kind === "school" &&
      item.status === "Satisfied"
    ) {
      const basis = assessment?.results
        .find((f) => f.row.key === "points-courses")
        ?.trace?.find(
          (t) =>
            t.usage === "basis" &&
            t.fileIndex === item.source &&
            t.detail.split(" · ").includes(option.band),
        );
      if (!basis) item.status = "College review";
      else {
        item.page = basis.page;
        item.search = basis.search;
        item.caption = basis.label;
      }
    }
  }
  const totals = estimatePackage({
    assessment,
    guide,
    selected,
    requirements,
    items,
    answer,
    files,
    options,
    volunteer,
    estimates,
    band,
    tally,
  });
  if (totals.scores.some((r) => r.needsBandReview)) {
    for (const item of items)
      if (
        item.group === "Science coursework" &&
        item.source !== undefined &&
        item.status !== "Needs attention"
      ) {
        item.displayStatus = "College review";
      }
  }
  return {
    plan,
    files,
    items,
    tasks,
    student,
    revision,
    criteriaKnown,
    ...totals,
  };
}

export function groupsFor(bundle) {
  const order = [
    "College transcripts",
    "TEAS exam",
    "High school completion",
    "Science coursework",
    "Other coursework",
    "Supplemental courses",
    "Degrees and credentials",
    "Volunteer experience",
    "Military service",
    "Life experiences",
    "Language proficiency",
    "Residence",
    "Supporting documents",
  ];
  const groups = new Map();
  for (const item of bundle.items) {
    if (!item.group) continue;
    const items = groups.get(item.group) ?? [];
    items.push(item);
    groups.set(item.group, items);
  }
  return Array.from(groups).sort(
    ([a], [b]) =>
      (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) -
      (order.indexOf(b) < 0 ? 99 : order.indexOf(b)),
  );
}
