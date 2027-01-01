import { GridPending } from "../auth/SessionPending";
import { useEffect, useRef, useState } from "react";
import { Button, Dialog, Icon } from "../ui";
import type { Row, SessionActions } from "./Admin";
import { clock, sessionDate } from "./shared";

type Load = SessionActions["exportHistory"];
type Page = Awaited<ReturnType<Load>>;
const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "America/Los_Angeles",
});
const when = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  timeZone: "America/Los_Angeles",
});
export function ExportHistory({
  row,
  load,
  close,
}: {
  row?: Row;
  load: Load;
  close: () => void;
}) {
  const [page, set] = useState<Page>();
  const [cursors, move] = useState<(string | null)[]>([null]);
  const [busy, wait] = useState(true);
  const [failed, fail] = useState(false);
  const reader = useRef(load);
  reader.current = load;
  useEffect(() => {
    let live = true;
    wait(true);
    fail(false);
    void reader
      .current(row?.id, cursors.at(-1) ?? null)
      .then((result) => {
        if (live) set(result);
      })
      .catch(() => {
        if (live) fail(true);
      })
      .finally(() => {
        if (live) wait(false);
      });
    return () => {
      live = false;
    };
  }, [cursors, row?.id]);
  return (
    <Dialog
      open
      className="sw-modal is-dialog is-history"
      title="Export history"
      description={
        row
          ? sessionDate(row.startsAt) + " · " + clock(row.startsAt) + " PT"
          : "All sessions in this program"
      }
      onOpenChange={(open) => {
        if (!open) close();
      }}
      footer={
        <>
          <Button
            variant="ghost"
            size="sm"
            className="mr-auto"
            disabled={busy}
            leading={<Icon name="Refresh" size={16} />}
            onClick={() => move([null])}
          >
            Refresh
          </Button>
          {(cursors.length > 1 || page?.cursor) && (
            <>
              <Button
                variant="secondary"
                size="sm"
                disabled={busy || cursors.length === 1}
                onClick={() => move((c) => c.slice(0, -1))}
              >
                Newer
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={busy || !page?.cursor || failed}
                onClick={() => page?.cursor && move([...cursors, page.cursor])}
              >
                Older
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="is-log" data-private="" aria-busy={busy}>
        {busy ? (
          <GridPending label="Loading export history" />
        ) : failed ? (
          <p role="alert">History couldn’t load. Refresh to try again.</p>
        ) : !page?.entries.length ? (
          <p className="is-none">No roster exports recorded yet.</p>
        ) : (
          <>
            <table aria-label="Excel roster exports">
              <thead>
                <tr>
                  <th>Exported by</th>
                  {!row && <th>Session</th>}
                  <th>When (PT)</th>
                  <th>Participants</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {page.entries.map((item) => {
                  const at = item.startedAt ?? item.requestedAt;
                  return (
                    <tr key={item.id}>
                      <td data-label="Exported by">
                        <strong>{item.actor}</strong>
                        {item.email && <small>{item.email}</small>}
                      </td>
                      {!row && (
                        <td data-label="Session">
                          {item.title}
                          <small>
                            {date.format(item.startsAt)} ·{" "}
                            {clock(item.startsAt)}
                          </small>
                        </td>
                      )}
                      <td data-label="When (PT)">
                        <time dateTime={new Date(at).toISOString()}>
                          {date.format(at)}
                          <small>{when.format(at)}</small>
                        </time>
                      </td>
                      <td data-label="Participants">
                        {item.participants.toLocaleString("en-US")}
                      </td>
                      <td data-label="Status">
                        <span
                          className="is-log-status"
                          data-started={!!item.startedAt}
                        >
                          {item.startedAt ? "Started" : "Requested"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p>
              Started means the browser initiated a download. Requested means
              the start is unconfirmed.
            </p>
          </>
        )}
      </div>
    </Dialog>
  );
}
