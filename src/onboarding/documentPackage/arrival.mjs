// Each beat brings in two people. The final screen waits for the student.
export const arrivalSteps = [
  { id: "profile", ms: 1800 },
  { id: "programs", ms: 1800 },
  { id: "tasks", ms: 1800 },
  { id: "welcome" },
];
export const exitMs = 480;

function programCopy(programs) {
  if (!programs.length)
    return ["Choose a program", "Add a college and pathway in your portal."];
  if (programs.length === 1) {
    const { college, name, cohort } = programs[0];
    const short = name && name.length <= 14;
    return [
      short ? "You chose " + name : "Program saved",
      [college, !short && name, cohort].filter(Boolean).join(" · "),
    ];
  }
  const schools = [...new Set(programs.map((program) => program.college))];
  const list = schools.join(" · ");
  return [
    "You chose " + programs.length + " programs",
    list.length <= 52
      ? list
      : "Review your choices across " +
        schools.length +
        " colleges in your portal.",
  ];
}

// A brief recap shouldn't expose filenames, grades or detailed record checks.
function taskCopy(count, task, hasProgram) {
  if (!count) {
    return [
      "No open tasks",
      hasProgram
        ? "Check application dates in your portal."
        : "Choose a program to see what you’ll need.",
    ];
  }
  if (count > 1) {
    return [
      count + " tasks before you apply",
      "Review them under Tasks in your portal.",
    ];
  }
  let action = "See what to complete under Tasks in your portal.";
  const target = task?.target ?? "";
  if (target === "teas" && task.action === "Upload your ATI TEAS score report.")
    action = task.action;
  else if (target.startsWith("teas"))
    action = "Review your ATI TEAS report in Documents.";
  else if (target === "coverage")
    action = "Confirm you’ve included every college transcript.";
  else if (target === "transcripts")
    action = "Add your college transcripts in Documents.";
  else if (target.startsWith("transfer:"))
    action = "Check whether you need another transcript.";
  else if (
    target.startsWith("school:") &&
    task.action?.startsWith("Upload an updated transcript")
  )
    action = "Upload a new transcript when final grades post.";
  else if (target.startsWith("school:"))
    action =
      task.action === "Upload your transcript."
        ? "Upload your missing college transcript."
        : "Check your transcript under Tasks in the portal.";
  else if (target === "overlap")
    action = "Check your records for duplicate entries.";
  return ["1 task before you apply", action];
}

export function arrivalCopy({ name, files, programs, tasks, nextTask }) {
  const first = name?.trim();
  return {
    profile: [
      "We saved your profile",
      files
        ? files +
          (files === 1 ? " document is on file." : " documents are on file.")
        : "You can edit your details in the portal.",
    ],
    programs: programCopy(programs),
    tasks: taskCopy(tasks, nextTask, programs.length > 0),
    welcome: [
      first && first.length <= 22
        ? "Welcome, " + first + "!"
        : "Welcome to Continua!",
      "Your student account is active.",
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
