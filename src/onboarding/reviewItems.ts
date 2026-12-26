import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { evidenceDocuments } from "../../convex/evidence.ts";
import type { Plan } from "../../convex/intake.ts";
import { tally } from "../../program-review/model.ts";
import type { ComparisonResult } from "../../program-review/record.ts";
import { reviewEstimate } from "./reviewEstimate.ts";
import { confirmedRecords } from "./confirmed.ts";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type Check = Profile["checks"][number];
type ReviewItem = {
  check: Pick<Check, "key" | "title" | "detail">;
  key: string;
  note?: string;
  references: { index: number; label: string; name: string; page?: number }[];
};

// Attach points once per criterion. A single PDF can support several choices,
// but a linked file alone never contributes to the documented subtotal.
export function reviewItems(
  profile: Profile,
  plan: Plan,
  checks: Check[],
  result?: ComparisonResult | null,
) {
  const answers = profile.draft.responses?.find((r) => r.program === plan.id);
  const options = plan.questions.flatMap((q) => q.options);
  const rules = profile.programRules.find((r) => r.id === plan.id);
  const records = confirmedRecords(profile, plan.id);
  // File indexes refer to the same checked uploads used by compareSaved.
  const files = records.files.filter((f) => f.uploadedAt || f.confirmedAt);
  const items: ReviewItem[] = [];
  // A transfer can contribute to two GPAs. Show each pending decision once,
  // preferring the more specific science breakdown when both reference it.
  const gpas = ["points-science", "points-overall"].map((key) =>
    result?.results.find((f) => f.row.key === key),
  );
  for (const m of result?.matches ?? []) {
    const a = m.attempt;
    if (m.status !== "review" || !a?.grade || a.fileIndex === undefined)
      continue;
    const file = files[a.fileIndex];
    if (!file || file.target.kind !== "school") continue;
    const factor = gpas.find((f) =>
      f?.trace?.some((t) => t.reviewKey === m.row.key),
    );
    items.push({
      key: factor?.row.key ?? "course-review",
      check: {
        key: m.row.key,
        title: a.code + " (" + a.campus + ")",
        detail: m.detail,
      },
      note:
        m.reason === "Transfer & lab"
          ? "Confirm transfer credit and in-person lab"
          : m.reason === "Lab evidence"
            ? "Confirm in-person lab"
            : m.reason,
      references: [
        {
          index: a.fileIndex,
          label: "College transcript",
          name: file.name,
          page: a.page,
        },
      ],
    });
  }
  for (const check of checks) {
    if (check.program !== plan.id) continue;
    const option = options.find((o) => o.id === check.key);
    const source = answers?.sources?.find((s) => s.choice === check.key);
    const rows = option
      ? evidenceDocuments([plan], profile.documents, plan.id, option, source)
      : [];
    const references = rows
      .flatMap(({ file, target }) => {
        if (!file) return [];
        const exact =
          check.document === file.name && check.uploadedAt === file.uploadedAt;
        // Only a cited transcript is evidence of an award.
        if (target.kind === "school" && !source && !exact) return [];
        const index = files.findIndex((f) => f.target === target);
        const label =
          target.kind === "school"
            ? "College transcript"
            : target.kind === "supplemental"
              ? target.label.split(" · ").at(-1)!
              : "TEAS report";
        return [
          {
            index,
            label,
            name: file.name,
            page: exact ? check.page : undefined,
          },
        ];
      })
      .sort((a, b) => Number(!!b.page) - Number(!!a.page));
    if (option) items.push({ check, references, key: option.factor });
  }
  const linked = items.filter(
    (i) =>
      i.references.some((r) => r.index >= 0) &&
      records.choices.includes(i.check.key),
  );
  const score =
    result &&
    reviewEstimate(
      result,
      linked.map((i) => i.check.key),
    );
  const keys = [...new Set(items.map((i) => i.key))];
  return keys.map((key) => {
    const rows = items.filter((i) => i.key === key);
    const rule = rules?.criteria.find((c) => c.sourceKey === key);
    const factor = result?.results.find((f) => f.row.key === key);
    const estimate = score?.rows.find((r) => r.key === key);
    const attached = linked.filter((i) => i.key === key);
    const basis = rows.filter((i) =>
      factor?.trace?.some(
        (t) =>
          t.usage === "basis" &&
          i.references.some((r) => r.index === t.fileIndex) &&
          (i.note
            ? t.reviewKey === i.check.key
            : key !== "points-degree" || t.label === i.check.detail),
      ),
    );
    // Don't attribute a different subject from the same transcript to a
    // pending course, or an already credited option to a different claim.
    const included =
      !estimate?.scored || !basis.length
        ? undefined
        : factor?.countedBands
          ? tally(
              factor.row.value,
              factor.countedBands.filter((index) =>
                basis.some(
                  (i) =>
                    options.find((o) => o.id === i.check.key)?.band ===
                    factor.row.value.bands[index].label,
                ),
              ),
            ) || undefined
          : estimate.documented;
    const possible = estimate ? estimate.projected - estimate.documented : 0;
    const maximum = factor?.row.value.max;
    const hours = key === "points-hours";
    const ceiling =
      hours && !estimate?.scored && attached.length && estimate
        ? maximum
        : undefined;
    return {
      key,
      rows,
      included: included ?? 0,
      scored: included !== undefined,
      possible,
      ceiling,
      title:
        estimate?.title ??
        rule?.title ??
        (key === "course-review" ? "Course eligibility" : "Other requirements"),
      available: !!estimate,
      atLimit:
        !!attached.length &&
        !!maximum &&
        estimate?.documented === maximum &&
        !included,
      hours: hours && included !== undefined ? factor?.summary : undefined,
    };
  });
}
