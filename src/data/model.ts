export const courses = [
  "Human Anatomy",
  "Human Physiology",
  "Microbiology",
  "English Composition",
  "General Psychology",
];
export const codes = ["ANAT 1", "PHYS 1", "MICRO 20", "ENGL 1A", "PSYC 1"];
export const docNames = ["College transcript", "TEAS score report"];
export const schools = [
  "Harbor Valley College",
  "Pacific Grove College",
  "Summit Community College",
];
export const statuses = [
  "In progress",
  "Submitted",
  "Under review",
  "Changes requested",
  "Admitted",
  "Waitlisted",
  "Not admitted",
] as const;
export type Status = (typeof statuses)[number];
export type FileState =
  | "Missing"
  | "Attached"
  | "Pending review"
  | "Approved"
  | "Replace";
export type Doc = { status: FileState; version: number; reason: string };
export type Event = { title: string; at: number; detail: string };
export type Applicant = {
  id: string;
  name: string;
  contact: string;
  college: string;
  gpa: string;
  grades: string[];
  docs: Doc[];
  required: number;
  score: number;
  status: Status;
  history: Event[];
  read: number;
};
export type Program = {
  seats: number;
  open: boolean;
  psychology: boolean;
  deadline: string;
  review: string;
  decision: string;
};
export type Task = { id: string; title: string; due: string; done: boolean };
export type DB = { program: Program; records: Applicant[]; tasks: Task[] };
export type Action =
  | { type: "profile"; contact: string }
  | { type: "academic"; college: string; gpa: string }
  | { type: "grade"; index: number; grade: string }
  | { type: "attach"; index: number }
  | { type: "remove"; index: number }
  | { type: "submit"; confirmed: boolean }
  | { type: "start"; id: string }
  | {
      type: "review";
      id: string;
      index: number;
      approve: boolean;
      reason: string;
    }
  | { type: "decision"; id: string; status: Status }
  | { type: "read" }
  | { type: "program"; config: Program }
  | { type: "task"; title: string; due: string }
  | { type: "toggleTask"; id: string }
  | { type: "deleteTask"; id: string }
  | { type: "reset" };
export const isDraft = (r: Applicant) => r.status === "In progress";
export const isReturned = (r: Applicant) => r.status === "Changes requested";
export const required = (r: Applicant, p: Program) =>
  isDraft(r) ? (p.psychology ? 5 : 4) : r.required;
export const passed = (g: string) => ["A", "B", "C"].includes(g);
export const countCourses = (r: Applicant, p: Program) =>
  r.grades.slice(0, required(r, p)).filter(passed).length;
export const countFiles = (r: Applicant) =>
  r.docs.filter((d) => !["Missing", "Replace"].includes(d.status)).length;
export const ready = (r: Applicant, p: Program) =>
  countCourses(r, p) === required(r, p) && countFiles(r) === docNames.length;
export const fileName = (
  r: Applicant,
  i: number,
  version = r.docs[i].version,
) => (i ? "TEAS" : "Transcript") + "_" + r.id + "_v" + version + ".pdf";

export function seed(): DB {
  const now = Date.now();
  const records: Applicant[] = [
    "Maya Chen",
    "Jordan Brooks",
    "Aria Patel",
    "Elliot Reyes",
    "Samira Cole",
    "Morgan Bell",
    "Avery Hart",
  ].map((name, i) => {
    const status: Status = (
      [
        "In progress",
        "Submitted",
        "Under review",
        "Submitted",
        "Under review",
        "Admitted",
        "Waitlisted",
      ] as const
    )[i];
    const final = i >= 5;
    const at = now - (i + 1) * 86400000;
    const history = [
      {
        title: "Application started",
        at: at - 3 * 86400000,
        detail: "Fall 2027 · Associate Degree in Nursing",
      },
      {
        title: "Academic history saved",
        at: at - 86400000,
        detail: schools[i % 3],
      },
      {
        title: "College transcript attached",
        at,
        detail: "A sample transcript was added to the application.",
      },
    ];
    if (i)
      history.push({
        title: "Application submitted",
        at: at + 3600000,
        detail: "The admissions team received the application.",
      });
    if (final || status === "Under review")
      history.push({
        title: "Review started",
        at: at + 7200000,
        detail: "Staff are reviewing your documents.",
      });
    if (final)
      history.push({
        title: status,
        at: at + 8200000,
        detail: "A decision has been recorded.",
      });
    return {
      id: "ADN-" + (1042 + i),
      name,
      contact: "Email",
      college: schools[i % 3],
      gpa: ["3.72", "3.64", "3.86", "3.75", "3.68", "3.88", "3.95"][i],
      score: 86 + i,
      grades: ["A", "B", "A", i ? "B" : "", ""],
      docs: docNames.map((_, j) => ({
        version: !i && j ? 0 : 1,
        reason: "",
        status: !i
          ? j
            ? "Missing"
            : "Attached"
          : final || i === 4 || (i === 2 && !j)
            ? "Approved"
            : "Pending review",
      })),
      required: 4,
      status,
      history: history.reverse(),
      read: at - 1,
    };
  });
  return {
    program: {
      seats: 40,
      open: true,
      psychology: false,
      deadline: "2027-02-15",
      review: "2027-03-01",
      decision: "2027-04-15",
    },
    records,
    tasks: [
      {
        id: "1",
        title: "Check transcript review guidelines",
        due: "2027-01-09",
        done: false,
      },
      {
        id: "2",
        title: "Prepare the orientation agenda",
        due: "2027-01-12",
        done: false,
      },
      {
        id: "3",
        title: "Confirm staff availability",
        due: "2027-01-05",
        done: true,
      },
    ],
  };
}
function ensure(
  ok: unknown,
  error = "This record has changed. Please try again.",
): asserts ok {
  if (!ok) throw new Error(error);
}
export function mutate(source: DB, a: Action): DB {
  const db = structuredClone(source);
  const p = db.program;
  const r =
    "id" in a && ["review", "start", "decision"].includes(a.type)
      ? db.records.find((x) => x.id === a.id)!
      : db.records[0];
  ensure(r);
  const log = (title: string, detail: string) =>
    r.history.unshift({
      title,
      detail,
      at: Math.max(Date.now(), r.history[0].at + 1),
    });
  switch (a.type) {
    case "reset":
      return seed();
    case "read":
      r.read = r.history[0].at;
      break;
    case "profile":
      ensure(isDraft(r) && ["Email", "Student portal"].includes(a.contact));
      r.contact = a.contact;
      log(
        "Personal information saved",
        "Preferred contact method · " + a.contact,
      );
      break;
    case "academic":
      ensure(
        isDraft(r) &&
          schools.includes(a.college) &&
          /^([0-3](\.\d{1,2})?|4(\.0{1,2})?)$/.test(a.gpa),
      );
      r.gpa = Number(a.gpa).toFixed(2);
      r.college = a.college;
      log("Academic history saved", r.college);
      break;
    case "grade":
      ensure(
        isDraft(r) &&
          a.index >= 0 &&
          a.index < required(r, p) &&
          ["A", "B", "C", "D", "F", ""].includes(a.grade),
      );
      r.grades[a.index] = a.grade;
      log(
        courses[a.index] + " updated",
        a.grade ? "Grade · " + a.grade : "Course removed",
      );
      break;
    case "attach":
    case "remove": {
      const d = r.docs[a.index];
      ensure(
        d &&
          (isDraft(r) ||
            (isReturned(r) &&
              d.status !== "Approved" &&
              d.status !== "Pending review")),
      );
      if (a.type === "attach") {
        d.status = "Attached";
        d.version++;
        log(docNames[a.index] + " attached", fileName(r, a.index));
      } else {
        ensure(d.status === "Attached");
        d.status = d.reason ? "Replace" : "Missing";
        log(docNames[a.index] + " removed", "Attach a sample to continue.");
      }
      break;
    }
    case "submit": {
      const returned = isReturned(r);
      ensure(isDraft(r) || returned);
      ensure(p.open || returned, "New applications are paused by the school.");
      ensure(
        ready(r, p) && a.confirmed,
        "Complete all requirements and confirm your application.",
      );
      r.required = required(r, p);
      r.status = "Submitted";
      for (const d of r.docs)
        if (d.status === "Attached") {
          d.status = "Pending review";
          d.reason = "";
        }
      log(
        returned ? "Application resubmitted" : "Application submitted",
        "Your sample application and documents were submitted.",
      );
      break;
    }
    case "start":
      ensure(r.status === "Submitted");
      r.status = "Under review";
      log("Review started", "Admissions staff are checking your documents.");
      break;
    case "review": {
      const d = r.docs[a.index];
      ensure(r.status === "Under review" && d?.status === "Pending review");
      if (a.approve) {
        d.status = "Approved";
        log(docNames[a.index] + " approved", "Staff verified the sample file.");
      } else {
        ensure(a.reason.trim());
        d.reason = a.reason;
        d.status = "Replace";
        r.status = "Changes requested";
        log("Changes requested", docNames[a.index] + " · " + a.reason);
      }
      break;
    }
    case "decision":
      ensure(
        r.status === "Under review" &&
          r.docs.every((d) => d.status === "Approved") &&
          statuses.slice(4).includes(a.status),
        "Approve all documents first.",
      );
      ensure(
        a.status !== "Admitted" ||
          db.records.filter((x) => x.status === "Admitted").length < p.seats,
        "There are no remaining seats.",
      );
      r.status = a.status;
      log("Decision released", "Fall 2027 · " + a.status);
      break;
    case "program": {
      const c = a.config;
      ensure(
        c.seats >= db.records.filter((x) => x.status === "Admitted").length &&
          Number.isInteger(c.seats) &&
          c.seats > 0 &&
          c.seats <= 999,
        "Choose a valid capacity that covers existing offers.",
      );
      ensure(
        c.deadline && c.deadline < c.review && c.review < c.decision,
        "Enter the deadline, review and decision dates in order.",
      );
      if (isDraft(r) && c.psychology !== p.psychology)
        log(
          "Prerequisite list updated",
          "General Psychology is " +
            (c.psychology ? "now required." : "no longer required."),
        );
      db.program = { ...c };
      break;
    }
    case "task":
      ensure(a.title && a.due);
      db.tasks.unshift({
        id: crypto.randomUUID(),
        title: a.title,
        due: a.due,
        done: false,
      });
      break;
    case "toggleTask": {
      const t = db.tasks.find((t) => t.id === a.id);
      ensure(t);
      t.done = !t.done;
      break;
    }
    case "deleteTask":
      db.tasks = db.tasks.filter((t) => t.id !== a.id);
      break;
  }
  return db;
}
