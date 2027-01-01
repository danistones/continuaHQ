import { GridPending } from "../auth/SessionPending";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { selectedPlans } from "../../convex/intake";
import { confirmedRecords } from "../onboarding/confirmed";
import { usePlanGuide } from "../../program-review/useGuide";
import { PointPage, PointsWorkspace } from "./PointsWorkspace";

type Profile = FunctionReturnType<typeof api.onboarding.get>;

export default function PointTracker({
  profile,
  initialPlan,
  initialCriterion,
  home,
  documents,
}: {
  profile: Profile;
  initialPlan?: string;
  initialCriterion?: string;
  home: () => void;
  documents: () => void;
}) {
  return (
    <PointPage
      initialPlan={initialPlan}
      plans={selectedPlans(profile.draft, profile.programRules)}
      home={home}
    >
      {(plan) =>
        plan.guideSlug ? (
          <StudentEstimate
            profile={profile}
            documents={documents}
            program={plan.id}
            initialCriterion={
              plan.id === initialPlan ? initialCriterion : undefined
            }
            slug={plan.guideSlug}
            digest={plan.digest}
            cohort={plan.cohort}
          />
        ) : (
          <p className="pt-empty">
            {plan.method === "lottery"
              ? "This program uses a lottery. There are no points to track."
              : plan.method === "gpa"
                ? "This pathway uses GPA groups. It has no point total."
                : "A verified scoring guide isn’t available for this pathway yet."}
          </p>
        )
      }
    </PointPage>
  );
}
function StudentEstimate({
  profile,
  program,
  initialCriterion,
  slug,
  digest,
  cohort,
  documents,
}: {
  profile: Profile;
  program: string;
  initialCriterion?: string;
  slug: string;
  digest?: string;
  cohort?: string;
  documents: () => void;
}) {
  const { guide, error } = usePlanGuide(program, slug, digest, cohort);
  const preview = useAction(api.transcripts.preview);
  if (!guide && !error)
    return <GridPending label="Loading the scoring guide" />;
  if (!guide)
    return (
      <p role="status" className="pt-empty">
        Scoring guide unavailable. Try again later.
      </p>
    );
  const { files, choices } = confirmedRecords(profile, program);
  return (
    <PointsWorkspace
      guide={guide}
      initialCriterion={initialCriterion}
      files={files}
      choices={choices}
      documents={documents}
      loadFile={(index) =>
        preview({
          target: files[index].target,
          uploadedAt: files[index].uploadedAt,
        })
      }
    />
  );
}
