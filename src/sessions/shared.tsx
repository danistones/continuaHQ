import { useEffect, useState, type ReactNode } from "react";
import type { FunctionReturnType, FunctionArgs } from "convex/server";
import type { api } from "../../convex/_generated/api";
import {
  sessionZone,
  sessionState,
  submissionOpens,
  formDeadline,
} from "../../convex/sessionModel";
import { BrandMark } from "../BrandMark";
import { Badge, Icon, Button } from "../ui";
import "./sessions.css";

export type Session = NonNullable<
  FunctionReturnType<typeof api.infoSessions.show>
>;
export type StudentForm = Extract<
  FunctionReturnType<typeof api.infoSessions.mine>,
  { kind: "form" }
>;
export type Receipt = FunctionReturnType<typeof api.infoSessions.checkIn>;
export type Answers = Omit<
  FunctionArgs<typeof api.infoSessions.checkIn>,
  "token"
>;
export const checkInLink = (token: string) =>
  location.origin + "/check-in#" + token;
export const displayLink = (token: string) =>
  location.origin + "/info-session#" + token;
export const sessionDate = (date: number) =>
  new Date(date).toLocaleDateString("en-US", {
    timeZone: sessionZone,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
export const clock = (date: number) =>
  new Date(date).toLocaleTimeString("en-US", {
    timeZone: sessionZone,
    hour: "numeric",
    minute: "2-digit",
  });
export function useClock(changed?: number) {
  const [now, update] = useState(Date.now);
  useEffect(() => {
    // All opening and closing boundaries fall on whole minutes.
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const current = Date.now();
      update(current);
      timer = setTimeout(tick, 60_000 - (current % 60_000));
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [changed]);
  return now;
}
export function useToken() {
  const [token, set] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const sync = () => set(location.hash.slice(1));
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return token;
}
export function Frame({
  children,
  tools,
  poster = false,
}: {
  children: ReactNode;
  tools?: ReactNode;
  poster?: boolean;
}) {
  return (
    <main className={"is-frame" + (poster ? " is-poster" : "")}>
      <div className="is-bar">
        <span>
          <BrandMark size={30} />
          Continua
        </span>
        {tools}
      </div>
      <div className="is-body">{children}</div>
    </main>
  );
}
export function Overview({
  session,
  now,
  receipt,
}: {
  session: Session;
  now: number;
  receipt?: Receipt;
}) {
  const state = sessionState(session, now);
  return (
    <header className="is-details">
      {!receipt && (
        <Badge
          tone={
            state === "Open"
              ? "positive"
              : state === "Scheduled"
                ? "accent"
                : "neutral"
          }
        >
          {state === "Open"
            ? "Form open"
            : state === "Scheduled"
              ? "Submissions scheduled"
              : "Form closed"}
        </Badge>
      )}
      <p>{session.school} · Information session</p>
      <h2>{session.name || session.program}</h2>
      <div>
        <Icon name="CalendarCheckBulk" size={19} />
        {sessionDate(
          receipt?.attendedOn
            ? Date.parse(receipt.attendedOn + "T12:00:00Z")
            : session.startsAt,
        )}
      </div>
      {!receipt && (
        <div>
          <Icon name="ClockBulk" size={19} />
          {clock(session.startsAt)} – {clock(session.endsAt)} PT
        </div>
      )}
      <div>
        <Icon name="MapPinBulk" size={19} />
        {receipt
          ? (receipt.mode ?? session.mode)
          : session.mode + " · " + session.place}
      </div>
      {!receipt && state !== "Closed" && (
        <div>
          <Icon name="ClockBulk" size={19} />
          {state === "Scheduled"
            ? submissionOpens(session) >= formDeadline(session.endsAt)
              ? "The presenter can open submissions until 11:59 PM PT"
              : "Submissions open at " +
                clock(submissionOpens(session)) +
                " PT or earlier with presenter approval"
            : "Submit by " + clock(formDeadline(session.endsAt) - 1) + " PT"}
        </div>
      )}
      {!receipt && session.excluded && (
        <small>
          The current program requires in-person attendance. This online
          attendance will still be saved.
        </small>
      )}
    </header>
  );
}
export function Unavailable({ failed = false }: { failed?: boolean }) {
  return (
    <Frame>
      <div className="is-unavailable">
        <h1>{failed ? "Can’t load this session" : "Session unavailable"}</h1>
        <p>
          {failed
            ? "Check your connection and try again."
            : "Ask the presenter for the current QR code."}
        </p>
        <Button variant="secondary" onClick={() => location.reload()}>
          Try again
        </Button>
      </div>
    </Frame>
  );
}
