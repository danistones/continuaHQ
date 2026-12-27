import { useMemo, type ReactNode } from "react";
import { Button, Icon } from "../ui";
import {
  Frame,
  Overview,
  useClock,
  clock,
  sessionDate,
  type Session,
} from "./shared";
import { sessionState } from "../../convex/sessionModel";
import { qrSvg } from "./qr";

export function Poster({
  session,
  href,
  tools,
  onCheckIn,
}: {
  session: Session;
  href: string;
  tools?: ReactNode;
  onCheckIn?: () => void;
}) {
  const now = useClock();
  const closed = sessionState(session, now) === "Closed";
  const src = useMemo(
    () =>
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qrSvg(href, 16)),
    [href],
  );
  return (
    <Frame
      poster
      tools={
        tools ??
        (!closed && (
          <div className="is-actions">
            <a
              href={src}
              download={
                [
                  "Continua",
                  session.school,
                  session.name || session.program,
                  sessionDate(session.startsAt),
                  clock(session.startsAt),
                ]
                  .join("-")
                  .replace(/[^a-zA-Z0-9]+/g, "-") + ".svg"
              }
            >
              <Icon name="download" size={17} />
              Save QR
            </a>
            <Button variant="secondary" onClick={() => window.print()}>
              Print
            </Button>
          </div>
        ))
      }
    >
      <Overview session={session} now={now} />
      <section className="is-symbol">
        <h1>
          {closed
            ? "Submissions are closed"
            : onCheckIn
              ? "Sample QR page"
              : "Scan to submit your info"}
        </h1>
        {closed ? (
          <p>Contact the program if you need help confirming attendance.</p>
        ) : (
          <>
            <img
              src={src}
              alt={
                "QR code for " +
                (session.name || session.program) +
                " session form"
              }
            />
            <p>
              {onCheckIn
                ? "This sample QR contains text only. Use the button below to try the student form."
                : "At the end of the session, submit your details once to record attendance."}
            </p>
            {onCheckIn ? (
              <Button onClick={onCheckIn}>Try student form</Button>
            ) : (
              <a href={href}>Open form on this device</a>
            )}
          </>
        )}
      </section>
    </Frame>
  );
}
