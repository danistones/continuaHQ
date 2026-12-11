import type { ReactNode } from "react";
import { Badge } from "@ingot/badge";
import { EmptyState } from "@ingot/empty-state";

export type AuthState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied"
  | "idle";

const TONE = {
  loading: "neutral",
  empty: "neutral",
  success: "positive",
  error: "negative",
  incomplete: "warning",
  "permission-denied": "negative",
} as const;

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
  return (
    <section role={state === "error" || state === "permission-denied" ? "alert" : "status"} aria-live="polite">
      <div className="mb-2">
        <Badge tone={TONE[state]}>{state.replace("-", " ")}</Badge>
      </div>
      <EmptyState
        icon={state === "permission-denied" ? "lock" : state === "success" ? "check" : "folder"}
        title={title ?? "Status"}
        description={typeof children === "string" ? children : ""}
        action={action}
      />
      {typeof children === "string" ? null : <div className="mt-2 text-sm leading-6 text-fu-body">{children}</div>}
    </section>
  );
}
