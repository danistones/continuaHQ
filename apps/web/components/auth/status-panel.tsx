import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";

export type AuthState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied"
  | "idle";

const COPY: Record<Exclude<AuthState, "idle">, { title: string; icon: "search" | "check" | "lock" | "mail" | "user" }> = {
  loading: { title: "Loading", icon: "search" },
  empty: { title: "Nothing here yet", icon: "folder" as "search" },
  success: { title: "Done", icon: "check" },
  error: { title: "Something went wrong", icon: "x" as "search" },
  incomplete: { title: "Finish setting up this account", icon: "user" },
  "permission-denied": { title: "You do not have access", icon: "lock" },
};

export function StatusPanel({
  state,
  title,
  children,
  action,
}: {
  state: Exclude<AuthState, "idle">;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const copy = COPY[state];
  const iconName =
    state === "empty"
      ? "folder"
      : state === "error"
        ? "x"
        : state === "success"
          ? "check"
          : state === "permission-denied"
            ? "lock"
            : state === "incomplete"
              ? "user"
              : "search";

  return (
    <section
      role={state === "error" || state === "permission-denied" ? "alert" : "status"}
      aria-live="polite"
      className="rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-card"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-fu-accent">
          <Icon name={iconName} size={20} />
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
