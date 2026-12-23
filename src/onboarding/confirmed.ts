import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { generic } from "../../convex/intake";
export function confirmedRecords(
  profile: FunctionReturnType<typeof api.onboarding.get>,
) {
  const files = profile.documents.flatMap((row) => {
    const { target, file } = row;
    return file?.confirmedAt && file.reading
      ? [
          {
            reading: file.reading,
            requirement: "requirement" in row ? row.requirement : undefined,
            confirmedAt: file.confirmedAt,
            label: target.kind === "supplemental" ? target.label : undefined,
          },
        ]
      : [];
  });
  const choices =
    profile.draft.responses?.find((r) => r.program === generic)?.choices ?? [];
  return { files, choices };
}
