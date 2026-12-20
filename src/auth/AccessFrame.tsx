import type { ReactNode } from "react";
import { Icon } from "../ui";
import "./access.css";

export function AccessFrame({
  children,
  notice,
  home = "/",
}: {
  children: ReactNode;
  notice?: ReactNode;
  home?: string;
}) {
  return (
    <main className="access-frame">
      <div className="access-top">
        <a href={home}>
          <Icon name="ChevronLeft" size={16} />
          {home === "/" ? "Back to home" : "Back to gallery"}
        </a>
        {notice}
      </div>
      <div className="access-stack">
        <a className="access-brand" href="/" aria-label="Continua home">
          <img src="/mark.svg" width="40" height="40" alt="" />
          Continua
        </a>
        {children}
      </div>
    </main>
  );
}
