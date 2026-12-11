import { Suspense } from "react";
import { ProgramShell } from "@/components/programs/program-shell";
import { ProgramCompareView } from "@/components/programs/program-compare";
import { CompareScreen } from "./compare-screen";

export default function ComparePage() {
  return (
    <ProgramShell
      title="Compare programs"
      description="Compare two or three published programs. Missing exams, grades, and dates stay unknown."
    >
      <Suspense fallback={<ProgramCompareView state="loading" />}>
        <CompareScreen />
      </Suspense>
    </ProgramShell>
  );
}
