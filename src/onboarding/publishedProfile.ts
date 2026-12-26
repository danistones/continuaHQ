import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import {
  generic,
  lbccId,
  offerings,
  type ProgramRules,
} from "../../convex/intake.ts";
import { guideCriteria } from "../../convex/poolModel.ts";
import { guideRequirements } from "../../convex/programPolicy.ts";
import { pilotSlug } from "../guideRoutes.ts";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type Guide = FunctionReturnType<typeof api.guides.get>;

// Older onboarding responses have a single, pilot-only evidence index and
// versioned staff rules without guide metadata. New responses own that mapping.
export function needsPilotGuide(profile?: Profile) {
  return (
    !!profile &&
    !profile.evidenceByProgram &&
    profile.draft.schools.includes(lbccId)
  );
}

export function publishedProfile(
  profile?: Profile,
  guide?: Guide,
): Profile | undefined {
  if (!profile || profile.evidenceByProgram) return profile;
  if (needsPilotGuide(profile) && guide === undefined) return undefined;
  const plans = offerings(profile.draft.schools);
  const programRules: ProgramRules = profile.programRules.map((r) => ({
    ...r,
    name: r.name ?? plans.find((p) => p.id === r.id)?.name ?? r.id,
    method: r.method ?? (r.criteria.length ? "unconfirmed" : "gpa"),
  }));
  const path = guide?.program.paths[0];
  const previous = programRules.find((rule) => rule.id === generic);
  if (
    guide &&
    path &&
    needsPilotGuide(profile) &&
    guide.program.schoolCode + ":" + path.code === generic &&
    guide.guidance.scoring &&
    path.digest &&
    Number(/-rules-(\d+)(?:-|$)/.exec(path.digest)?.[1] ?? 0) ===
      (previous?.revision ?? 0)
  ) {
    const selection = path.entries.find(
      (e) => e.value.kind === "selection",
    )?.value;
    const window = path.entries.find((e) => e.value.kind === "window")?.value;
    if (
      selection?.kind === "selection" &&
      (selection.method === "points" || selection.method === "hybrid")
    ) {
      const release = {
        id: generic,
        name: path.name,
        revision: previous?.revision ?? 0,
        method: selection.method,
        guideSlug: pilotSlug,
        calculation: guide.guidance.calculation,
        digest: path.digest,
        criteria: previous?.criteria ?? guideCriteria(path.entries),
        requirements: previous?.requirements ?? guideRequirements(path.entries),
        ...(window?.kind === "window"
          ? {
              window: {
                name: path.cohort ?? "",
                opens: window.opensOn,
                closes: window.closesOn,
              },
            }
          : {}),
      };
      if (previous) Object.assign(previous, release);
      else programRules.push(release);
    }
  }
  const evidenceByProgram = programRules.map(({ id }) => ({
    id,
    providers: id === generic ? profile.providers : [],
    courseIndex: id === generic ? profile.courseIndex : [],
    awardScope: id === generic ? profile.awardScope : undefined,
  }));
  return { ...profile, programRules, evidenceByProgram };
}
