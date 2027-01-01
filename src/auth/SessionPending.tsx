import { createElement } from "react";

// The loader lives outside React in index.html. Exchanging pending branches
// in a single commit keeps the same animation, including across redirects.
export function SessionPending() {
  return <span hidden data-session-pending="" />;
}

// Embedded waits use the preflight animation without covering a usable shell.
export function GridPending({
  label,
  size = "section",
}: {
  label: string;
  size?: "section" | "page";
}) {
  return (
    <div
      className="grid-pending"
      data-size={size}
      role="status"
      aria-label={label}
    >
      {createElement("continua-grid")}
    </div>
  );
}
