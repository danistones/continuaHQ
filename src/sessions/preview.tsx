// Imported exclusively from the offline admin gallery. No Clerk or Convex client.
import {
  attendanceReport,
  type Progress,
  type Visit,
} from "../../convex/sessionAnalytics";
import { defaults, type Kit } from "./brand";
import { CollegeRoster, ParticipantList } from "./CollegeRoster";
import type { Roster } from "./workbook";
import { useEffect, useRef, useState } from "react";
import { ConvexError } from "convex/values";
import {
  sessionWindow,
  displayCode,
  cleanCode,
  formDeadline,
  mainProgramName,
  sessionName,
} from "../../convex/sessionModel";
import { canonicalPhone, validPhone } from "../../convex/setup";
import { AccessForm } from "../auth/AccessForm";
import { Button, Badge, Input } from "../ui";
import { Poster } from "./Poster";
import { Confirmation, DetailsForm, StudentFrame } from "./Student";
import {
  sessionDate,
  type Receipt,
  type Session,
  type StudentForm,
} from "./shared";
import { FormSurface, FormIntro } from "../patterns/Form";
import type { Row, SessionActions } from "./Admin";
import type { Id } from "../../convex/_generated/dataModel";
import type { Board } from "../staff/model";

type Person = Awaited<ReturnType<SessionActions["roster"]>>[number] & {
  pathway?: string;
  cohort?: string;
  firstName?: string;
  lastName?: string;
};
type Sample = Row & {
  path: string;
  receipts: Record<string, Receipt>;
  people: Person[];
};
// Stable identities and separate receipts make repeat visits reproducible.
const people = [
  "Leah Park",
  "Kai Torres",
  "Jules Ellis",
  "Sofia Vega",
  "Noah Kim",
  "Sam Lee",
  "Priya Shah",
  "Nora Davis",
  "Liam Brooks",
  "Amara Green",
  "Mateo Cruz",
  "Zoe King",
  "Eli Fisher",
  "Rose Diaz",
  "Noel Ramos",
  "Ari Singh",
  "Isla Fox",
  "Ava Nguyen",
  "Nina Hart",
  "Milo Perez",
  "June Moore",
  "Omar Reed",
  "Grace Wu",
  "Talia Brown",
  "Eden Cho",
  "Theo Scott",
  "Micah Silva",
  "Iris Chen",
  "Ben Rivera",
  "Ida Lopez",
];
function samples(): Sample[] {
  const now = Date.now(),
    hour = 3600000;
  const row = (
    days: number,
    mode: "Online" | "In person",
    token: string | null,
    number: number,
    visitors: number[] = [],
    name?: string,
  ): Sample => {
    const anchor = Math.floor(now / hour) * hour + days * 24 * hour;
    const startsAt =
        token === "alternate"
          ? formDeadline(anchor) - 5 * hour
          : token === "past"
            ? formDeadline(anchor) - 10 * hour
            : anchor,
      endsAt = Math.min(startsAt + 2 * hour, formDeadline(startsAt) - 60_000);
    const fmt = (x: number) =>
      new Date(x).toLocaleString("sv-SE", { timeZone: "America/Los_Angeles" });
    return {
      schoolCode: "long-beach-city-college",
      id: ("example-" + days) as Row["id"],
      revision: 1,
      startsAt,
      endsAt,
      details: {
        name,
        date: fmt(startsAt).slice(0, 10),
        start: fmt(startsAt).slice(11, 16),
        end: fmt(endsAt).slice(11, 16),
        mode,
        place: mode === "Online" ? "Zoom" : "Nursing building, Room 204",
        link: mode === "Online" ? "https://example.test/meeting" : "",
      },
      token,
      count: visitors.length,
      openedAt: days === 0 ? startsAt : undefined,
      paths: [],
      people: visitors.map((index, i) => {
        const name = people[index];
        return {
          name,
          email: name.split(" ")[0].toLowerCase() + "@example.test",
          ref: "",
          source: (number + i) % 5 === 0 ? "Manual" : "QR",
          phone: "(310) 555-01" + String(index).padStart(2, "0"),
          code: displayCode("ABCDEF" + number + String(index).padStart(5, "0")),
          at: Math.min(endsAt, startsAt + 90 * 60_000 + i * 19_000),
        };
      }),
      path: "adn",
      closed: false,
      receipts: {},
    };
  };
  return [
    row(0, "In person", "sample", 1),
    row(7, "Online", null, 0),
    row(-9, "In person", "past", 2, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    {
      ...row(-9, "Online", "alternate", 7, [], "ADN · Evening Q&A"),
      id: "example-alternate" as Row["id"],
    },
    row(
      -18,
      "Online",
      "older",
      3,
      [0, 1, 3, 7, 10, 12, 13, 14, 15],
      "ADN · Application workshop",
    ),
    row(
      -25,
      "In person",
      "autumn",
      4,
      [0, 2, 4, 8, 13, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
      "ADN · Campus session",
    ),
    row(
      -39,
      "Online",
      "intro",
      5,
      [0, 3, 15, 17, 19, 22, 23, 26, 27, 28],
      "ADN · Program overview",
    ),
    row(
      -53,
      "In person",
      "first",
      6,
      [0, 1, 3, 6, 9, 10, 11, 12, 16, 18, 19, 22, 23, 25, 27, 28, 29],
    ),
  ];
}
export function useSessionPreview(
  board: Board,
  school: string,
  paths: Board[],
  department: string,
) {
  const root = paths[0] ?? board;
  const schoolCode = school.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const [rows, save] = useState(samples);
  const kits = useRef<Record<string, Kit>>({});
  const sample = () => kits.current[schoolCode] ?? defaults(schoolCode);

  const initial = location.hash;
  const [id, open] = useState<string | undefined>(() =>
    ["#poster", "#student"].includes(initial) ? "example-0" : undefined,
  );
  const [stage, step] = useState(initial === "#student" ? "email" : "display");
  const [college, showCollege] = useState(initial === "#attendance");
  useEffect(() => {
    const navigate = () => {
      const hash = window.location.hash;
      open(["#poster", "#student"].includes(hash) ? "example-0" : undefined);
      showCollege(hash === "#attendance");
      step(hash === "#student" ? "email" : "display");
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const [email, type] = useState("maya@example.test");
  const current = rows.find((r) => r.id === id);
  const options = paths.map((p) => ({ id: p.programId, name: p.name }));
  const event = (r: Sample, p: Person) => ({
    code: p.code,
    source: p.source,
    title: sessionName(r.details.name, department),
    date: r.details.date,
    school,
    pathway: root.name,
    start: r.details.start,
    format: r.details.mode,
    at: p.at,
  });
  // Shared event history for the aggregate report and individual rosters.
  const history = () => {
    const visits: Visit[] = [],
      profiles = new Map<string, Progress>();
    for (const row of rows.filter(
      (r) => r.token && r.path === root.programId,
    )) {
      for (const person of row.people) {
        visits.push({
          student: person.email,
          session: row.id,
          program: row.path,
          date: row.details.date,
          at: person.source === "Manual" ? row.startsAt : person.at,
          title: sessionName(row.details.name, department),
          start: row.details.start,
        });
        if (profiles.has(person.email)) continue;
        const i = people.findIndex(
          (name) =>
            name.split(" ")[0].toLowerCase() + "@example.test" === person.email,
        );
        const profile: Progress = { applications: [] };
        profiles.set(person.email, profile);
        if (i < 0 || i % 6 === 5) continue;
        const day = 86400000;
        const first = Math.min(
          ...rows
            .filter(
              (r) =>
                r.path === row.path &&
                r.people.some((p) => p.email === person.email),
            )
            .map((r) => r.startsAt),
        );
        const start = first + (i % 9 === 0 ? -8 : 1) * day;
        profile.began = start;
        if (i % 5 === 4) continue;
        profile.completed = start + day;
        if (i % 7 === 6) continue;
        const submitted = i % 8 !== 3,
          accepted = submitted && i % 3 !== 1;
        profile.applications.push({
          program: row.path,
          start: start + 2 * day,
          submitted: submitted ? start + 3 * day : undefined,
          status: accepted ? "Accepted" : submitted ? "Submitted" : "Draft",
          offered: accepted ? start + 4 * day : undefined,
          enrolled: accepted && i % 2 === 0 ? start + 6 * day : undefined,
        });
      }
    }
    return { visits, profiles };
  };
  const rosterFor = (row: Sample): Roster => ({
    session: {
      id: row.id,
      school,
      schoolCode,
      program: mainProgramName(department),
      name: sessionName(row.details.name, department),
      mode: row.details.mode,
      date: row.details.date,
      place: row.details.place,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
    },
    people: row.people
      .map((p, i) => ({
        firstName: p.firstName ?? p.name.split(" ")[0],
        lastName: p.lastName ?? p.name.split(" ").slice(1).join(" "),
        email: p.email,
        phone: p.phone,
        pathway: p.pathway ?? root.name,
        cohort: p.cohort ?? (i % 4 === 0 ? "Spring 2028" : "Fall 2027"),
        at: p.at,
        source: p.source,
        snapshot: true,
      }))
      .sort((a, b) => a.lastName.localeCompare(b.lastName)),
  });
  type Entry = Awaited<
    ReturnType<SessionActions["exportHistory"]>
  >["entries"][number];
  const audit = useRef<(Entry & { sessionId: string })[]>([]);
  const examples = rows
    .filter((r) => r.token && r.path === root.programId && r.people.length > 0)
    .slice(0, 3)
    .map((r, i) => {
      const roster = rosterFor(r);
      const time = r.endsAt + 300000;
      return {
        sessionId: r.id,
        id: ("demo-" + r.id) as Entry["id"],
        title: roster.session.name,
        startsAt: r.startsAt,
        participants: roster.people.length,
        actor: i === 1 ? "Continua admin" : "Nora Vale",
        email: i === 1 ? undefined : "nora@college.example",
        requestedAt: time,
        startedAt: time + 400,
      };
    });
  const issue = async (id: string, staff: boolean) => {
    const roster = rosterFor(rows.find((r) => r.id === id)!);
    const exportId = crypto.randomUUID() as Entry["id"];
    audit.current.unshift({
      id: exportId,
      sessionId: id,
      actor: staff ? "Nora Vale" : "Continua admin",
      email: staff ? "nora@college.example" : undefined,
      title: roster.session.name,
      startsAt: roster.session.startsAt,
      participants: roster.people.length,
      requestedAt: Date.now(),
      startedAt: undefined,
    });
    return { ...roster, exportId };
  };
  const actions: SessionActions = {
    schoolCode,
    kit: {
      read: async () => sample(),
      save: async (change) => {
        const old = sample();
        if (old.revision !== change.revision)
          throw new ConvexError("Reload the latest version before saving.");
        const {
          choice,
          removeChoice,
          photoName,
          positionEdits,
          libraryOnly,
          uploadName,
          ...patch
        } = change;
        const photos = old.photos.map((p) => ({ ...p }));
        for (const { choice, positions } of positionEdits ?? []) {
          photos[choice] = {
            ...photos[choice],
            positions,
            focusX: positions.flyer.x,
            focusY: positions.flyer.y,
          };
        }
        const photo = libraryOnly
          ? old.photo
          : choice !== undefined
            ? photos[choice].url
            : patch.photo === undefined
              ? old.photo
              : patch.photo;
        if (removeChoice !== undefined) photos.splice(removeChoice, 1);
        if (libraryOnly && patch.photo && patch.positions) {
          photos.push({
            url: patch.photo,
            name: uploadName || "Photo " + (photos.length + 1),
            positions: patch.positions,
            focusX: patch.positions.flyer.x,
            focusY: patch.positions.flyer.y,
          });
        } else if (photo) {
          const selected = photos.find((p) => p.url === photo);
          const crop = {
            focusX: patch.focusX,
            focusY: patch.focusY,
            positions: patch.positions,
          };
          if (selected) Object.assign(selected, crop);
          else
            photos.push({
              url: photo,
              name: photoName || "Photo " + (photos.length + 1),
              ...crop,
            });
        }
        const next = {
          ...old,
          ...(!libraryOnly && { ...patch, positions: patch.positions }),
          photo,
          photos,
          revision: old.revision + 1,
          updatedAt: Date.now(),
        };
        kits.current[schoolCode] = next;
        return next;
      },
    },
    exportRoster: (id) => issue(id, false),
    confirmExport: async (sessionId, id) => {
      const row = audit.current.find(
        (e) => e.id === id && e.sessionId === sessionId,
      );
      if (row) row.startedAt = Date.now();
    },
    exportHistory: async (sessionId, cursor) => {
      const start = Number(cursor ?? 0);
      const all = [...audit.current, ...examples].filter(
        (e) => !sessionId || sessionId === e.sessionId,
      );
      return {
        entries: all.slice(start, start + 25),
        cursor: start + 25 < all.length ? String(start + 25) : null,
      };
    },
    previewRoster: () => {
      showCollege(true);
      window.scrollTo(0, 0);
    },
    list: async () =>
      rows
        .filter((r) => r.path === root.programId)
        .map((r) => ({ ...r, paths: options })),
    save: async ({ details, sessionId }) => {
      const times = sessionWindow(details);
      if (typeof times === "string") throw new ConvexError(times);
      if (sessionId)
        save(
          rows.map((r) =>
            r.id === sessionId
              ? {
                  ...r,
                  ...times,
                  details,
                  openedAt:
                    r.details.date === details.date ? r.openedAt : undefined,
                  revision: r.revision + 1,
                }
              : r,
          ),
        );
      else
        save([
          ...rows,
          {
            ...times,
            schoolCode,
            openedAt: undefined,
            paths: options,
            people: [],
            id: ("sample-" + Date.now()) as Row["id"],
            path: root.programId,
            revision: 1,
            details,
            token: null,
            closed: false,
            count: 0,
            receipts: {},
          },
        ]);
    },
    change: async ({ sessionId, command }) =>
      save(
        rows.map((r) =>
          r.id === sessionId
            ? {
                ...r,
                token: r.token ?? r.id,
                revision: r.revision + 1,
                closed: command === "close",
                openedAt:
                  command === "open" ||
                  (command === "reopen" &&
                    formDeadline(r.endsAt) === formDeadline(Date.now()))
                    ? Date.now()
                    : r.openedAt,
              }
            : r,
        ),
      ),
    roster: async (id) => rows.find((r) => r.id === id)?.people ?? [],
    analytics: async (days) => {
      const { visits, profiles } = history();
      return attendanceReport(
        visits,
        profiles,
        new Date().toLocaleDateString("sv-SE", {
          timeZone: "America/Los_Angeles",
        }),
        days,
      );
    },
    conversion: async (id) => {
      const { visits, profiles } = history();
      const roster = visits.filter((v) => v.session === id);
      const starts = roster.map((v) =>
        profiles.get(v.student)!.applications.find((a) => a.start >= v.at),
      );
      return {
        attendees: roster.length,
        started: starts.filter(Boolean).length,
        submitted: starts.filter((a) => a?.submitted !== undefined).length,
        offered: starts.filter((a) => a?.offered !== undefined).length,
      };
    },
    verify: async (code) => {
      for (const r of rows) {
        const person = r.people.find((p) => cleanCode(p.code) === code);
        if (person)
          return {
            person,
            event: event(r, person),
            others: rows
              .filter(
                (x) =>
                  x.id !== r.id &&
                  x.people.some((p) => p.email === person.email),
              )
              .map((x) =>
                event(
                  x,
                  x.people.find((p) => p.email === person.email)!,
                ),
              ),
          };
      }
      return null;
    },
    begin: async (args) => {
      const existing = rows
        .flatMap((r) => r.people)
        .find((p) => p.email === args.email);
      if (
        !/^[a-z0-9._+-]+@example\.test$/i.test(args.email) ||
        (!existing &&
          (!args.firstName ||
            !args.lastName ||
            !validPhone(canonicalPhone(args.phone))))
      )
        throw new ConvexError(
          "Use an example.test email and enter a legal name and phone for a new student.",
        );
      return { id: crypto.randomUUID(), nonce: "sample", test: true };
    },
    confirm: async ({ input: args, otp }) => {
      if (otp !== "123456")
        throw new ConvexError("Incorrect verification code. Try again.");
      const r = rows.find((r) => r.id === args.sessionId);
      if (!r || r.revision !== args.revision)
        throw new ConvexError("Refresh the schedule and try again.");
      const prior = r.people.find((p) => p.email === args.email);
      if (prior) return { person: prior, duplicate: true };
      const existing = rows
        .flatMap((r) => r.people)
        .find((p) => p.email === args.email);
      const person = {
        name: existing?.name ?? args.firstName + " " + args.lastName,
        ref: "",
        email: args.email,
        phone: existing?.phone ?? args.phone,
        pathway: options.find((p) => p.id === args.interestProgramId)?.name,
        cohort: "",
        source: "Manual",
        code: displayCode(crypto.randomUUID().replaceAll("-", "").slice(0, 12)),
        at: Date.now(),
      };
      save(
        rows.map((x) =>
          x === r
            ? {
                ...r,
                count: r.count + 1,
                people: [person, ...r.people],
                receipts: {
                  ...r.receipts,
                  [args.email]: {
                    code: cleanCode(person.code),
                    at: r.startsAt,
                    attendedOn: r.details.date,
                    mode: r.details.mode,
                    excluded: r.details.mode === "Online",
                  },
                },
              }
            : x,
        ),
      );
      return { person, duplicate: false };
    },
    preview: (row) => {
      open(row.id);
      step("display");
      window.scrollTo(0, 0);
    },
  };
  const reset = () => {
    open(undefined);
    save(samples());
    audit.current = [];
    kits.current = {};
    type("maya@example.test");
  };
  const close = () => {
    open(undefined);
    showCollege(false);
    if (["#poster", "#student", "#attendance"].includes(location.hash))
      window.history.replaceState(null, "", "#info-sessions");
    step("display");
    window.scrollTo(0, 0);
  };
  const tools = (
    <div className="is-actions">
      <Badge tone="accent">Offline preview</Badge>
      <Button variant="secondary" size="sm" onClick={close}>
        {document.body.dataset.staff ? "Back to staff" : "Back to sessions"}
      </Button>
    </div>
  );
  if (college) {
    const rosters = rows
      .filter((row) => row.token && row.path === root.programId)
      .map(rosterFor);
    return {
      actions,
      reset,
      screen: (
        <CollegeRoster
          school={school}
          code={schoolCode}
          tools={tools}
          initialDate={rosters.find((r) => r.people.length)?.session.date}
          meetings={rosters.map((r) => r.session)}
          content={(meeting) => (
            <ParticipantList
              meeting={meeting}
              data={rosters.find((r) => r.session.id === meeting.id)}
              load={(id) => issue(id, true)}
              confirmExport={actions.confirmExport}
            />
          )}
        />
      ),
    };
  }
  if (!current) return { actions, reset, screen: null };
  const {
    startsAt,
    endsAt,
    closed,
    details: { mode, place },
  } = current;
  const session: Session = {
    brand: sample(),
    schoolCode,
    school,
    program: mainProgramName(department),
    name: sessionName(current.details.name, department),
    openedAt: current.openedAt,
    startsAt,
    endsAt,
    closed,
    mode,
    place,
    excluded: school === "Long Beach City College" && mode === "Online",
  };
  if (stage === "display")
    return {
      actions,
      reset,
      screen: (
        <Poster
          session={session}
          href={"Continua offline preview " + current.id}
          tools={tools}
          onCheckIn={() => {
            step("email");
            window.scrollTo(0, 0);
          }}
        />
      ),
    };
  const known = email.toLowerCase() === "maya@example.test";
  const profile: StudentForm = {
    kind: "form",
    email,
    firstName: known ? "Maya" : "",
    lastName: known ? "Chen" : "",
    phone: known ? "(310) 555-0123" : "",
    completed: known,
    revision: 0,
    programId: root.programId,
    preferred: undefined,
    meeting: "",
    options: paths.map((path) => ({
      id: path.programId,
      name: path.name,
      code: path.programId,
      cohorts: path.cohorts
        .filter((c) => c.settings.closes >= current.details.date)
        .map((c, i) => ({
          id: (path.programId + "-" + i) as Id<"programCohorts">,
          name: c.settings.name,
        })),
    })),
  };
  const key = email.toLowerCase(),
    receipt = current.receipts[key];
  const screen = (
    <StudentFrame
      session={session}
      tools={tools}
      receipt={stage !== "email" ? receipt : undefined}
    >
      {stage === "email" ? (
        <div className="grid gap-3">
          <div className="is-sample" style={{ order: 2 }}>
            <b>Try the student flow</b>
            <p>
              Use maya@example.test for a saved profile or new@example.test for
              a new student. Enter <b>123456</b> on the next screen. No email
              will be sent.
            </p>
          </div>
          <AccessForm
            intent="sign-in"
            checkIn
            preview="page"
            email={email}
            changeEmail={type}
            switchMode={() => {}}
            client={{
              send: async (address) => {
                if (!/^[a-z0-9._+-]+@example\.test$/i.test(address))
                  throw { code: "form_param_format_invalid" };
              },
              resend: async () => {},
              verify: async (code) => {
                if (code !== "123456") throw { code: "form_code_incorrect" };
                step("details");
              },
            }}
          />
        </div>
      ) : receipt && stage === "application" ? (
        <FormSurface>
          <FormIntro title="Application preview">
            {board.name} · Sample application for the year of this session
          </FormIntro>
          <Input
            label="Information session date"
            readOnly
            value={receipt.excluded ? "" : sessionDate(receipt.at)}
            placeholder="In-person attendance required"
          />
          <p>
            {receipt.excluded
              ? "Online attendance stays on file. This application requires an in-person session."
              : "Continua filled in this date from your session form. Each cohort determines which dates and formats qualify."}
          </p>
          <Button onClick={close}>Back to sessions</Button>
        </FormSurface>
      ) : receipt ? (
        <Confirmation
          receipt={receipt}
          doneLabel="Preview application"
          done={() => step("application")}
        />
      ) : (
        <DetailsForm
          session={session}
          preview
          data={profile}
          submit={async (data) => {
            if (
              !data.firstName.trim() ||
              !data.lastName.trim() ||
              !validPhone(canonicalPhone(data.phone))
            )
              throw new ConvexError(
                "Enter both names and a complete phone number.",
              );
            const code = crypto
              .randomUUID()
              .replaceAll("-", "")
              .slice(0, 12)
              .toUpperCase();
            save(
              rows.map((r) =>
                r.id === id
                  ? {
                      ...r,
                      count: r.count + 1,
                      people: [
                        {
                          firstName: data.firstName,
                          lastName: data.lastName,
                          pathway: profile.options.find(
                            (p) => p.id === data.interestProgramId,
                          )?.name,
                          cohort:
                            profile.options
                              .flatMap((p) => p.cohorts)
                              .find((c) => c.id === data.interestCohortId)
                              ?.name ?? "",
                          name: data.firstName + " " + data.lastName,
                          email: key,
                          ref: "",
                          source: "QR",
                          code: displayCode(code),
                          at: Date.now(),
                          phone: data.phone,
                        },
                        ...r.people,
                      ],
                      receipts: {
                        ...r.receipts,
                        [key]: {
                          at: Date.now(),
                          attendedOn: current.details.date,
                          mode: session.mode,
                          code,
                          excluded: session.excluded,
                        },
                      },
                    }
                  : r,
              ),
            );
          }}
        />
      )}
    </StudentFrame>
  );
  return { actions, reset, screen };
}
