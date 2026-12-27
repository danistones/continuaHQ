// Imported exclusively from the offline owner gallery. No Clerk or Convex client.
import { useState } from "react";
import { ConvexError } from "convex/values";
import {
  sessionWindow,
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

type Sample = Row & { path: string; receipts: Record<string, Receipt> };
function samples(): Sample[] {
  const now = Date.now(),
    hour = 3600000;
  const row = (
    days: number,
    mode: "Online" | "In person",
    token: string | null,
    count: number,
  ): Sample => {
    const startsAt = Math.floor(now / hour) * hour + days * 24 * hour,
      endsAt = Math.min(startsAt + 2 * hour, formDeadline(startsAt) - 60_000);
    const fmt = (x: number) =>
      new Date(x).toLocaleString("sv-SE", { timeZone: "America/Los_Angeles" });
    return {
      id: ("example-" + days) as Row["id"],
      revision: 1,
      startsAt,
      endsAt,
      details: {
        date: fmt(startsAt).slice(0, 10),
        start: fmt(startsAt).slice(11, 16),
        end: fmt(endsAt).slice(11, 16),
        mode,
        place: mode === "Online" ? "Zoom" : "Nursing building, Room 204",
        link: mode === "Online" ? "https://example.test/meeting" : "",
      },
      token,
      count,
      path: "adn",
      closed: false,
      receipts: {},
    };
  };
  return [
    row(0, "In person", "sample", 18),
    row(7, "Online", null, 0),
    row(-9, "In person", "past", 34),
  ];
}
export function useSessionPreview(
  board: Board,
  school: string,
  paths: Board[],
  department: string,
) {
  const root = paths[0] ?? board;
  const [rows, save] = useState(samples);
  const [id, open] = useState<string>();
  const [stage, step] = useState("display");
  const [email, type] = useState("maya@example.test");
  const current = rows.find((r) => r.id === id);
  const actions: SessionActions = {
    list: async () => rows.filter((r) => r.path === root.programId),
    save: async ({ details, sessionId }) => {
      const times = sessionWindow(details);
      if (typeof times === "string") throw new ConvexError(times);
      if (sessionId)
        save(
          rows.map((r) =>
            r.id === sessionId
              ? { ...r, ...times, details, revision: r.revision + 1 }
              : r,
          ),
        );
      else
        save([
          ...rows,
          {
            ...times,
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
              }
            : r,
        ),
      ),
    verify: async (sessionId, code) =>
      Object.values(rows.find((r) => r.id === sessionId)?.receipts ?? {}).find(
        (r) => r.code === code.toUpperCase().replace(/[\s-]/g, ""),
      )?.at ?? null,
    preview: (row) => {
      open(row.id);
      step("display");
      window.scrollTo(0, 0);
    },
  };
  const reset = () => {
    open(undefined);
    save(samples());
    type("maya@example.test");
  };
  const close = () => {
    open(undefined);
    step("display");
    window.scrollTo(0, 0);
  };
  if (!current) return { actions, reset, screen: null };
  const tools = (
    <div className="is-actions">
      <Badge tone="accent">Offline preview</Badge>
      <Button variant="secondary" size="sm" onClick={close}>
        Back to sessions
      </Button>
    </div>
  );
  const {
    startsAt,
    endsAt,
    closed,
    details: { mode, place },
  } = current;
  const session: Session = {
    school,
    program: mainProgramName(department),
    name: sessionName(current.details.name, department),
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
          onCheckIn={() => step("email")}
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
          <div className="is-sample">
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
                      receipts: {
                        ...r.receipts,
                        [key]: {
                          at: Date.now(),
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
