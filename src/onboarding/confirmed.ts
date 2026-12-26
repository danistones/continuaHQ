import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { generic } from "../../convex/intake.ts";
export function confirmedRecords(
  profile: FunctionReturnType<typeof api.onboarding.get>,
  program: string = generic,
) {
  const answers = profile.draft.responses?.find((r) => r.program === program);
  const files = profile.documents.flatMap((row) => {
    const { target, file } = row;
    return file?.checkedKind && file.reading
      ? [
          {
            reading: file.reading,
            name: file.name,
            target,
            nameMatch: file.nameMatch,
            // Only include an external match for the selected source and exact current PDF.
            externalCourses:
              target.kind === "supplemental"
                ? profile.checks.flatMap((c) =>
                    c.program === program &&
                    c.status === "found" &&
                    c.document === file.name &&
                    c.uploadedAt === file.uploadedAt &&
                    answers?.sources?.some(
                      (s) => s.choice === c.key && s.via === "external",
                    )
                      ? [c.title]
                      : [],
                  )
                : [],
            requirement: "requirement" in row ? row.requirement : undefined,
            uploadedAt: file.uploadedAt,
            confirmedAt: file.confirmedAt,
            label: target.kind === "supplemental" ? target.label : undefined,
          },
        ]
      : [];
  });
  const choices = answers?.choices ?? [];
  return { files, choices };
}
