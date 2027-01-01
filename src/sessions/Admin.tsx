import { GridPending } from "../auth/SessionPending";
import type { KitService } from "./brand";
import { useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { internal } from "../../convex/_generated/api";
import { ConvexError } from "convex/values";
import {
  canOpenNow,
  submissionOpens,
  sessionWindow,
  sessionZone,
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
  DropdownMenu,
  Input,
  Badge,
  Icon,
  SegmentedControl,
} from "../ui";
import {
  Verify,
  Manual,
  Roster,
  PrintFlyers,
  FlyerCard,
  flyerLink,
} from "./Tools";
import { attendancePath, portals } from "../portalRoutes";
import {
  downloadAttendance,
  type IssuedRoster as AttendanceExport,
  type ConfirmExport,
} from "./workbook";
import { ExportHistory } from "./ExportHistory";
import { AdminAnalytics } from "./Analytics";
import type { Period, AttendanceReport } from "../../convex/sessionAnalytics";
import { clock, displayLink, sessionDate, useClock, useToken } from "./shared";

export type Row = FunctionReturnType<typeof internal.infoSessions.list>[number];
export type Challenge = { id: string; nonce: string; test: boolean };
export type ManualInput = {
  sessionId: string;
  revision: number;
  interestProgramId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
};
export type SessionActions = {
  schoolCode?: string;
  kit: KitService;
  exportRoster: (sessionId: string) => Promise<AttendanceExport>;
  confirmExport: ConfirmExport;
  exportHistory: (
    sessionId: string | undefined,
    cursor: string | null,
  ) => Promise<
    FunctionReturnType<typeof internal.collegeAttendance.exportHistory>
  >;
  previewRoster?: () => void;
  analytics: (days: Period) => Promise<AttendanceReport>;
  list: () => Promise<Row[]>;
  save: (args: {
    details: Details;
    revision: number;
    sessionId?: string;
  }) => Promise<unknown>;
  change: (args: {
    sessionId: string;
    revision: number;
    command: "activate" | "open" | "close" | "reopen";
  }) => Promise<unknown>;
  verify: (
    code: string,
  ) => Promise<FunctionReturnType<typeof internal.infoSessions.findCode>>;
  roster: (
    sessionId: string,
  ) => Promise<FunctionReturnType<typeof internal.infoSessions.roster>>;
  conversion: (
    id: string,
  ) => Promise<FunctionReturnType<typeof internal.infoSessions.conversion>>;
  begin: (input: ManualInput) => Promise<Challenge>;
  confirm: (request: {
    input: ManualInput;
    otp: string;
    id: string;
    nonce: string;
  }) => Promise<
    NonNullable<FunctionReturnType<typeof internal.infoSessions.addAttendee>>
  >;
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
function openHint(form: Details) {
  const w = sessionWindow(form);
  if (typeof w === "string") return "";
  return submissionOpens(w) >= formDeadline(w.endsAt)
    ? "This late session needs a manual opening before midnight."
    : "Automatic opening · " + clock(submissionOpens(w)) + " PT";
}
function Editor({
  prior,
  name,
  school,
  actions,
  close,
}: {
  prior?: Row;
  name: string;
  school: string;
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
      className="sw-modal is-dialog is-editor"
      title={prior ? "Edit information session" : "New information session"}
      description={
        name +
        " · Submissions open 90 minutes after the start or when you open them, and close at midnight Pacific." +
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
      <div className="is-editor-layout">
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
        <div
          className="is-preview-card"
          role="group"
          aria-label="Live flyer preview"
        >
          <div>
            <b>Flyer preview</b>
            <Badge tone="accent">Live</Badge>
          </div>
          <FlyerCard
            kit={actions.kit}
            flyer={{
              schoolCode: actions.schoolCode,
              details: form,
              school,
              program: name,
              href: flyerLink(prior?.token ?? null, !!actions.preview),
              sample: !!actions.preview,
            }}
          />
          <p>
            {prior?.token
              ? "Your existing QR code will keep working."
              : "The QR code will appear when you activate the session."}
          </p>
          {form.mode === "Online" && (
            <p>The private meeting link stays off printed flyers.</p>
          )}
          {prior?.openedAt && prior.details.date === form.date ? (
            <p>Submissions already opened manually.</p>
          ) : (
            typeof sessionWindow(form) !== "string" && <p>{openHint(form)}</p>
          )}
        </div>
      </div>
    </Dialog>
  );
}
export default function Admin({
  actions,
  name,
  school,
  notify,
}: {
  actions: SessionActions;
  name: string;
  school: string;
  notify: (message: string) => void;
}) {
  const [rows, setRows] = useState<Row[]>();
  const route = useToken();
  const analytics = route === "info-sessions/analytics";
  const [editor, edit] = useState<Row | "new">();
  const [verify, inspect] = useState(false);
  const [printing, print] = useState<Row>();
  const [audit, showAudit] = useState<Row | "all">();
  const [adding, add] = useState(false);
  const [expandedId, expand] = useState<string>();
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [manual, showLink] = useState("");
  const [refresh, bump] = useState(0);
  const now = useClock(
    Math.max(0, ...(rows ?? []).map((r) => r.openedAt ?? 0)),
  );
  const shown = useRef("");
  useEffect(() => {
    if (!actions.preview || !rows || route === shown.current) return;
    shown.current = route;
    showAudit(route === "exports" ? "all" : undefined);
    print(route === "flyers" ? rows.find((r) => r.token) : undefined);
  }, [route, rows, actions.preview]);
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
  async function change(
    row: Row,
    command: "activate" | "open" | "close" | "reopen",
  ) {
    if (
      command === "close" &&
      !window.confirm(
        "Close submissions now? The QR page and saved codes stay accessible. You can reopen before midnight Pacific on the session date.",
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
            : "QR page ready. Use the session menu to print flyers."
          : command === "open" || command === "reopen"
            ? command === "reopen" &&
              formDeadline(Date.now()) !== formDeadline(row.endsAt)
              ? "Submission schedule restored."
              : "Submissions are open."
            : "Submissions closed. The QR page stays available.",
      );
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  async function exportExcel(row: Row) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const data = await actions.exportRoster(row.id);
      if (data.session.id !== row.id || data.session.date !== row.details.date)
        throw new ConvexError("Session changed. Refresh and try again.");
      if (!(await downloadAttendance(data, actions.confirmExport))) {
        fail(
          "Download started. The export history could not confirm the start.",
        );
        return;
      }
      notify(
        "Excel download started · " +
          data.people.length +
          " " +
          (data.people.length === 1 ? "participant" : "participants"),
      );
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  async function copyCollege() {
    if (!actions.schoolCode) return;
    const url =
      (import.meta.env.DEV ? location.origin : portals.staff) +
      attendancePath(actions.schoolCode);
    try {
      await navigator.clipboard.writeText(url);
      showLink("");
      notify("College roster link copied. Staff sign-in required.");
    } catch {
      showLink(url);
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
  // Closing and reopening must leave the same row under the pointer.
  const today = new Date(now).toLocaleDateString("sv-SE", {
    timeZone: sessionZone,
  });
  const sorted = rows?.slice().sort((a, b) => {
    const past = a.details.date < today;
    if (past !== b.details.date < today) return past ? 1 : -1;
    return past ? b.startsAt - a.startsAt : a.startsAt - b.startsAt;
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
          label="School link"
          value={manual}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
      <section className="sw-panel is-admin">
        <div className="sw-head">
          <h2 className="sr-only">
            {analytics ? "Session analytics" : "Session schedule"}
          </h2>
          <SegmentedControl
            key={analytics ? "analytics" : "schedule"}
            className="is-views"
            options={["Schedule", "Analytics"]}
            defaultValue={analytics ? "Analytics" : "Schedule"}
            onChange={(next) => {
              location.hash =
                next === "Analytics"
                  ? "#info-sessions/analytics"
                  : "#info-sessions";
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            aria-label="Refresh attendance"
            onClick={() => update()}
          >
            <Icon name="Refresh" size={17} />
          </Button>
          <div className="ml-auto">
            <DropdownMenu
              trigger={
                <Button
                  size="sm"
                  trailing={<Icon name="chevron-down" size={16} />}
                >
                  Actions
                </Button>
              }
              items={[
                {
                  label: "New session",
                  icon: "plus",
                  onSelect: () => {
                    notify("");
                    edit("new");
                  },
                },
                {
                  label: "Add a student",
                  disabled: !rows,
                  icon: "plus",
                  onSelect: () => add(true),
                },
                {
                  label: actions.previewRoster
                    ? "College roster"
                    : "Copy college roster link",
                  icon: "Users",
                  disabled: !actions.schoolCode,
                  onSelect: () =>
                    actions.previewRoster
                      ? actions.previewRoster()
                      : void copyCollege(),
                },
                {
                  label: "Export history",
                  icon: "ClockBulk",
                  onSelect: () => showAudit("all"),
                },
                {
                  label: "Verify code",
                  icon: "UserCheckBulk",
                  onSelect: () => inspect(true),
                },
              ]}
            />
          </div>
        </div>
        {analytics ? (
          <AdminAnalytics load={actions.analytics} refresh={refresh} />
        ) : !sorted ? (
          !error && <GridPending label="Loading sessions" />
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
            const active = !!row.token;
            const region = "attendance-" + row.id;
            const hasAttendance = active && row.count > 0;
            const expanded = hasAttendance && expandedId === row.id;
            const toggle = () => expand(expanded ? undefined : row.id);
            const reopen =
              active && row.closed && now < formDeadline(row.endsAt);
            const openButton = active && canOpenNow(row, now);
            return (
              <article
                key={row.id}
                className={expanded ? "is-entry expanded" : "is-entry"}
              >
                <div
                  className={
                    "is-row" + (hasAttendance ? " is-interactive" : "")
                  }
                  onClick={
                    !hasAttendance
                      ? undefined
                      : (e) => {
                          if (
                            e.currentTarget.contains(e.target as Node) &&
                            !(e.target as HTMLElement).closest(
                              "button,a,.is-row-tools",
                            )
                          )
                            toggle();
                        }
                  }
                >
                  <div className="is-row-meta">
                    <div>
                      {hasAttendance ? (
                        <button
                          className="is-expander"
                          type="button"
                          onClick={toggle}
                          aria-expanded={expanded}
                          aria-controls={expanded ? region : undefined}
                        >
                          <Icon
                            name={expanded ? "chevron-down" : "chevron-right"}
                            size={18}
                          />
                          <b>{sessionName(row.details.name, name)}</b>
                        </button>
                      ) : (
                        <b>{sessionName(row.details.name, name)}</b>
                      )}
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
                    {active && row.details.date >= today && (
                      <p className="is-open-time">
                        {reopen
                          ? "Closed manually"
                          : status === "Open"
                            ? "Closes at midnight PT"
                            : submissionOpens(row) >= formDeadline(row.endsAt)
                              ? "Manual opening only"
                              : "Opens at " +
                                clock(submissionOpens(row)) +
                                " PT"}
                      </p>
                    )}
                  </div>
                  <div className="is-row-count">
                    {hasAttendance ? (
                      <button
                        onClick={toggle}
                        aria-label={
                          (expanded ? "Hide" : "Show") +
                          " attendance for " +
                          row.details.date
                        }
                        aria-expanded={expanded}
                      >
                        <strong>{row.count}</strong> attended
                      </button>
                    ) : (
                      active && (
                        <span>
                          <strong>0</strong> attended
                        </span>
                      )
                    )}
                  </div>
                  <div className={"is-row-tools" + (active ? " active" : "")}>
                    {!active ? (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => edit(row)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          disabled={busy || status === "Expired"}
                          onClick={() => void change(row, "activate")}
                        >
                          Activate
                        </Button>
                      </>
                    ) : (
                      <>
                        {openButton && (
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => void change(row, "open")}
                          >
                            Open submissions
                          </Button>
                        )}
                        {reopen && (
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => void change(row, "reopen")}
                          >
                            Reopen submissions
                          </Button>
                        )}
                        {live && !openButton && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={busy}
                            onClick={() => edit(row)}
                          >
                            Edit
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={
                            openButton || !live ? "secondary" : "primary"
                          }
                          className={
                            live && !openButton
                              ? "border border-transparent"
                              : undefined
                          }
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
                        <DropdownMenu
                          trigger={
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label="More session actions"
                            >
                              <Icon name="more-horizontal" size={17} />
                            </Button>
                          }
                          items={[
                            {
                              label: "Download Excel",
                              icon: "download",
                              disabled: busy,
                              onSelect: () => void exportExcel(row),
                            },
                            {
                              label: "Export history",
                              icon: "ClockBulk",
                              onSelect: () => showAudit(row),
                            },
                            {
                              label: "Print",
                              onSelect: () => print(row),
                            },
                            ...(openButton
                              ? [{ label: "Edit", onSelect: () => edit(row) }]
                              : []),
                            ...(!actions.preview
                              ? [
                                  {
                                    label: "Copy school link",
                                    onSelect: () => void copy(row.token!),
                                  },
                                ]
                              : []),
                            ...(live
                              ? [
                                  {
                                    label: "Close submissions",
                                    danger: true,
                                    disabled: busy,
                                    onSelect: () => void change(row, "close"),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </>
                    )}
                  </div>
                </div>
                {expanded && (
                  <Roster
                    row={row}
                    actions={actions}
                    refresh={refresh}
                    region={region}
                  />
                )}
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
          school={school}
          close={(message) => {
            edit(undefined);
            if (message) update(message);
          }}
        />
      )}
      {verify && <Verify actions={actions} close={() => inspect(false)} />}
      {audit && (
        <ExportHistory
          row={audit === "all" ? undefined : audit}
          load={actions.exportHistory}
          close={() => showAudit(undefined)}
        />
      )}
      {printing && (
        <PrintFlyers
          kit={actions.kit}
          close={() => print(undefined)}
          flyer={{
            schoolCode: actions.schoolCode,
            details: printing.details,
            program: name,
            school,
            href: flyerLink(printing.token, !!actions.preview),
            sample: !!actions.preview,
          }}
        />
      )}
      {adding && (
        <Manual
          rows={(rows ?? [])
            .filter(
              (r) =>
                r.token &&
                (r.startsAt <= now || !!r.openedAt) &&
                r.paths.length > 0,
            )
            .sort((a, b) => b.startsAt - a.startsAt)}
          actions={actions}
          name={name}
          refresh={(id) => {
            expand(id);
            update();
          }}
          close={() => add(false)}
        />
      )}
    </>
  );
}
