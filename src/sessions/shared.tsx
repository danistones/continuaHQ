import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { FunctionReturnType, FunctionArgs } from "convex/server";
import type { api } from "../../convex/_generated/api";
import {
  sessionZone,
  sessionState,
  submissionOpens,
  formDeadline,
} from "../../convex/sessionModel";
import { photoStyle, positionsOf, readable, type Appearance } from "./brand";
import { BrandMark } from "../BrandMark";
import { CollegeIdentity } from "./CollegeIdentity";
import { Icon, Button } from "../ui";
import "./sessions.css";

export type Session = NonNullable<
  FunctionReturnType<typeof api.infoSessions.show>
> & { brand?: Appearance | null };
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
  session,
}: {
  children: ReactNode;
  tools?: ReactNode;
  poster?: boolean;
  session?: Session;
}) {
  if (!session)
    return (
      <main className="is-frame">
        <div className="is-bar">
          <span>
            <BrandMark size={30} />
            Continua
          </span>
        </div>
        <div className="is-body">{children}</div>
      </main>
    );
  return (
    <main
      className={"ci-page is-frame" + (poster ? " is-poster" : "")}
      data-school={session.schoolCode}
      data-photo={session.brand?.photo ? "true" : undefined}
      style={
        session.brand
          ? ({
              "--ci-red": session.brand.color,
              "--ci-accent": readable(session.brand.color),
            } as CSSProperties)
          : undefined
      }
    >
      <header className="ci-bar">
        <CollegeIdentity
          school={session.school}
          code={session.schoolCode}
          logo={session.brand?.logo}
        />
        {tools}
      </header>
      <div className="is-body">{children}</div>
      <footer className="ci-foot">
        Powered by <BrandMark size={16} />
        <b>Continua</b>
      </footer>
    </main>
  );
}
export function Overview({
  layout = "form",
  session,
  now,
  receipt,
}: {
  session: Session;
  now: number;
  receipt?: Receipt;
  layout?: "qr" | "form";
}) {
  const state = sessionState(session, now);
  return (
    <header className="ci-event">
      {session.brand?.photo && (
        <img
          className="ci-photo"
          src={session.brand.photo}
          alt=""
          style={photoStyle(positionsOf(session.brand)[layout])}
        />
      )}
      <div className="ci-inner">
        <h2>{session.name || session.program}</h2>
        {session.brand?.headline && (
          <p className="ci-headline">{session.brand.headline}</p>
        )}
        <div className="ci-details">
          <div>
            <Icon name="CalendarCheckBulk" size={22} />
            <span>
              {sessionDate(
                receipt?.attendedOn
                  ? Date.parse(receipt.attendedOn + "T12:00:00Z")
                  : session.startsAt,
              )}
            </span>
          </div>
          {!receipt && (
            <div>
              <Icon name="ClockBulk" size={22} />
              <span>
                {clock(session.startsAt)} – {clock(session.endsAt)} PT
              </span>
            </div>
          )}
          <div>
            <Icon name="MapPinBulk" size={22} />
            <span>
              {receipt
                ? (receipt.mode ?? session.mode)
                : [session.mode, session.place].filter(Boolean).join(" · ")}
            </span>
          </div>
        </div>
        {!receipt && (
          <div className="ci-state" data-open={state === "Open"} role="status">
            {state === "Closed"
              ? "Submissions closed"
              : state === "Open"
                ? "Open until 11:59 PM PT"
                : submissionOpens(session) >= formDeadline(session.endsAt)
                  ? "Your presenter will open the form"
                  : "Opens at " +
                    clock(submissionOpens(session)) +
                    " PT or when your presenter opens it"}
          </div>
        )}
        {!receipt && session.excluded && (
          <small>
            This program requires in-person attendance. Your online visit will
            still be recorded.
          </small>
        )}
      </div>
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
