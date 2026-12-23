import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { generic } from "../../convex/intake";
export function confirmedRecords(
  profile: FunctionReturnType<typeof api.onboarding.get>,
) {
  const files = profile.documents.flatMap(({ target, file }) =>
    file?.confirmedAt && file.reading
      ? [
          {
            reading: file.reading,
            confirmedAt: file.confirmedAt,
            label: target.kind === "supplemental" ? target.label : undefined,
          },
        ]
      : [],
  );
  const choices =
    profile.draft.responses?.find((r) => r.program === generic)?.choices ?? [];
  return { files, choices };
}
