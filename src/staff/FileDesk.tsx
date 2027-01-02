import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { changed } from "./placement";
import { HighlightBox, useHighlightDrag } from "./HighlightBox";
import { PendingRemoval, ReviewTime, describe } from "./DocumentHistory";
import { ConvexError } from "convex/values";
import { GridPending } from "../auth/SessionPending";
import { Button, Dialog, Icon, IconButton, Tooltip, Tabs } from "../ui";
import type { ReviewFile } from "../../convex/reviewModel";
import { eventTitles, type DocumentEvent } from "../../convex/profileEvent";
const loadReader = () => import("../points/PdfReader");
const Reader = lazy(loadReader);
// Only warm the viewer code. Reading a file still requires an explicit open.
export function prepareReader() {
  void loadReader().catch(() => {});
}
type Area = NonNullable<DocumentEvent["area"]>;
export type Mode = "open" | "highlight";
export type Write = (event: DocumentEvent, revision: number) => Promise<void>;
export type Download = (annotated: boolean) => void;
type FileControls = { file: ReviewFile; download?: Download; busy: boolean };

function Downloads({
  file,
  download,
  busy,
  compact,
}: FileControls & { compact?: boolean }) {
  if (!download) return null;
  const original = "Download original PDF for " + file.label;
  const annotated = "Download annotated PDF for " + file.label;
  const action = <Icon name="download" size={15} />;
  return (
    <div className={compact ? "ar-file-downloads" : "ar-pdf-downloads"}>
      {compact ? (
        <Tooltip content="Download original PDF">
          <IconButton
            type="button"
            icon="download"
            label={original}
            className="ar-icon"
            size="sm"
            disabled={busy}
            onClick={() => download(false)}
          />
        </Tooltip>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label={original}
          leading={action}
          disabled={busy}
          onClick={() => download(false)}
        >
          Original PDF
        </Button>
      )}
      {!!file.notes?.length && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="ar-annotated"
          aria-label={annotated}
          title="Download a staff copy with saved comments and highlights"
          leading={action}
          disabled={busy}
          onClick={() => download(true)}
        >
          Annotated PDF
        </Button>
      )}
    </div>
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
    <div className="ar-tools">
      {edit && (
        <Tooltip content="Highlight document">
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
      <Downloads file={file} busy={busy} download={download} compact />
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

  const [recent, setRecent] = useState<number>();
  const moveRegion = useHighlightDrag();
  const [placement, stage] = useState<{
    id: number;
    area: Area;
    revision: number;
  }>();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved) return;
    const timeout = window.setTimeout(() => setSaved(false), 1800);
    return () => window.clearTimeout(timeout);
  }, [saved]);
  const [group, choose] = useState<"highlights" | "comments">(() =>
    initial === "highlight" ||
    (initialNote
      ? file.notes?.find((n) => n.revision === initialNote)
      : file.notes?.[0]
    )?.area
      ? "highlights"
      : "comments",
  );
  const [bounds, setBounds] = useState<Area>();
  const [focus, select] = useState<number | undefined>(initialNote),
    [hover, over] = useState<number>();
  const drawing = highlighting && !placement && (mode === "open" || picking);
  useEffect(() => {
    if (placement && placement.revision !== revision && !busy) {
      stage(undefined);
      setBounds(undefined);
      setError(
        "The review changed. Check the latest position before editing again.",
      );
    }
  }, [revision, placement, busy]);
  const current = file.notes?.find((note) => note.revision === focus);
  const editable = mode === "open" && !current?.resolved ? current?.area : area;
  const region = bounds ?? placement?.area ?? editable;
  function moveStart(id: number) {
    setSaved(false);
    setError("");
    choose("highlights");
    select(id);
    over(undefined);
  }
  function place(id: number, next: Area, expected: number) {
    setBounds(undefined);
    const original = file.notes?.find((n) => n.revision === id)?.area;
    setSaved(false);
    if (expected !== revision || !original) {
      setError(
        "The review changed. Check the latest position before editing again.",
      );
      return;
    }
    stage(
      changed(original, next)
        ? { id, area: next, revision: expected }
        : undefined,
    );
  }
  function cancelPlacement() {
    stage(undefined);
    setBounds(undefined);
    setError("");
    setSaved(false);
  }
  function savePlacement() {
    if (placement) void save("resizeHighlight", placement.id, placement);
    else if (area && mode === "comment") void save("highlight");
  }
  const decisionEvent = file.activity?.find(
    (e) =>
      e.action === "approve" || e.action === "decline" || e.action === "clear",
  );
  const [ready, loaded] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const start = useRef<{ x: number; y: number; pointer: number } | null>(null),
    base = useRef(revision);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (placement && !root.current?.contains(document.activeElement))
      root.current?.focus({ preventScroll: true });
  }, [placement]);
  const notes = file.notes ?? [],
    active = hover ?? focus,
    decision = file.decision?.action;
  const highlightCount = notes.filter((n) => n.area).length;
  const commentCount = notes.length - highlightCount;
  const lastMark = notes.find((n) => n.revision === recent && n.area);
  const dirty = !!message.trim() || !!area || !!placement;
  const reduced = () => motion() === "instant";
  function reset() {
    stage(undefined);
    setSaved(false);
    setMode("open");
    setError("");
    setArea(undefined);
    setBounds(undefined);
    setPicking(false);
    text("");
    start.current = null;
  }
  function discard(exit = false) {
    if (busy) return;
    if (exit) setOpen(false);
    else reset();
  }
  function compose(next: "comment" | "decline") {
    if (next === "comment") choose("comments");
    base.current = revision;
    setError("");
    setSaved(false);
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
      choose("highlights");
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
      action === "deleteAnnotation" ||
      action === "cancelDelete" ||
      action === "restoreHighlight" ||
      action === "resolve" ||
      action === "reopenNote" ||
      action === "resizeHighlight";
    if (placement && action !== "resizeHighlight") return;
    if (changeMark && (mode !== "open" || (!resize && dirty) || !noteRevision))
      return;
    const direct = action === "clear" || action === "approve" || changeMark;
    const expected = resize?.revision ?? (direct ? revision : base.current);
    if (!direct && !message.trim() && !(action === "highlight" && area)) return;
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
          ...(!direct && message.trim() ? { message: message.trim() } : {}),
          ...(action === "highlight" && area ? { area } : {}),
        },
        expected,
      );
      reset();
      if (action === "resizeHighlight" || action === "highlight")
        setSaved(true);
      if (highlighting) root.current?.focus({ preventScroll: true });
      if (action === "comment" || action === "highlight") {
        choose(action === "highlight" ? "highlights" : "comments");
        select(expected + 1);
        setRecent(highlighting && area ? expected + 1 : undefined);
        over(undefined);
      } else if (changeMark) {
        if (action !== "resizeHighlight") setRecent(undefined);
        if (action === "cancelDelete") {
          choose(
            file.pendingDeletes?.find((p) => p.revision === noteRevision)
              ?.highlight
              ? "highlights"
              : "comments",
          );
        } else if (
          action === "restoreHighlight" ||
          action === "resizeHighlight"
        )
          choose("highlights");
        select(action === "deleteAnnotation" ? undefined : noteRevision);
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
        choose("highlights");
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
    if (!ready || focus === undefined || placement) return;
    reveal(focus, "mark", focus === initialNote);
    reveal(focus, "note", focus === initialNote);
  }, [ready, focus, initialNote, notes.length, group]);
  const [origin, from] = useState<"note" | "mark">("note");
  useEffect(() => {
    if (placement || hover === undefined || (drawing && origin === "mark"))
      return;
    const timer = setTimeout(
      () => reveal(hover, origin === "note" ? "mark" : "note"),
      reduced() ? 0 : 135,
    );
    return () => clearTimeout(timer);
  }, [hover, origin, drawing, placement]);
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
        if (placement && id !== placement.id) return;
        if (side === "mark") choose("highlights");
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
          if (e.key === "Escape" && (placement || form)) {
            e.preventDefault();
            e.stopPropagation();
            if (placement) cancelPlacement();
            else reset();
          } else if (
            e.key === "Enter" &&
            !e.shiftKey &&
            !e.altKey &&
            (placement || (form && privateNote && area)) &&
            (e.target === root.current ||
              (e.target instanceof HTMLElement &&
                e.target.closest(".ar-resize [data-grip], .ar-mark, .ar-move")))
          ) {
            e.preventDefault();
            if (!e.repeat) savePlacement();
          } else if (e.key === "Escape" && highlighting) {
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
            void save("deleteAnnotation", lastMark.revision);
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
                              <div
                                className="ar-mark-wrap"
                                key={note.revision}
                                style={style(
                                  !form &&
                                    focus === note.revision &&
                                    region &&
                                    !note.resolved
                                    ? region
                                    : note.area,
                                )}
                                data-selected={focus === note.revision}
                              >
                                <button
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
                                  disabled={
                                    form ||
                                    busy ||
                                    (!!placement &&
                                      placement.id !== note.revision)
                                  }
                                  data-mark={note.revision}
                                  {...pair(note.revision, "mark")}
                                  data-movable={
                                    !!write && !note.resolved && !form
                                  }
                                  {...(write &&
                                  !note.resolved &&
                                  !form &&
                                  ready &&
                                  !busy
                                    ? moveRegion(
                                        {
                                          area:
                                            placement?.id === note.revision
                                              ? placement.area
                                              : note.area,
                                          revision:
                                            placement?.revision ?? revision,
                                          preview: setBounds,
                                          commit: (next, expected) =>
                                            place(
                                              note.revision,
                                              next,
                                              expected,
                                            ),
                                        },
                                        "move",
                                        () => moveStart(note.revision),
                                      )
                                    : {})}
                                  aria-label={
                                    "Show highlight " +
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
                                {write && !form && !dirty && (
                                  <div
                                    className="ar-mark-tools"
                                    data-below={note.area.top < 0.08}
                                    data-left={
                                      note.area.left + note.area.width < 0.24
                                    }
                                  >
                                    {!note.resolved && (
                                      <button
                                        type="button"
                                        title="Move or resize highlight"
                                        aria-label={
                                          "Resize highlight " +
                                          (notes.length - i)
                                        }
                                        disabled={busy || !ready}
                                        onClick={() => {
                                          choose("highlights");
                                          select(note.revision);
                                          over(undefined);
                                        }}
                                      >
                                        <Icon name="Pencil" size={14} />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      title="Delete highlight"
                                      aria-label={
                                        "Delete highlight " +
                                        (notes.length - i) +
                                        " from PDF"
                                      }
                                      disabled={busy || !ready}
                                      onClick={() =>
                                        save("deleteAnnotation", note.revision)
                                      }
                                    >
                                      <Icon name="x" size={15} />
                                    </button>
                                  </div>
                                )}
                              </div>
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
                              revision={placement?.revision ?? revision}
                              draft={!!area}
                              save={
                                placement || area ? savePlacement : undefined
                              }
                              cancel={area ? () => discard() : cancelPlacement}
                              preview={setBounds}
                              commit={(next, expected) => {
                                if (area) {
                                  setArea(next);
                                  setBounds(undefined);
                                  textarea.current?.focus({
                                    preventScroll: true,
                                  });
                                } else if (current) {
                                  place(current.revision, next, expected);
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
                              setSaved(false);
                              if (mode === "open") base.current = revision;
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
              {placement ? (
                <div className="ar-line">
                  <Button
                    size="sm"
                    disabled={busy || !ready}
                    onClick={savePlacement}
                    leading={<Icon name="check" size={15} />}
                  >
                    {busy ? "Saving…" : "Save placement"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={cancelPlacement}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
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
                        onClick={() =>
                          save("deleteAnnotation", lastMark.revision)
                        }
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
                </div>
              )}
              {!placement && !form && (
                <Downloads
                  file={file}
                  busy={downloading || busy || dirty}
                  download={download}
                />
              )}
              {saved && !form && (
                <p className="ar-saved" role="status">
                  <Icon name="check" size={15} />
                  Highlight saved
                </p>
              )}
              {drawing && !saved && (
                <p role="status" className="ar-draw-tip">
                  Drag to highlight. Press Enter to save.
                </p>
              )}
              {form && write && (
                <div className="ar-compose" key={mode}>
                  <label>
                    {privateNote
                      ? area
                        ? "Comment (optional)"
                        : "Private comment"
                      : "Reason for student"}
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
                          (e.metaKey || e.ctrlKey || (privateNote && area)) &&
                          !e.altKey &&
                          !e.shiftKey &&
                          e.key === "Enter" &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          if (!e.repeat)
                            void save(privateNote && area ? "highlight" : mode);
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
                      disabled={
                        busy || (!message.trim() && !(privateNote && area))
                      }
                      variant={privateNote ? "primary" : "danger"}
                      onClick={() =>
                        save(privateNote && area ? "highlight" : mode)
                      }
                    >
                      {busy
                        ? "Saving…"
                        : privateNote
                          ? area
                            ? "Save highlight"
                            : "Save comment"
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
              {!placement && !drawing && !form && write && (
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
              {write && !!file.pendingDeletes?.length && (
                <div className="ar-removals">
                  {file.pendingDeletes.map((entry) => (
                    <PendingRemoval
                      key={entry.revision}
                      entry={entry}
                      disabled={busy || !ready || form || dirty}
                      undo={() => save("cancelDelete", entry.revision)}
                    />
                  ))}
                </div>
              )}
              {downloadStatus && <p role="status">{downloadStatus}</p>}
              {error && <p role="alert">{error}</p>}
            </section>
            <div className="ar-annotation-tabs">
              <Tabs
                value={group}
                ariaLabel="Document annotations"
                onValueChange={(v) =>
                  choose(v === "comments" ? "comments" : "highlights")
                }
                items={["comments", "highlights"].map((view) => ({
                  value: view,
                  label: (
                    <>
                      {view === "comments" ? "Comments" : "Highlights"}{" "}
                      <span className="ar-tab-count">
                        {view === "comments" ? commentCount : highlightCount}
                      </span>
                    </>
                  ),
                  content: (
                    <section
                      className="ar-notes"
                      aria-label={
                        view === "highlights" ? "Highlights" : "Comments"
                      }
                    >
                      {!(view === "highlights"
                        ? highlightCount
                        : commentCount) && <p>No {view} yet.</p>}
                      {notes.map((note, i) => {
                        if (!!note.area !== (view === "highlights"))
                          return null;
                        const id = note.revision,
                          number = notes.length - i;
                        return (
                          <article
                            key={id}
                            data-note={id}
                            {...pair(id, "note")}
                          >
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
                              className={
                                note.message
                                  ? "ar-note-body"
                                  : "ar-note-body ar-empty-mark"
                              }
                              aria-label={
                                note.area
                                  ? "Go to highlight " +
                                    number +
                                    (note.message ? ". " + note.message : "")
                                  : note.message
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
                            {write && (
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
                                        note.resolved
                                          ? "reopenNote"
                                          : "resolve",
                                        id,
                                      );
                                    }}
                                  >
                                    {note.resolved ? "Reopen" : "Resolve"}
                                  </button>
                                )}

                                {note.highlightRemoved && (
                                  <button
                                    type="button"
                                    className="ar-highlight-action"
                                    disabled={
                                      busy || !ready || mode !== "open" || dirty
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void save("restoreHighlight", id);
                                    }}
                                  >
                                    Restore highlight
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="ar-highlight-action ar-delete"
                                  aria-label={
                                    "Delete " +
                                    (note.area ? "highlight " : "comment ") +
                                    number
                                  }
                                  disabled={
                                    busy || !ready || mode !== "open" || dirty
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void save("deleteAnnotation", id);
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </section>
                  ),
                }))}
              />
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
