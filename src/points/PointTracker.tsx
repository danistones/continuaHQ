import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { generic, selectedPlans } from "../../convex/intake";
import { pilotSlug } from "../guideRoutes";
import { confirmedRecords } from "../onboarding/confirmed";
import { useGuide } from "../../program-review/useGuide";
import { PointPage, PointsWorkspace } from "./PointsWorkspace";

type Profile = FunctionReturnType<typeof api.onboarding.get>;

export default function PointTracker({
  profile,
  home,
  documents,
}: {
  profile: Profile;
  home: () => void;
  documents: () => void;
}) {
  return (
    <PointPage plans={selectedPlans(profile.draft)} home={home}>
      {(plan) =>
        plan.id === generic ? (
          <StudentEstimate profile={profile} documents={documents} />
        ) : (
          <p className="pt-empty">
            {plan.method === "lottery"
              ? "This program uses a lottery. There are no points to track."
              : "A verified scoring guide isn’t available for this pathway yet."}
          </p>
        )
      }
    </PointPage>
  );
}
function StudentEstimate({
  profile,
  documents,
}: {
  profile: Profile;
  documents: () => void;
}) {
  const { guide, error } = useGuide(pilotSlug);
  const preview = useAction(api.transcripts.preview);
  if (!guide)
    return (
      <p role="status" className="pt-empty">
        {error
          ? "Scoring guide unavailable. Try again later."
          : "Loading the scoring guide…"}
      </p>
    );
  const { files, choices } = confirmedRecords(profile);
  return (
    <PointsWorkspace
      guide={guide}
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
