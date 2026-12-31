import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { portal } from "../authTarget";
import { recordDestination } from "../guideRoutes";
import { SessionPending } from "../auth/SessionPending";
import { generic } from "../../convex/intake";
import { confirmedRecords } from "./confirmed";
import { Button } from "../ui";
const Comparison = lazy(() => import("./SavedComparison"));

export default function CompareRoute() {
  const profile = useQuery(api.onboarding.get, { version: 2 });
  const reopen = useMutation(api.onboarding.openDocuments);
  const moving = useRef(false);
  const [failed, fail] = useState(false);
  const confirmed = profile && confirmedRecords(profile);
  const hasRecord = !!confirmed?.files.some(
    (f) => f.reading.record || f.reading.clues.length,
  );
  const open = async (replace: boolean) => {
    if (!profile || moving.current) return;
    moving.current = true;
    const target = recordDestination(
      profile.step,
      false,
      portal === "student",
    )!;
    try {
      if (profile.step === "review")
        await reopen({ revision: profile.revision });
      if (replace) location.replace(target);
      else location.assign(target);
    } catch {
      moving.current = false;
      fail(true);
    }
  };
  useEffect(() => {
    if (profile && !hasRecord && !failed) void open(true);
  }, [profile, hasRecord, failed]);
  if (failed)
    return (
      <main className="student-setup">
        <p role="alert">
          Your setup changed. Resume it to check your documents.
        </p>
        <Button
          onClick={() =>
            location.replace(portal === "student" ? "/home" : "/student/home")
          }
        >
          Resume setup
        </Button>
      </main>
    );
  if (!confirmed || !hasRecord) return <SessionPending />;
  return (
    <Suspense fallback={<SessionPending />}>
      <Comparison
        {...confirmed}
        cohort={profile.programRules.find((r) => r.id === generic)?.cohort}
        digest={profile?.programRules.find((r) => r.id === generic)?.digest}
        open={() => void open(false)}
      />
    </Suspense>
  );
}
