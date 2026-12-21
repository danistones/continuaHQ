import { BrandMark } from "../BrandMark";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, IconButton } from "../ui";
import type { Intent } from "./emailCode";
import { CoastalMotion } from "./CoastalMotion";
import "./access.css";

const reducedMotion = "(prefers-reduced-motion: reduce)";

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
  const [moving, setMoving] = useState(
    () => !matchMedia(reducedMotion).matches,
  );
  useEffect(() => {
    const preference = matchMedia(reducedMotion);
    const changed = () => setMoving(!preference.matches);
    preference.addEventListener("change", changed);
    return () => preference.removeEventListener("change", changed);
  }, []);
  const action = moving ? "Pause background motion" : "Play background motion";
  return (
    <main className="access-frame" data-intent={intent}>
      {moving && <CoastalMotion intent={intent} />}
      <div className="access-top">
        <a href={home}>
          <Icon name="ChevronLeft" size={16} />
          {home === "/" ? "Back to home" : "Back to gallery"}
        </a>
        <div className="access-tools">
          {notice}
          <IconButton
            type="button"
            icon={moving ? "Pause" : "Play"}
            label={action}
            title={action}
            onClick={() => setMoving((current) => !current)}
          />
        </div>
      </div>
      <div className="access-stack">
        <a className="access-brand" href="/" aria-label="Continua home">
          <BrandMark size={38} />
          Continua
        </a>
        {children}
      </div>
    </main>
  );
}
