"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { EducationPlan } from "@/components/planning/EducationPlan";
import type { PlanScreenState, PlanView } from "@/components/planning/contract";

export function PlanScreen() {
  const prepare = useMutation(api.educationPlan.prepare);
  const loadRecord = useMutation(api.educationPlan.loadSyntheticRecord);
  const selectCycle = useMutation(api.educationPlan.selectCycle);
  const generate = useMutation(api.educationPlan.generate);
  const accept = useMutation(api.educationPlan.accept);
  const dismiss = useMutation(api.educationPlan.dismissReminder);
  const workspace = useQuery(api.educationPlan.workspace);
  const [boot, setBoot] = useState<"idle" | "ready" | "error">("idle");
  const [message, setMessage] = useState<string>();
  const [actionError, setActionError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    prepare({})
      .then((result) => {
        if (cancelled) return;
        if (result.status === "ready") setBoot("ready");
        else setBoot("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setMessage("The education plan could not be prepared.");
          setBoot("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [prepare]);

  if (boot === "error" || actionError) {
    return (
      <EducationPlan
        state="error"
        message={actionError ?? message}
        actions={{
          onRetry: async () => {
            setActionError(undefined);
            setBoot("idle");
            try {
              await prepare({});
              setBoot("ready");
            } catch {
              setBoot("error");
            }
          },
        }}
      />
    );
  }

  if (boot === "idle" || workspace === undefined) {
    return <EducationPlan state="loading" />;
  }

  if (workspace.status === "permission-denied" || workspace.status === "unauthenticated") {
    return <EducationPlan state="permission-denied" />;
  }
  if (workspace.status === "incomplete") {
    return <EducationPlan state="incomplete" />;
  }
  if (workspace.status !== "ready") {
    return <EducationPlan state="error" message="The education plan returned an unexpected state." />;
  }

  const cycles = workspace.cycles ?? [];
  const terms = workspace.terms ?? [];
  const reminders = workspace.reminders ?? [];
  const courses = workspace.courses ?? [];

  const view: PlanView = {
    displayName: workspace.displayName ?? "",
    planStatus: workspace.planStatus ?? "empty",
    hasCourses: workspace.hasCourses ?? false,
    selectedCycleId: workspace.selectedCycleId ?? null,
    cycles: cycles.map((cycle) => ({ ...cycle, id: cycle.id })),
    terms,
    assumptions: workspace.assumptions ?? [],
    plannerNote: workspace.plannerNote ?? "",
    plannerSource: workspace.plannerSource ?? "deterministic",
    pinnedVersionKey: workspace.pinnedVersionKey ?? null,
    pinnedVersionTitle: workspace.pinnedVersionTitle ?? null,
    evaluation: workspace.evaluation ?? null,
    reminders: reminders.map((reminder) => ({ ...reminder, id: reminder.id })),
    courses: courses.map((course) => ({ ...course, id: course.id })),
  };

  let state: PlanScreenState = "success";
  if (!view.hasCourses && terms.length === 0) state = "empty";
  else if (!view.selectedCycleId) state = "incomplete";
  else if (terms.length === 0 && view.planStatus === "empty") state = "incomplete";

  return (
    <EducationPlan
      state={state}
      view={view}
      actions={{
        onLoadRecord: async () => {
          const result = await loadRecord({});
          if ("message" in result && typeof result.message === "string") setActionError(result.message);
        },
        onSelectCycle: async (cycleId) => {
          const result = await selectCycle({ cycleId: cycleId as (typeof cycles)[number]["id"] });
          if ("message" in result && typeof result.message === "string") setActionError(result.message);
        },
        onGenerate: async () => {
          const result = await generate({ simulated: true });
          if ("message" in result && typeof result.message === "string") setActionError(result.message);
        },
        onAccept: async () => {
          const result = await accept({});
          if ("message" in result && typeof result.message === "string") setActionError(result.message);
        },
        onDismissReminder: async (reminderId) => {
          await dismiss({ reminderId: reminderId as (typeof reminders)[number]["id"] });
        },
      }}
    />
  );
}
