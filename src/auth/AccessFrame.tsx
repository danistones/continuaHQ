import type { ReactNode } from "react";
import { Icon } from "../ui";
import type { Intent } from "./emailCode";
import "./access.css";

export function AccessFrame({
  intent,
  children,
  notice,
  home = "/",
}: {
  intent: Intent;
  children: ReactNode;
  notice?: ReactNode;
  home?: string;
}) {
  return (
    <main className="access-frame" data-intent={intent}>
      <div className="access-top">
        <a href={home}>
          <Icon name="ChevronLeft" size={16} />
          {home === "/" ? "Back to home" : "Back to gallery"}
        </a>
        {notice}
      </div>
      <div className="access-stack">
        <a className="access-brand" href="/" aria-label="Continua home">
          <img src="/access-mark.svg" width="38" height="38" alt="" />
          Continua
        </a>
        {children}
      </div>
    </main>
  );
}
