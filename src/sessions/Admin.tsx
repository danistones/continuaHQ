import { useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { internal } from "../../convex/_generated/api";
import { ConvexError } from "convex/values";
import {
  sessionWindow,
  maxSessionName,
  sessionName,
  formDeadline,
  sessionState,
  type Details,
} from "../../convex/sessionModel";
import {
  Button,
  Dialog,
  EmptyState,
  Input,
  Badge,
  Icon,
  SegmentedControl,
  Skeleton,
} from "../ui";
import { clock, displayLink, sessionDate, useClock } from "./shared";

export type Row = FunctionReturnType<typeof internal.infoSessions.list>[number];
export type SessionActions = {
  list: () => Promise<Row[]>;
  save: (args: {
    details: Details;
    revision: number;
    sessionId?: string;
  }) => Promise<unknown>;
  change: (args: {
    sessionId: string;
    revision: number;
    command: "activate" | "close";
  }) => Promise<unknown>;
  verify: (sessionId: string, code: string) => Promise<number | null>;
  preview?: (row: Row) => void;
};
const blank: Details = {
  date: "",
  start: "",
  end: "",
  mode: "In person",
  place: "",
  link: "",
};
function errorText(e: unknown) {
  return e instanceof ConvexError
    ? String(e.data)
    : "Couldn’t reach the session service. Try again.";
}
function Editor({
  prior,
  name,
  actions,
  close,
}: {
  prior?: Row;
  name: string;
  actions: SessionActions;
  close: (message?: string) => void;
}) {
  const [form, set] = useState<Details>(() => ({
    ...(prior?.details ?? blank),
    name: sessionName(prior?.details.name, name),
  }));
  const [error, fail] = useState("");
  const [saving, wait] = useState(false);
  const patch = (edit: Partial<Details>) => {
    fail("");
    set({ ...form, ...edit });
  };
  const online = form.mode === "Online";
  async function save() {
    const times = sessionWindow(form);
    if (typeof times === "string") return fail(times);
    if (formDeadline(times.endsAt) <= Date.now())
      return fail("Choose a session whose form is still open.");
    wait(true);
    try {
      await actions.save({
        details: {
          ...form,
          name: sessionName(form.name, name) === name ? "" : form.name?.trim(),
        },
        revision: prior?.revision ?? 0,
        sessionId: prior?.id,
      });
      close(
        prior?.token
          ? "Session updated. The school’s QR code and existing receipts still work."
          : "Draft saved. Activate the session to create the school’s QR page.",
      );
    } catch (e) {
      fail(errorText(e));
      wait(false);
    }
  }
  return (
    <Dialog
      open
      className="sw-modal is-dialog"
      title={prior ? "Edit information session" : "New information session"}
      description={
        name +
        " · Submissions close at 11:59 PM Pacific on the session date." +
        (prior?.token
          ? " The QR code stays the same. Previous submissions keep their original date and format."
          : " Share the QR at the end.")
      }
      onOpenChange={(o) => {
        if (!o && !saving) close();
      }}
      footer={
        <>
          <Button variant="secondary" disabled={saving} onClick={() => close()}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={save}>
            {saving ? "Saving…" : prior?.token ? "Save changes" : "Save draft"}
          </Button>
        </>
      }
    >
      <fieldset disabled={saving} className="is-fields">
        <Input
          label="Session name"
          maxLength={maxSessionName}
          placeholder={name}
          value={form.name ?? ""}
          hint="Leave blank to use the program name."
          onChange={(e) => patch({ name: e.target.value })}
        />
        <Input
          type="date"
          label="Session date"
          value={form.date}
          onChange={(e) => patch({ date: e.target.value })}
        />
        <div className="is-pair">
          <Input
            type="time"
            label="Start time"
            value={form.start}
            onChange={(e) => patch({ start: e.target.value })}
          />
          <Input
            type="time"
            label="End time"
            value={form.end}
            onChange={(e) => patch({ end: e.target.value })}
          />
        </div>
        <div className="grid gap-2">
          <span>Format</span>
          <SegmentedControl
            options={["In person", "Online"]}
            defaultValue={form.mode}
            onChange={(mode) =>
              patch({
                mode: mode === "Online" ? "Online" : "In person",
                place: "",
                link: "",
              })
            }
          />
        </div>
        <Input
          label={online ? "Meeting platform" : "Location"}
          placeholder={online ? "Zoom" : "Building and room"}
          maxLength={180}
          value={form.place}
          onChange={(e) => patch({ place: e.target.value })}
        />
        {online && (
          <Input
            type="url"
            label="Meeting link"
            maxLength={2048}
            placeholder="https://"
            value={form.link}
            onChange={(e) => patch({ link: e.target.value })}
            hint="Only signed-in students with the form link can see this URL."
          />
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
    </Dialog>
  );
}
function Verify({
  row,
  actions,
  close,
}: {
  row: Row;
  actions: SessionActions;
  close: () => void;
}) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, wait] = useState(false);
  return (
    <Dialog
      open
      className="sw-modal is-dialog"
      title="Verify attendance"
      description={
        sessionDate(row.startsAt) + " · " + clock(row.startsAt) + " PT"
      }
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <form
        className="is-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            const at = await actions.verify(row.id, code);
            setMessage(
              at
                ? "Confirmed · Submitted at " + clock(at) + " PT."
                : "No submission matches this code for this session.",
            );
          } catch (e) {
            setMessage(errorText(e));
          } finally {
            wait(false);
          }
        }}
      >
        <Input
          label="Student confirmation code"
          autoComplete="off"
          data-private=""
          value={code}
          maxLength={16}
          placeholder="XXXX-XXXX-XXXX"
          readOnly={busy}
          onChange={(e) => {
            setCode(e.target.value.replace(/[–—]/g, "-"));
            setMessage("");
          }}
        />
        <Button disabled={busy || !code.trim()}>
          {busy ? "Checking…" : "Verify code"}
        </Button>
        {message && <div role="status">{message}</div>}
      </form>
    </Dialog>
  );
}

export default function Admin({
  actions,
  name,
  notify,
}: {
  actions: SessionActions;
  name: string;
  notify: (message: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>();
  const [editor, edit] = useState<Row | "new">();
  const [verify, inspect] = useState<Row>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [manual, showLink] = useState("");
  const [refresh, bump] = useState(0);
  const now = useClock();
  const list = useRef(actions.list);
  list.current = actions.list;
  useEffect(() => {
    let current = true,
      loading = false;
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const next = await list.current();
        if (current) setRows(next);
      } catch (e) {
        if (current) fail(errorText(e));
      } finally {
        loading = false;
      }
    };
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 20000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [refresh]);
  function update(message = "") {
    notify(message);
    fail("");
    showLink("");
    bump((v) => v + 1);
  }
  async function change(row: Row, command: "activate" | "close") {
    if (
      command === "close" &&
      !window.confirm(
        "Close the form now? Students will keep their receipts. This QR code cannot be reopened.",
      )
    )
      return;
    fail("");
    wait(true);
    try {
      await actions.change({
        sessionId: row.id,
        revision: row.revision,
        command,
      });
      update(
        command === "activate"
          ? actions.preview
            ? "Sample QR page ready. Open the page to try the student form."
            : "QR page ready. Open the page to present, print or download the code."
          : "Form closed.",
      );
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  async function copy(token: string) {
    const url = displayLink(token);
    try {
      await navigator.clipboard.writeText(url);
      showLink("");
      notify("School display link copied.");
    } catch {
      showLink(url);
    }
  }
  const state = (r: Row) =>
    r.token
      ? sessionState(r, now)
      : formDeadline(r.endsAt) <= now
        ? "Expired"
        : "Draft";
  const sorted = rows?.slice().sort((a, b) => {
    const rank = (r: Row) =>
      ["Open", "Scheduled", "Draft", "Closed", "Expired"].indexOf(state(r));
    return (
      rank(a) - rank(b) || (a.startsAt - b.startsAt) * (rank(a) >= 3 ? -1 : 1)
    );
  });
  return (
    <>
      {error && (
        <div className="is-actions" role="alert">
          {error}
          <Button size="sm" variant="secondary" onClick={() => update()}>
            Refresh
          </Button>
        </div>
      )}
      {manual && (
        <Input
          label="School display link"
          value={manual}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
      <section className="sw-panel is-admin">
        <div className="sw-head">
          <h2>Session schedule</h2>
          <Button
            size="sm"
            variant="ghost"
            aria-label="Refresh attendance"
            onClick={() => update()}
          >
            <Icon name="Refresh" size={17} />
          </Button>
          <Button
            className="ml-auto"
            size="sm"
            leading={<Icon name="plus" size={16} />}
            onClick={() => {
              notify("");
              edit("new");
            }}
          >
            New session
          </Button>
        </div>
        {!sorted ? (
          !error && <Skeleton />
        ) : !sorted.length ? (
          <EmptyState
            icon="CalendarCheckBulk"
            title="No sessions yet"
            description="Schedule an information session for this program, then activate it to get a QR code."
          />
        ) : (
          sorted.map((row) => {
            const status = state(row),
              live = status === "Open" || status === "Scheduled";
            return (
              <article key={row.id} className="is-row">
                <div className="is-row-meta">
                  <div>
                    <b>{sessionName(row.details.name, name)}</b>
                    <Badge
                      tone={
                        status === "Open"
                          ? "positive"
                          : status === "Scheduled"
                            ? "accent"
                            : "neutral"
                      }
                    >
                      {status}
                    </Badge>
                  </div>
                  <p>
                    {sessionDate(row.startsAt)} · {clock(row.startsAt)} –{" "}
                    {clock(row.endsAt)} PT
                  </p>
                  <p>
                    {row.details.mode} · {row.details.place}{" "}
                    {row.details.link && !actions.preview && (
                      <a
                        href={row.details.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Meeting link
                      </a>
                    )}
                  </p>
                </div>
                <div className="is-row-count">
                  {row.token && (
                    <>
                      <strong>{row.count}</strong> submitted
                    </>
                  )}
                </div>
                <div className="is-row-tools">
                  {(!row.token || live) && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => edit(row)}
                    >
                      Edit
                    </Button>
                  )}
                  {!row.token ? (
                    <Button
                      disabled={busy || status === "Expired"}
                      size="sm"
                      onClick={() => void change(row, "activate")}
                    >
                      Activate
                    </Button>
                  ) : (
                    <>
                      {live && (
                        <>
                          <Button
                            size="sm"
                            onClick={() =>
                              actions.preview
                                ? actions.preview(row)
                                : window.open(
                                    displayLink(row.token!),
                                    "_blank",
                                    "noopener,noreferrer",
                                  )
                            }
                          >
                            Open QR page
                          </Button>
                          {!actions.preview && (
                            <Button
                              size="sm"
                              variant="secondary"
                              leading={<Icon name="copy" size={15} />}
                              onClick={() => void copy(row.token!)}
                            >
                              Copy school link
                            </Button>
                          )}
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => inspect(row)}
                      >
                        Verify code
                      </Button>
                      {live && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void change(row, "close")}
                        >
                          Close form
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
      {editor && (
        <Editor
          actions={actions}
          prior={editor === "new" ? undefined : editor}
          name={name}
          close={(message) => {
            edit(undefined);
            if (message) update(message);
          }}
        />
      )}
      {verify && (
        <Verify
          row={verify}
          actions={actions}
          close={() => inspect(undefined)}
        />
      )}
    </>
  );
}
