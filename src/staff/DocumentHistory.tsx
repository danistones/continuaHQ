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
            ? "Previous note status changed"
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
                <span>{note.message}</span>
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
