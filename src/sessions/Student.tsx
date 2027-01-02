import { readCheckIn, saveCheckIn } from "./checkInDraft";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { ConvexError } from "convex/values";
import { Button, Icon, Input, Select } from "../ui";
import { FormSurface, FormAction, FormIntro } from "../patterns/Form";
import {
  Frame,
  Overview,
  clock,
  useClock,
  type Session,
  type StudentForm,
  type Answers,
  type Receipt,
} from "./shared";
import {
  displayPhone,
  formatLegalName,
  formatPhoneInput,
} from "../../convex/setup";
import { formDeadline, sessionState } from "../../convex/sessionModel";

export function StudentFrame({
  session,
  tools,
  receipt,
  recovery,
  children,
}: {
  session: Session;
  tools?: ReactNode;
  receipt?: Receipt;
  recovery?: ReactNode;
  children: ReactNode;
}) {
  const [recover, setRecover] = useState(false);
  const now = useClock(session.openedAt);
  const state = sessionState(session, now);
  return (
    <Frame tools={tools} session={session}>
      <Overview session={session} now={now} receipt={receipt} />
      <div className="is-task">
        {state !== "Closed" || receipt ? (
          children
        ) : state === "Closed" && recovery && recover ? (
          recovery
        ) : (
          <FormSurface>
            <FormIntro title="Submissions are closed">
              {recovery
                ? "If you or an admin recorded attendance, verify that email to see your confirmation code."
                : "No attendance is linked to this account. Contact the program for help."}
            </FormIntro>
            {state === "Closed" && recovery && (
              <Button onClick={() => setRecover(true)}>View my code</Button>
            )}
          </FormSurface>
        )}
      </div>
    </Frame>
  );
}

export function DetailsForm({
  session,
  data,
  submit,
  draftKey,
  preview = false,
}: {
  session: Session;
  data: StudentForm;
  submit: (answers: Answers) => Promise<void>;
  draftKey?: string;
  preview?: boolean;
}) {
  const now = useClock(session.openedAt);
  const available = sessionState(session, now) === "Open";
  const [saved] = useState(() => readCheckIn(draftKey, data.revision));
  const restored = data.completed ? undefined : saved;
  const [firstName, setFirst] = useState(restored?.firstName ?? data.firstName);
  const [lastName, setLast] = useState(restored?.lastName ?? data.lastName);
  const [phone, setPhone] = useState(restored?.phone ?? data.phone);
  const name = (value: string, original: string) =>
    value === original ? original : formatLegalName(value);
  const [programId, choose] = useState(
    data.options.find((p) => p.id === saved?.programId)?.id ?? data.programId,
  );
  const program =
    data.options.find((p) => p.id === programId) ??
    data.options.find((p) => p.id === data.programId)!;
  const [cohort, select] = useState<Answers["interestCohortId"] | undefined>(
    () =>
      program.cohorts.find(
        (c) => program.id === saved?.programId && c.id === saved?.cohort,
      )?.id ??
      program.cohorts.find((c) => c.name === data.preferred)?.id ??
      program.cohorts[0]?.id,
  );
  const selected = program.cohorts.find((c) => c.id === cohort);
  useLayoutEffect(() => {
    if (!draftKey) return;
    saveCheckIn(draftKey, {
      firstName,
      lastName,
      phone,
      programId: program.id,
      cohort: selected?.id,
      revision: data.revision,
      expires: formDeadline(session.endsAt),
    });
  }, [
    draftKey,
    firstName,
    lastName,
    phone,
    program.id,
    selected?.id,
    data.revision,
    session.endsAt,
  ]);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const common = {
    fieldSize: "lg" as const,
    readOnly: data.completed || busy,
    required: true,
    maxLength: 160,
  };
  return (
    <FormSurface>
      <FormIntro title="Your information">
        Verified email · <b>{data.email}</b>
      </FormIntro>
      <form
        className="is-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !available) return;
          fail("");
          wait(true);
          try {
            await submit({
              firstName: name(firstName, data.firstName),
              lastName: name(lastName, data.lastName),
              phone: displayPhone(phone),
              revision: data.revision,
              interestProgramId: program.id,
              interestCohortId: selected?.id ?? null,
            });
          } catch (e) {
            fail(
              e instanceof ConvexError
                ? String(e.data)
                : "We couldn’t save your details. You can try again safely.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        <div className="is-pair">
          <Input
            {...common}
            label="Legal first name"
            autoComplete={preview ? "off" : "given-name"}
            value={firstName}
            onChange={(e) => setFirst(e.target.value)}
            autoCapitalize="words"
            onBlur={(e) =>
              setFirst(name(e.currentTarget.value, data.firstName))
            }
          />
          <Input
            {...common}
            label="Legal last name"
            autoComplete={preview ? "off" : "family-name"}
            value={lastName}
            onChange={(e) => setLast(e.target.value)}
            autoCapitalize="words"
            onBlur={(e) => setLast(name(e.currentTarget.value, data.lastName))}
          />
        </div>
        <Input
          {...common}
          type="tel"
          maxLength={32}
          label="Phone number"
          autoComplete={preview ? "off" : "tel"}
          value={phone}
          onChange={(e) => {
            const { value, selectionStart } = e.currentTarget;
            setPhone(
              selectionStart === value.length ? formatPhoneInput(value) : value,
            );
          }}
          onBlur={(e) => setPhone(displayPhone(e.currentTarget.value))}
        />
        {data.completed && !preview && (
          <a href="/student/profile" rel="noopener noreferrer" target="_blank">
            Update contact details in your profile
          </a>
        )}
        <div className="is-pair">
          <div>
            <span>Pathway of interest</span>
            <Select
              ariaLabel="Pathway of interest"
              disabled={busy}
              value={program.id}
              options={data.options.map((p) => ({
                label: p.name,
                value: p.id,
              }))}
              onValueChange={(id) => {
                const next = data.options.find((p) => p.id === id);
                if (next) {
                  choose(next.id);
                  select(next.cohorts[0]?.id);
                }
              }}
            />
          </div>
          <div>
            <span>Cohort of interest</span>
            <Select
              ariaLabel="Cohort of interest"
              disabled={busy || !program.cohorts.length}
              value={selected?.id ?? ""}
              options={
                program.cohorts.length
                  ? program.cohorts.map((c) => ({ value: c.id, label: c.name }))
                  : [{ label: "Undecided", value: "" }]
              }
              onValueChange={(id) =>
                select(program.cohorts.find((c) => c.id === id)?.id)
              }
            />
          </div>
        </div>
        {data.meeting && !preview && (
          <a target="_blank" href={data.meeting} rel="noopener noreferrer">
            Open online meeting
          </a>
        )}
        <p>
          By submitting, you share your name, email, phone, pathway and cohort
          with {session.school}. Authorized staff and Continua admins can
          download the attendance list.{" "}
          {data.completed
            ? "Your saved program choices will stay the same."
            : "Your contact details will be saved to your student profile."}
        </p>
        {error && <div role="alert">{error}</div>}
        <FormAction
          pending={busy ? "Submitting…" : undefined}
          disabled={!available || (!!program.cohorts.length && !selected)}
        >
          {available ? "Submit info" : "Waiting for submissions to open"}
        </FormAction>
      </form>
    </FormSurface>
  );
}

export function Confirmation({
  receipt,
  done,
  doneLabel = "Continue to Continua",
}: {
  receipt: Receipt;
  doneLabel?: string;
  done: () => void;
}) {
  return (
    <FormSurface>
      <div className="is-success" role="status">
        <Icon name="CircleCheckBulk" size={45} />
        <h1>Attendance recorded</h1>
        <p>
          Recorded at {clock(receipt.at)} PT. Your code is saved to your student
          account.
        </p>
        <div data-private="">
          <span>Private confirmation code</span>
          <strong>{receipt.code.match(/.{4}/g)?.join("-")}</strong>
        </div>
        <p>
          Take a screenshot for your records. Share this code only with the
          program if you need help.
        </p>
        <Button size="lg" onClick={done}>
          {doneLabel}
        </Button>
      </div>
    </FormSurface>
  );
}
