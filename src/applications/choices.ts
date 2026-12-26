import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { selectedSchools } from "../../convex/adnSchools.ts";
import { selectedPlans } from "../../convex/intake.ts";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type List = FunctionReturnType<typeof api.applications.list>;

export function applicationChoices(
  profile: Pick<Profile, "draft" | "programRules">,
  list: List | undefined,
  selected: Record<string, string>,
  formatDay: (day: string) => string,
) {
  const plans = selectedPlans(profile.draft, profile.programRules);
  const schools = selectedSchools(profile.draft.schools);
  const unassigned = schools.filter(
    (s) => !plans.some((p) => p.id.startsWith(s.id + ":")),
  );
  const programs = plans.map((plan) => {
    const target =
      profile.draft.cohorts?.find((c) => c.program === plan.id)?.name ??
      plan.cohort;
    const terms = (list?.terms ?? []).filter((t) => t.pathway === plan.id);
    const sent = list?.submitted.filter((r) => r.pathway === plan.id) ?? [];
    const choice = terms.find((t) => t.cohortId === selected[plan.id]);
    const term =
      choice ??
      terms.find((t) => t.name === target) ??
      terms.find((t) => t.step !== null && t.period !== "Closed") ??
      terms.find((t) => t.period === "Open") ??
      terms.find((t) => t.period === "Upcoming") ??
      terms.at(-1);
    // Don't silently retarget a student to the next intake when a saved one disappears.
    const needsChoice =
      !!target && !!term && !choice && !terms.some((t) => t.name === target);
    return {
      plan,
      target,
      terms,
      term: needsChoice ? undefined : term,
      sent,
      needsChoice,
    };
  });
  const ready = programs.filter((p) => p.term?.period === "Open");
  const upcoming = programs
    .flatMap((p) => (p.term?.period === "Upcoming" ? [p.term.opens] : []))
    .sort();
  const closed = programs
    .flatMap((p) => (p.term?.period === "Closed" ? [p.term.closes] : []))
    .sort()
    .at(-1);

  function availability() {
    if (!list) return "Checking application dates…";
    if (ready.length) return "";
    if (!schools.length) return "Add a college and choose a program first.";
    if (!plans.length) return "Choose a pathway for your college first.";
    if (upcoming.length)
      return (
        "Applications open " +
        formatDay(upcoming[0]) +
        ". You can prepare a draft now."
      );
    if (programs.some((p) => p.needsChoice))
      return "Choose another cohort to start an application.";
    if (
      programs.every(
        (p) =>
          p.sent.length &&
          !p.terms.length &&
          (!p.target || p.sent.some((s) => s.cohort === p.target)),
      )
    )
      return "You’ve already applied to your selected programs.";
    if (closed)
      return "The application window closed " + formatDay(closed) + ".";
    return "Your programs haven’t published an application window in Continua yet.";
  }
  return { schools, unassigned, programs, ready, reason: availability() };
}
