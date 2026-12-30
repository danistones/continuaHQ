// Durations are reading time after the server confirms the save.
// These stages summarize saved data. No additional writes or estimated progress.
export const arrivalSteps = [
  { id: "profile", ms: 1900, icon: "UserCheckBulk" },
  { id: "programs", ms: 2100, icon: "BuildingBankBulk" },
  { id: "tasks", ms: 2100, icon: "ClipboardBulk" },
  { id: "welcome", ms: 2400, icon: "check" },
];
export const exitMs = 480;

export function arrivalCopy({ name, files, programs, tasks }) {
  const only = programs.length === 1 ? programs[0] : null;
  const schoolCount = new Set(programs.map((program) => program.college)).size;
  return {
    profile: [
      "Profile saved",
      files
        ? files +
          (files === 1
            ? " document linked to your profile."
            : " documents linked to your profile.")
        : "You can update your details in the portal.",
    ],
    programs: [
      only ? "Your program" : "Your programs",
      only
        ? [only.college, only.name, only.cohort].filter(Boolean).join(" · ")
        : programs.length
          ? programs.length +
            " pathways across " +
            schoolCount +
            (schoolCount === 1 ? " college." : " colleges.")
          : "You can choose a program in your portal.",
    ],
    tasks: [
      "Your next steps",
      tasks === 0
        ? "You have no open document tasks."
        : tasks === 1
          ? "You have one task to complete before you apply."
          : "You have " + tasks + " tasks to complete before you apply.",
    ],
    welcome: [
      "Onboarding complete",
      "Your student portal is ready" +
        (name && name.length <= 30 ? ", " + name : "") +
        ".",
    ],
  };
}

export function arrivalState(finish, key, step) {
  const visible =
    !!finish && finish.key === key && (step === "review" || step === "home");
  // A mutation can resolve either side of the reactive profile update.
  return { visible, ready: visible && step === "home" && finish.done === true };
}

// Count time spent looking at the sequence. Returning to a background tab
// should not skip straight to the portal or replay a frame.
export function visibleTimer(ms, advance, view = document, clock = window) {
  let remaining = ms,
    timer,
    start;
  function update() {
    if (timer !== undefined) {
      clock.clearTimeout(timer);
      remaining = Math.max(0, remaining - (clock.performance.now() - start));
      timer = undefined;
    }
    if (!view.hidden) {
      start = clock.performance.now();
      timer = clock.setTimeout(() => {
        cancel();
        advance();
      }, remaining);
    }
  }
  function cancel() {
    clock.clearTimeout(timer);
    view.removeEventListener("visibilitychange", update);
  }
  view.addEventListener("visibilitychange", update);
  update();
  return cancel;
}
