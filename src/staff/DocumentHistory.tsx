import { useEffect, useState } from "react";
import { Icon, Tooltip } from "../ui";
import type { ReviewFile } from "../../convex/reviewModel";

type Activity = NonNullable<ReviewFile["activity"]>[number];
export function ReviewTime({
  at,
  by,
  action,
}: {
  at: number;
  by: string;
  action: string;
}) {
  const time = new Date(at).toLocaleString();
  const description = action + " · " + by + " · " + time;
  return (
    <Tooltip content={description}>
      <button
        type="button"
        className="ar-time"
        aria-label={description}
        onClick={(e) => e.stopPropagation()}
      >
        <Icon name="ClockBulk" size={16} />
      </button>
    </Tooltip>
  );
}
export function describe(event: Activity) {
  return {
    approve: "Pre-approved document",
    decline: "Pre-declined document",
    clear: "Undid document decision",
    comment: event.area ? "Added highlight" : "Added comment",
    highlight: "Added highlight",
    deleteAnnotation: "Scheduled removal",
    cancelDelete: "Canceled removal",
    deleted: "Deleted annotation",
    redacted: "Removed content",
    resolve: "Resolved highlight",
    reopenNote: "Reopened highlight",
    removeHighlight: "Removed highlight",
    restoreHighlight: "Restored highlight",
    resizeHighlight: "Resized highlight",
  }[event.action];
}
export function DocumentHistory({
  file,
  show,
}: {
  file: ReviewFile;
  show: (id: number) => void;
}) {
  const notes = new Map(file.notes?.map((n) => [n.revision, n]));
  return (
    <section className="ar-notes ar-file-history" aria-label="Document history">
      {!file.activity?.length && <p>No document activity yet.</p>}
      {file.activity?.map((event) => {
        const note = event.noteRevision
          ? notes.get(event.noteRevision)
          : undefined;
        const action =
          (event.action === "resolve" || event.action === "reopenNote") &&
          !note?.area &&
          !note?.highlightRemoved
            ? "Previous comment status changed"
            : describe(event);
        return (
          <article key={event.revision}>
            <div className="ar-note-head">
              <b>{action}</b>
              <ReviewTime at={event.at} by={event.reviewer} action={action} />
            </div>
            <p>
              {event.reviewer}
              {event.area ? " · Page " + event.area.page : ""}
            </p>
            {note && (
              <button
                type="button"
                className="ar-history-link"
                onClick={() => show(note.revision)}
              >
                <span>
                  {note.message || "Highlight on page " + note.area?.page}
                </span>
                <Icon name="arrow-up-right" size={14} />
              </button>
            )}
            {event.reason && <p>{event.reason}</p>}
          </article>
        );
      })}
    </section>
  );
}

export function DecisionTime({ file }: { file: ReviewFile }) {
  const decision = file.activity?.find((e) =>
    ["approve", "decline", "clear"].includes(e.action),
  );
  return decision && decision.action === file.decision?.action ? (
    <ReviewTime
      by={decision.reviewer}
      at={decision.at}
      action={describe(decision)}
    />
  ) : null;
}

export function PendingRemoval({
  entry,
  undo,
  disabled,
}: {
  entry: NonNullable<ReviewFile["pendingDeletes"]>[number];
  undo: () => void;
  disabled: boolean;
}) {
  const [now, tick] = useState(Date.now);
  const remaining = Math.max(0, Math.ceil((entry.expiresAt - now) / 1000));
  const active = remaining > 0;
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => tick(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [active]);
  if (!active) return null;
  return (
    <div className="ar-removal">
      <span title={"Removed by " + entry.by}>
        {entry.highlight ? "Highlight" : "Comment"} removed
      </span>
      <button
        type="button"
        disabled={disabled}
        aria-label={"Undo deletion " + entry.revision}
        onClick={undo}
      >
        Undo · {Math.floor(remaining / 60)}:
        {String(remaining % 60).padStart(2, "0")}
      </button>
    </div>
  );
}
