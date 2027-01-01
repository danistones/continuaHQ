import { useMemo, type ReactNode } from "react";
import { Button } from "../ui";
import { Frame, Overview, useClock, type Session } from "./shared";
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
  const now = useClock(session.openedAt);
  const closed = sessionState(session, now) === "Closed";
  const src = useMemo(
    () =>
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qrSvg(href, 16)),
    [href],
  );
  return (
    <Frame session={session} poster tools={tools}>
      <Overview layout="qr" session={session} now={now} />
      <section className="is-symbol">
        <h1>
          {closed ? "View your attendance code" : "Scan to record attendance"}
        </h1>
        <img
          src={src}
          alt={
            "QR code for " + (session.name || session.program) + " session form"
          }
        />
        {closed ? (
          <p>Submissions are closed. Scan to retrieve your saved code.</p>
        ) : onCheckIn ? (
          <p>Preview only. The QR code contains sample text.</p>
        ) : null}
        {onCheckIn ? (
          <Button onClick={onCheckIn}>Try student form</Button>
        ) : (
          <a href={href}>
            {closed ? "View saved code" : "Open form on this device"}
          </a>
        )}
      </section>
    </Frame>
  );
}
