import type { CourseRecord, CycleRecord, ReminderDraft } from "./types";

export function reminderDrafts(input: {
  userKey: string;
  planKey: string;
  courses: CourseRecord[];
  cycle: CycleRecord | null;
  pinnedVersionKey: string | null;
  publishedVersionKey: string | null;
}): ReminderDraft[] {
  const drafts: ReminderDraft[] = [];

  for (const course of input.courses) {
    if (course.status === "in_progress" && !course.grade) {
      drafts.push({
        kind: "grade",
        dedupeKey: `${input.userKey}:${input.planKey}:grade:${course.id}`,
        title: `Add the grade for ${course.code}`,
        body: `${course.title} is in progress and has no grade yet. A missing grade stays unknown.`,
        dueOn: null,
      });
    }
  }

  if (input.cycle) {
    drafts.push({
      kind: "deadline",
      dedupeKey: `${input.userKey}:${input.planKey}:deadline:${input.cycle.id}`,
      title: input.cycle.closesOn
        ? `${input.cycle.label} closes on ${input.cycle.closesOn}`
        : `${input.cycle.label} closing date is unknown`,
      body: input.cycle.closesOn
        ? `The published closing date is ${input.cycle.closesOn}${input.cycle.timeZone ? ` (${input.cycle.timeZone})` : ""}.`
        : "The closing date is unknown and stays unknown. No date was invented.",
      dueOn: input.cycle.closesOn,
    });
  }

  if (
    input.pinnedVersionKey &&
    input.publishedVersionKey &&
    input.pinnedVersionKey !== input.publishedVersionKey
  ) {
    drafts.push({
      kind: "policy",
      dedupeKey: `${input.userKey}:${input.planKey}:policy:${input.pinnedVersionKey}:${input.publishedVersionKey}`,
      title: "A newer policy version is published",
      body: `This evaluation stays pinned to ${input.pinnedVersionKey}. The published version is ${input.publishedVersionKey}.`,
      dueOn: null,
    });
  } else if (input.pinnedVersionKey) {
    drafts.push({
      kind: "policy",
      dedupeKey: `${input.userKey}:${input.planKey}:policy:${input.pinnedVersionKey}`,
      title: "Policy version stays pinned",
      body: `This evaluation is pinned to policy version ${input.pinnedVersionKey}.`,
      dueOn: null,
    });
  }

  return drafts;
}

/** Keep the first reminder for each dedupe key. */
export function dedupeReminders(drafts: ReminderDraft[], existingKeys: string[] = []): ReminderDraft[] {
  const seen = new Set(existingKeys);
  const next: ReminderDraft[] = [];
  for (const draft of drafts) {
    if (seen.has(draft.dedupeKey)) continue;
    seen.add(draft.dedupeKey);
    next.push(draft);
  }
  return next;
}
