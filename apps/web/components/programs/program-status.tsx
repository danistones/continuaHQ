import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";
import type { ProgramViewState } from "./types";

const COPY: Record<Exclude<ProgramViewState, "success">, { title: string; icon: "search" | "folder" | "x" | "lock" }> = {
  loading: { title: "Loading programs", icon: "search" },
  empty: { title: "No published programs", icon: "folder" },
  error: { title: "Programs could not be loaded", icon: "x" },
  "not-found": { title: "Program not found", icon: "folder" },
  "permission-denied": { title: "You do not have access", icon: "lock" },
};

export function ProgramStatus({
  state,
  title,
  children,
  action,
}: {
  state: Exclude<ProgramViewState, "success">;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const copy = COPY[state];
  return (
    <section
      role={state === "error" || state === "permission-denied" || state === "not-found" ? "alert" : "status"}
      aria-live="polite"
      className="program-enter rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-fu-accent">
          <Icon name={copy.icon} size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-medium text-fu-ink">{title ?? copy.title}</h2>
          <div className="mt-2 text-sm leading-6 text-fu-body">{children}</div>
          {action ? <div className="mt-4">{action}</div> : null}
        </div>
      </div>
    </section>
  );
}
