import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { HighlightBox } from "./HighlightBox";
import { DocumentHistory, ReviewTime, describe } from "./DocumentHistory";
import { ConvexError } from "convex/values";
import { GridPending } from "../auth/SessionPending";
import { Button, Dialog, DropdownMenu, Icon, IconButton, Tooltip } from "../ui";
import type { ReviewFile } from "../../convex/reviewModel";
import { eventTitles, type DocumentEvent } from "../../convex/profileEvent";
const loadReader = () => import("../points/PdfReader");
const Reader = lazy(loadReader);
// Only warm the viewer code. Reading a file still requires an explicit open.
function prepareReader() {
  void loadReader().catch(() => {});
}
type Area = NonNullable<DocumentEvent["area"]>;
export type Mode = "open" | "highlight";
export type Write = (event: DocumentEvent, revision: number) => Promise<void>;
export type Download = (annotated: boolean) => void;
type FileControls = { file: ReviewFile; download?: Download; busy: boolean };

function Downloads({ file, download, busy }: FileControls) {
  if (!download) return null;
  const label = "Download " + file.label;
  const trigger = (
    <IconButton
      type="button"
      icon="download"
      label={label}
      title={label}
      className="ar-icon"
      size="sm"
      disabled={busy}
    />
  );
  if (!file.notes?.length)
    return (
      <IconButton
        type="button"
        icon="download"
        label={label}
        title={label}
        className="ar-icon"
        size="sm"
        disabled={busy}
        onClick={() => download(false)}
      />
    );
  return (
    <DropdownMenu
      trigger={trigger}
      items={[
        {
          label: "Original PDF",
          icon: "FileTypePdfBulk",
          onSelect: () => download(false),
        },
        {
          label: "Staff copy with highlights and notes",
          icon: "Pencil",
          onSelect: () => download(true),
        },
      ]}
    />
  );
}
export function FileActions({
  file,
  edit,
  open,
  download,
  busy,
}: FileControls & { edit: boolean; open: (mode: Mode) => void }) {
  return (
    <div
      className="ar-tools"
      onPointerEnter={prepareReader}
      onFocus={prepareReader}
    >
      <Button
        variant="secondary"
        size="sm"
        aria-label={"Open " + file.label}
        onClick={() => open("open")}
      >
        Open
      </Button>
      {edit && (
        <Tooltip content="Highlight and comment">
          <IconButton
            type="button"
            label={"Highlight " + file.label}
            className="ar-icon"
            size="sm"
            icon="Pencil"
            onClick={() => open("highlight")}
          />
        </Tooltip>
      )}
      <Downloads file={file} busy={busy} download={download} />
    </div>
  );
}
function style(a: Area) {
  return {
    left: a.left * 100 + "%",
    top: a.top * 100 + "%",
    width: a.width * 100 + "%",
    height: a.height * 100 + "%",
  };
}
function point(e: PointerEvent<HTMLDivElement>) {
  const b = e.currentTarget.getBoundingClientRect();
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  return {
    x: clamp((e.clientX - b.left) / b.width),
    y: clamp((e.clientY - b.top) / b.height),
  };
}
const motion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? ("instant" as const)
    : ("smooth" as const);
export function FileDesk({
  file,
  load,
  write,
  revision,
  initial,
  page,
  search,
  close,
  download,
  busy: downloading,
  initialNote,
  downloadStatus,
}: FileControls & {
  load: () => Promise<ArrayBuffer>;
  write?: Write;
  revision: number;
  initial: Mode;
  page: number;
  search?: string;
  close: () => void;
  initialNote?: number;
  downloadStatus?: string;
}) {
  // Enter after mount and keep the PDF in place until the exit transition ends.
  const [isOpen, setOpen] = useState(false);
  useEffect(() => setOpen(true), []);
  const [mode, setMode] = useState<"open" | "comment" | "decline">("open");
  const [message, text] = useState(""),
    [error, setError] = useState(""),
    [busy, wait] = useState(false);
  const [area, setArea] = useState<Area>();
  // The tool stays active while the composer pauses pointer capture.
  const [highlighting, setHighlighting] = useState(initial === "highlight");
  const [picking, setPicking] = useState(false);
  const drawing = highlighting && (mode === "open" || picking);
  const [recent, setRecent] = useState<number>();
  const [history, showHistory] = useState(false);
  const [bounds, setBounds] = useState<Area>();
  const [focus, select] = useState<number | undefined>(initialNote),
    [hover, over] = useState<number>();
  useEffect(() => setBounds(undefined), [revision, focus]);
  const current = file.notes?.find((note) => note.revision === focus);
  const editable = mode === "open" && !current?.resolved ? current?.area : area;
  const region = bounds ?? editable;
  const decisionEvent = file.activity?.find(
    (e) =>
      e.action === "approve" || e.action === "decline" || e.action === "clear",
  );
  const [ready, loaded] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const start = useRef<{ x: number; y: number; pointer: number } | null>(null),
    base = useRef(revision);
  const root = useRef<HTMLDivElement>(null);
  const notes = file.notes ?? [],
    active = hover ?? focus,
    decision = file.decision?.action;
  const lastMark = notes.find((n) => n.revision === recent && n.area);
  const dirty = !!message.trim() || !!area;
  const reduced = () => motion() === "instant";
  function reset() {
    setMode("open");
    setError("");
    setArea(undefined);
    setBounds(undefined);
    setPicking(false);
    text("");
    start.current = null;
  }
  function discard(exit = false) {
    if (
      busy ||
      ((exit ? dirty : message.trim()) &&
        !window.confirm("Discard the unsaved note?"))
    )
      return;
    if (exit) setOpen(false);
    else reset();
  }
  function compose(next: "comment" | "decline") {
    showHistory(false);
    base.current = revision;
    setError("");
    setMode(next);
    select(undefined);
  }
  useEffect(() => {
    if (mode !== "open" && !drawing) textarea.current?.focus();
  }, [mode, drawing]);
  function highlight() {
    start.current = null;
    setError("");
    select(undefined);
    over(undefined);
    if (highlighting) {
      if (drawing) setArea(undefined);
      setHighlighting(false);
      setPicking(false);
      setRecent(undefined);
    } else {
      showHistory(false);
      setHighlighting(true);
      setPicking(mode === "comment" && !area);
    }
  }
  function undoDraft() {
    start.current = null;
    setArea(undefined);
    setError("");
    if (!message.trim()) {
      reset();
      showHistory(false);
      if (highlighting) root.current?.focus({ preventScroll: true });
    } else textarea.current?.focus();
  }
  async function save(
    action: DocumentEvent["action"],
    noteRevision?: number,
    resize?: { area: Area; revision: number },
  ) {
    if (!write || !file.key || busy || !ready) return;
    const changeMark =
      action === "removeHighlight" ||
      action === "restoreHighlight" ||
      action === "resolve" ||
      action === "reopenNote" ||
      action === "resizeHighlight";
    if (changeMark && (mode !== "open" || dirty || !noteRevision)) return;
    const direct = action === "clear" || action === "approve" || changeMark;
    const expected = resize?.revision ?? (direct ? revision : base.current);
    if (!direct && !message.trim()) return;
    if (expected !== revision) {
      setBounds(undefined);
      setError(
        "A colleague saved a change. Check the latest review before editing again.",
      );
      return;
    }
    wait(true);
    setError("");
    try {
      await write(
        {
          key: file.key,
          action,
          ...(changeMark ? { noteRevision } : {}),
          ...(resize ? { area: resize.area } : {}),
          ...(!direct ? { message: message.trim() } : {}),
          ...(action === "comment" && area ? { area } : {}),
        },
        expected,
      );
      reset();
      showHistory(false);
      if (highlighting) root.current?.focus({ preventScroll: true });
      if (action === "comment") {
        select(expected + 1);
        setRecent(highlighting && area ? expected + 1 : undefined);
        over(undefined);
      } else if (changeMark) {
        if (action !== "resizeHighlight") setRecent(undefined);
        select(noteRevision);
        over(undefined);
      }
    } catch (e) {
      setError(
        e instanceof ConvexError
          ? String(e.data)
          : "Couldn’t save the review. Check access and try again.",
      );
    } finally {
      setBounds(undefined);
      wait(false);
    }
  }
  function move(e: PointerEvent<HTMLDivElement>, n: number, done = false) {
    const o = start.current;
    if (!drawing || !o || o.pointer !== e.pointerId) return;
    const { x, y } = point(e),
      width = Math.abs(o.x - x),
      height = Math.abs(o.y - y);
    const ok = width > 0.005 && height > 0.003;
    setArea(
      ok
        ? {
            page: n,
            left: Math.min(x, o.x),
            top: Math.min(y, o.y),
            width,
            height,
          }
        : undefined,
    );
    if (done) {
      start.current = null;
      if (ok) {
        setPicking(false);
        setMode("comment");
        select(undefined);
      } else setError("Drag over a larger area.");
    }
  }
  function reveal(id: number, target: "mark" | "note", instant = false) {
    const el = root.current?.querySelector<HTMLElement>(
      "[data-" + target + '="' + id + '"]',
    );
    const box = el?.closest<HTMLElement>(
      target === "mark" ? ".pt-pages" : ".ar-notes",
    );
    if (!el || !box) return;
    const b = box.getBoundingClientRect(),
      r = el.getBoundingClientRect();
    const top =
      r.top < b.top + 14 || r.bottom > b.bottom - 10
        ? box.scrollTop +
          r.top -
          b.top -
          Math.max(16, (b.height - r.height) * 0.45)
        : box.scrollTop;
    const left =
      r.left < b.left + 6 || r.right > b.right - 6
        ? box.scrollLeft +
          r.left -
          b.left -
          Math.max(6, (b.width - r.width) * 0.5)
        : box.scrollLeft;
    if (top !== box.scrollTop || left !== box.scrollLeft)
      box.scrollTo({ top, left, behavior: instant ? "instant" : motion() });
  }
  useEffect(() => {
    if (!ready || focus === undefined || history) return;
    reveal(focus, "mark", focus === initialNote);
    reveal(focus, "note", focus === initialNote);
  }, [ready, focus, initialNote, notes.length, history]);
  const [origin, from] = useState<"note" | "mark">("note");
  useEffect(() => {
    if (hover === undefined || (drawing && origin === "mark")) return;
    const timer = setTimeout(
      () => reveal(hover, origin === "note" ? "mark" : "note"),
      reduced() ? 0 : 135,
    );
    return () => clearTimeout(timer);
  }, [hover, origin, drawing]);
  function pair(id: number, side: "mark" | "note") {
    const enter = () => {
      if (!drawing || side === "note") {
        over(id);
        from(side);
      }
    };
    const leave = () => over((prev) => (prev === id ? undefined : prev));
    return {
      "data-current": active === id,
      "data-muted": active !== undefined && active !== id,
      onPointerEnter: (e: PointerEvent) => {
        if (e.pointerType !== "touch") enter();
      },
      onPointerLeave: leave,
      onFocus: enter,
      onBlur: leave,
      onClick: () => {
        showHistory(false);
        select(id);
        reveal(id, side === "note" ? "mark" : "note");
      },
    };
  }
  const form = mode !== "open" && !drawing;
  const privateNote = mode === "comment";
  return (
    <Dialog
      open={isOpen}
      onOpenChangeComplete={(open) => {
        if (!open) close();
      }}
      placement="right"
      className={"ar-reader" + (write || notes.length ? " ar-desk" : "")}
      onOpenChange={(v) => {
        if (!v) discard(true);
      }}
      title={file.label}
    >
      <div
        className="ar-desk-body"
        ref={root}
        tabIndex={-1}
        data-drawing={drawing}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.defaultPrevented || busy) return;
          if (e.key === "Escape" && highlighting) {
            e.preventDefault();
            e.stopPropagation();
            highlight();
          } else if (
            drawing &&
            lastMark &&
            (e.metaKey || e.ctrlKey) &&
            !e.shiftKey &&
            e.key.toLowerCase() === "z" &&
            !start.current &&
            !(e.target instanceof HTMLTextAreaElement)
          ) {
            e.preventDefault();
            void save("removeHighlight", lastMark.revision);
          }
        }}
      >
        <div className="pt-reader">
          <Suspense fallback={<GridPending label="Preparing preview" />}>
            <Reader
              showIntegrity={false}
              load={load}
              onReady={() => loaded(true)}
              fact={{
                label: file.label,
                detail: "",
                usage: "review",
                page,
                search,
              }}
              overlay={
                write || notes.length
                  ? (n) => (
                      <>
                        {notes.map(
                          (note, i) =>
                            note.area?.page === n && (
                              <button
                                key={note.revision}
                                type="button"
                                className="ar-mark"
                                data-resolved={!!note.resolved}
                                data-editing={
                                  !!(
                                    write &&
                                    !form &&
                                    focus === note.revision &&
                                    !note.resolved
                                  )
                                }
                                style={style(
                                  bounds && !form && focus === note.revision
                                    ? bounds
                                    : note.area,
                                )}
                                disabled={drawing}
                                data-mark={note.revision}
                                {...pair(note.revision, "mark")}
                                aria-label={
                                  "Show note " +
                                  (notes.length - i) +
                                  " by " +
                                  note.reviewer
                                }
                                aria-pressed={focus === note.revision}
                              >
                                <span
                                  className="ar-pin"
                                  style={{
                                    top: note.area.top < 0.04 ? 0 : -11,
                                    right:
                                      note.area.left + note.area.width > 0.97
                                        ? 0
                                        : -9,
                                  }}
                                >
                                  {notes.length - i}
                                </span>
                              </button>
                            ),
                        )}
                        {area?.page === n && (
                          <div
                            className="ar-mark pending"
                            style={style(bounds ?? area)}
                          />
                        )}
                        {write &&
                          ready &&
                          !busy &&
                          !start.current &&
                          region?.page === n &&
                          (area ||
                            (current?.area && !current.resolved && !form)) && (
                            <HighlightBox
                              key={area ? "draft" : focus}
                              area={region}
                              revision={revision}
                              preview={setBounds}
                              commit={(next, expected) => {
                                if (area) {
                                  setArea(next);
                                  setBounds(undefined);
                                  textarea.current?.focus({
                                    preventScroll: true,
                                  });
                                } else if (current) {
                                  setBounds(next);
                                  void save(
                                    "resizeHighlight",
                                    current.revision,
                                    { area: next, revision: expected },
                                  );
                                }
                              }}
                            />
                          )}
                        {drawing && write && ready && !busy && (
                          <div
                            className="ar-draw"
                            aria-label={"Highlight area on page " + n}
                            onPointerDown={(e) => {
                              if (
                                e.button !== 0 ||
                                !e.isPrimary ||
                                start.current
                              )
                                return;
                              e.preventDefault();
                              e.currentTarget.setPointerCapture(e.pointerId);
                              setError("");
                              if (mode === "open") base.current = revision;
                              showHistory(false);
                              setBounds(undefined);
                              select(undefined);
                              over(undefined);
                              start.current = {
                                ...point(e),
                                pointer: e.pointerId,
                              };
                            }}
                            onPointerMove={(e) => move(e, n)}
                            onPointerUp={(e) => move(e, n, true)}
                            onPointerCancel={() => {
                              start.current = null;
                              setArea(undefined);
                            }}
                          />
                        )}
                      </>
                    )
                  : undefined
              }
            />
          </Suspense>
        </div>
        {(write || notes.length > 0) && (
          <div
            role="complementary"
            aria-label="Review and comments"
            className="ar-sidebar"
          >
            <section className="ar-controls">
              <div className="ar-line">
                <div className="ar-tools">
                  {write && (
                    <Button
                      size="sm"
                      variant={highlighting ? "primary" : "secondary"}
                      aria-pressed={highlighting}
                      disabled={!ready || busy || mode === "decline"}
                      onClick={highlight}
                      leading={
                        <Icon
                          name={highlighting ? "check" : "Pencil"}
                          size={15}
                        />
                      }
                    >
                      {highlighting ? "Stop highlighting" : "Highlight"}
                    </Button>
                  )}
                  {write && drawing && lastMark && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy || !ready}
                      aria-label="Undo last highlight"
                      onClick={() => save("removeHighlight", lastMark.revision)}
                    >
                      Undo
                    </Button>
                  )}
                  {write && !drawing && mode === "open" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!ready || busy}
                      leading={<Icon name="chat" size={16} />}
                      onClick={() => compose("comment")}
                    >
                      Comment
                    </Button>
                  )}
                </div>
                <Downloads
                  file={file}
                  busy={downloading || busy}
                  download={download}
                />
              </div>
              {drawing && (
                <p role="status" className="ar-draw-tip">
                  Drag on the PDF, then save your comment.
                </p>
              )}
              {form && write && (
                <div className="ar-compose" key={mode}>
                  <label>
                    {privateNote ? "Private comment" : "Reason for student"}
                    <textarea
                      ref={textarea}
                      maxLength={1000}
                      disabled={busy}
                      value={message}
                      rows={3}
                      placeholder={
                        privateNote
                          ? "Add a staff comment…"
                          : "What should the student correct?"
                      }
                      onChange={(e) => text(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          (e.metaKey || e.ctrlKey) &&
                          e.key === "Enter" &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          void save(mode);
                        }
                      }}
                    />
                  </label>
                  {privateNote && area && (
                    <button
                      type="button"
                      className="ar-highlight-action"
                      disabled={busy}
                      onClick={undoDraft}
                    >
                      Undo highlight
                    </button>
                  )}
                  {!privateNote && (
                    <p>
                      This removes the file from the estimate and shares your
                      reason with the student.
                    </p>
                  )}
                  <div className="ar-tools">
                    <Button
                      size="sm"
                      disabled={busy || !message.trim()}
                      variant={privateNote ? "primary" : "danger"}
                      onClick={() => save(mode)}
                    >
                      {busy
                        ? "Saving…"
                        : privateNote
                          ? "Save comment"
                          : "Pre-decline"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => discard()}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
              {!drawing && !form && write && (
                <div
                  className="ar-review-actions"
                  key={decision ?? "pending"}
                  aria-live="polite"
                >
                  {file.decision ? (
                    <>
                      <div className="ar-line">
                        <strong className="ar-state" data-state={decision}>
                          <Icon
                            name={decision === "approve" ? "check" : "x"}
                            size={17}
                          />
                          {eventTitles[file.decision.action]}
                        </strong>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy || !ready}
                          onClick={() => save("clear")}
                        >
                          Undo
                        </Button>
                      </div>
                      {decisionEvent &&
                        decisionEvent.action === file.decision.action && (
                          <div className="ar-actor">
                            <span>{decisionEvent.reviewer}</span>
                            <ReviewTime
                              by={decisionEvent.reviewer}
                              at={decisionEvent.at}
                              action={describe(decisionEvent)}
                            />
                          </div>
                        )}
                      {file.decision.message && <p>{file.decision.message}</p>}
                    </>
                  ) : (
                    <div className="ar-buttons">
                      <Button
                        size="sm"
                        disabled={busy || !ready}
                        variant="secondary"
                        leading={<Icon name="check" size={15} />}
                        onClick={() => save("approve")}
                      >
                        Pre-approve
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy || !ready}
                        variant="secondary"
                        leading={<Icon name="x" size={15} />}
                        onClick={() => compose("decline")}
                      >
                        Pre-decline
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {downloadStatus && <p role="status">{downloadStatus}</p>}
              {error && <p role="alert">{error}</p>}
            </section>
            <div className="ar-notes-heading">
              <strong>{history ? "Document history" : "Staff comments"}</strong>
              {!history && <span>{notes.length}</span>}
              <button
                type="button"
                className="ar-history-toggle"
                onClick={() => showHistory(!history)}
              >
                {history ? "Comments" : "History"}
              </button>
            </div>
            {history ? (
              <DocumentHistory
                file={file}
                show={(id) => {
                  showHistory(false);
                  select(id);
                  over(undefined);
                }}
              />
            ) : (
              <section className="ar-notes" aria-label="Staff comments">
                {!notes.length && <p>No staff comments yet.</p>}
                {notes.map((note, i) => {
                  const id = note.revision,
                    number = notes.length - i;
                  return (
                    <article key={id} data-note={id} {...pair(id, "note")}>
                      <div className="ar-note-head">
                        {note.area ? (
                          <span className="ar-pin" aria-hidden>
                            {number}
                          </span>
                        ) : (
                          <Icon name="chat" size={15} />
                        )}
                        <b>{note.reviewer}</b>
                        <ReviewTime
                          by={note.reviewer}
                          at={note.at}
                          action={
                            note.area || note.highlightRemoved
                              ? "Highlighted"
                              : "Commented"
                          }
                        />
                      </div>
                      <button
                        type="button"
                        className="ar-note-body"
                        aria-label={
                          (note.area
                            ? "Go to highlight " + number + ". "
                            : "") + note.message
                        }
                        aria-pressed={focus === id}
                      >
                        {note.message}
                      </button>
                      {note.area && (
                        <div
                          className="ar-actor"
                          data-resolved={!!note.resolved}
                        >
                          <span>
                            {note.resolved
                              ? "Resolved by " + note.resolved.by
                              : "Open highlight"}
                          </span>
                          {note.resolved && (
                            <ReviewTime
                              by={note.resolved.by}
                              at={note.resolved.at}
                              action="Resolved"
                            />
                          )}
                        </div>
                      )}
                      {note.highlightRemoved && <p>Highlight removed</p>}
                      {write && (note.area || note.highlightRemoved) && (
                        <div className="ar-note-actions">
                          {note.area && (
                            <button
                              type="button"
                              className="ar-highlight-action"
                              aria-label={
                                (note.resolved
                                  ? "Reopen highlight "
                                  : "Resolve highlight ") + number
                              }
                              disabled={
                                busy || !ready || mode !== "open" || dirty
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                void save(
                                  note.resolved ? "reopenNote" : "resolve",
                                  id,
                                );
                              }}
                            >
                              {note.resolved ? "Reopen" : "Resolve"}
                            </button>
                          )}

                          <button
                            type="button"
                            className="ar-highlight-action"
                            aria-label={
                              (note.highlightRemoved
                                ? "Restore highlight "
                                : "Remove highlight ") + number
                            }
                            disabled={
                              busy || !ready || mode !== "open" || dirty
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              void save(
                                note.highlightRemoved
                                  ? "restoreHighlight"
                                  : "removeHighlight",
                                id,
                              );
                            }}
                          >
                            {note.highlightRemoved
                              ? "Restore highlight"
                              : "Remove highlight"}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
