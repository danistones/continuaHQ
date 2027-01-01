import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ConvexError } from "convex/values";
import { GridPending } from "../auth/SessionPending";
import { Button, Icon, Input, SegmentedControl } from "../ui";
import { FormIntro, FormSurface } from "../patterns/Form";
import { Frame, Overview, type Session } from "./shared";
import { Poster } from "./Poster";
import { FlyerCard } from "./Tools";
import {
  defaults,
  positionsOf,
  reindexPositions,
  type Position,
  type Positions,
  prepareImage,
  type Kit,
  type KitService,
  type Appearance,
} from "./brand";
import "./brandKit.css";

type Props = {
  school: string;
  code: string;
  program: string;
  kit: KitService;
  preview: boolean;
  dirtyChanged: (v: boolean) => void;
};
const sample = {
  date: "2027-01-27",
  start: "18:00",
  end: "20:00",
  mode: "In person" as const,
  place: "Room 204",
  link: "",
};
const exampleCode = "Sample only · this preview does not record attendance";

// An isolated, non-interactive viewport runs the same React layout and media
// queries as the public site. Only app styles are copied, never auth or scripts.
function Viewport({
  children,
  mobile,
}: {
  children: ReactNode;
  mobile: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [root, mount] = useState<HTMLElement>();
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current!;
    const resize = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    resize.observe(el);
    return () => resize.disconnect();
  }, []);
  const w = mobile ? 390 : 1280,
    h = mobile ? 844 : 824;
  const scale = Math.min(width / w, mobile ? 0.65 : 1);
  return (
    <div ref={box} className="bk-viewport" style={{ height: scale * h }}>
      <div style={{ width: scale * w, height: scale * h }} inert>
        <iframe
          title="Sample session layout"
          tabIndex={-1}
          srcDoc="<!doctype html><html><head></head><body></body></html>"
          style={{ width: w, height: h, transform: "scale(" + scale + ")" }}
          onLoad={(e) => {
            const doc = e.currentTarget.contentDocument;
            if (!doc) return;
            doc.head.replaceChildren(
              ...Array.from(
                document.head.querySelectorAll('style,link[rel="stylesheet"]'),
                (node) => node.cloneNode(true),
              ),
            );
            mount(doc.body);
          }}
        />
        {root && createPortal(children, root)}
      </div>
    </div>
  );
}

function Preview({
  mode,
  select,
  code,
  school,
  program,
  draft,
}: {
  code: string;
  school: string;
  program: string;
  draft: Kit;
  mode: string;
  select: (mode: string) => void;
}) {
  const [size, resize] = useState("Desktop");
  const start = Date.parse("2027-01-28T02:00:00Z");
  const session: Session = {
    schoolCode: code,
    school,
    program,
    name: program,
    brand: draft,
    startsAt: start,
    endsAt: start + 7200000,
    mode: sample.mode,
    place: sample.place,
    openedAt: start,
    closed: false,
    excluded: false,
  };
  return (
    <section className="sw-panel bk-proof">
      <header>
        <h2>Live preview</h2>
        <SegmentedControl
          options={["Flyer", "QR page", "Student form"]}
          defaultValue={mode}
          onChange={select}
        />
      </header>
      <div className="bk-stage">
        {mode === "Flyer" ? (
          <FlyerCard
            flyer={{
              school,
              schoolCode: code,
              program,
              brand: draft,
              details: sample,
              href: exampleCode,
              sample: true,
            }}
          />
        ) : (
          <Viewport mobile={size === "Phone"}>
            {mode === "QR page" ? (
              <Poster session={session} href={exampleCode} />
            ) : (
              <Frame session={session}>
                <Overview session={session} now={start} />
                <div className="is-task">
                  <FormSurface>
                    <FormIntro title="Record your attendance">
                      Enter the email you’ll use to apply. We’ll send you a
                      six-digit verification code.
                    </FormIntro>
                    <Input
                      label="Email address"
                      leadingIcon="mail"
                      fieldSize="lg"
                      readOnly
                    />
                    <Button size="lg">Send code</Button>
                  </FormSurface>
                </div>
              </Frame>
            )}
          </Viewport>
        )}
      </div>
      <footer>
        <span>
          {mode === "Flyer" ? "A4 · Two flyers per sheet" : "Sample session"}
        </span>
        {mode !== "Flyer" ? (
          <SegmentedControl
            options={["Desktop", "Phone"]}
            defaultValue={size}
            onChange={resize}
          />
        ) : (
          <span>Sample QR code</span>
        )}
      </footer>
    </section>
  );
}

function Upload({
  kind,
  compact,
  src,
  code,
  pick,
  remove,
}: {
  kind: "photo" | "logo";
  compact?: boolean;
  src: string | null;
  code: string;
  pick: (file: File) => void;
  remove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [hover, onHover] = useState(false);
  const photo = kind === "photo";
  const defaultLogo =
    code === "long-beach-city-college"
      ? "/college-marks/long-beach-city-college.png"
      : "/college-marks/" + code + ".png";
  return (
    <div
      className={"bk-upload bk-" + kind}
      data-hover={hover || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        onHover(true);
      }}
      onDragLeave={() => onHover(false)}
      onDrop={(e) => {
        e.preventDefault();
        onHover(false);
        const f = e.dataTransfer.files[0];
        if (f && !input.current?.matches(":disabled")) pick(f);
      }}
    >
      <input
        hidden
        type="file"
        ref={input}
        aria-label={photo ? "Background photo" : "College logo"}
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) pick(f);
        }}
      />
      {compact ? (
        <div className="bk-upload-actions">
          <Button
            size="sm"
            variant="secondary"
            type="button"
            leading={<Icon name="FileUpload" size={15} />}
            onClick={() => input.current?.click()}
          >
            Upload photo
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            disabled={!src}
            onClick={remove}
          >
            No background
          </Button>
        </div>
      ) : photo && !src ? (
        <button
          className="bk-drop"
          type="button"
          onClick={() => input.current?.click()}
        >
          <Icon name="FileUpload" size={23} />
          <strong>Upload photo</strong>
          <span>or drop a JPG, PNG or WebP here</span>
        </button>
      ) : (
        <>
          <div className="bk-thumb">
            <img
              key={src || code}
              src={src || defaultLogo}
              alt={photo ? "Selected background" : "College logo"}
              onError={(e) => (e.currentTarget.hidden = true)}
            />
          </div>
          <div className="bk-upload-actions">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => input.current?.click()}
            >
              {photo ? "Replace photo" : "Change logo"}
            </Button>
            {src && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={remove}
                aria-label={photo ? "Remove photo" : "Use default logo"}
              >
                {photo ? "Remove" : "Use default"}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function BrandKit({
  kit,
  school,
  code,
  program,
  preview,
  dirtyChanged,
}: Props) {
  const service = useRef(kit);
  service.current = kit;
  const [saved, setSaved] = useState<Kit>();
  const [draft, setDraft] = useState<Kit>();
  const [busy, wait] = useState("");
  const [error, fail] = useState("");
  const [mode, select] = useState("Flyer");
  const layout =
    mode === "Flyer" ? "flyer" : mode === "QR page" ? "qr" : "form";
  // Gallery indices are scoped to the revision being edited. -1 is a new upload.
  const [edits, setEdits] = useState<Record<number, Positions>>({});
  const [attempt, retry] = useState(0);
  const [hex, type] = useState("");
  const [deleting, askDelete] = useState<number>();
  const [pending, setPending] = useState<string>();
  const [notice, inform] = useState("");
  const [galleryError, report] = useState("");
  const [name, setName] = useState("");
  const gallery = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = gallery.current;
    if (el && pending) el.scrollTop = el.scrollHeight;
  }, [pending]);
  const resetPhoto = () => {
    setEdits({});
    askDelete(undefined);
    setPending(undefined);
    report("");
    inform("");
    setName("");
  };
  const dirty =
    !!draft &&
    !!saved &&
    (Object.keys(edits).length > 0 ||
      !!pending ||
      hex.toLowerCase() !== saved.color.toLowerCase() ||
      (Object.keys(draft) as (keyof Kit)[]).some(
        (k) => k !== "positions" && draft[k] !== saved[k],
      ));
  useEffect(() => {
    dirtyChanged(dirty || !!busy);
    return () => dirtyChanged(false);
  }, [dirty, busy, dirtyChanged]);
  useEffect(() => {
    let live = true;
    service.current
      .read()
      .then((value) => {
        if (live) {
          resetPhoto();
          setSaved(value);
          setDraft(value);
          type(value.color);
          fail("");
        }
      })
      .catch(() => {
        if (live) fail("Couldn’t load this college’s brand kit.");
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  const reload = (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        if (
          !dirty ||
          window.confirm(
            "Discard unsaved changes and reload this college’s kit?",
          )
        ) {
          setDraft(undefined);
          setSaved(undefined);
          fail("");
          retry((v) => v + 1);
        }
      }}
    >
      Reload
    </Button>
  );
  if (!saved || !draft)
    return error ? (
      <p role="alert">
        {error} {reload}
      </p>
    ) : (
      <GridPending label="Loading brand kit" />
    );
  const change = (patch: Partial<Appearance>) => {
    inform("");
    setDraft((d) => (d ? { ...d, ...patch } : d));
    fail("");
  };
  const clearUpload = () => {
    setPending(undefined);
    report("");
    setName("");
    setEdits(({ [-1]: previousUpload, ...savedEdits }) => savedEdits);
  };
  const choices = saved.photos ?? [];
  const upload = async (file: File, logo: boolean) => {
    report("");
    inform("");
    if (!logo && choices.length >= 24) {
      report("Your library has 24 photos. Delete one before adding another.");
      return;
    }
    wait("Preparing…");
    fail("");
    try {
      const data = await prepareImage(file, logo);
      if (logo) change({ logo: data });
      else setPending(data);
    } catch (e) {
      (logo ? fail : report)(
        e instanceof Error ? e.message : "Choose another image.",
      );
    } finally {
      wait("");
    }
  };
  const photo = pending || draft.photo;
  const selected =
    !pending && photo ? choices.findIndex((p) => p.url === photo) : -1;
  const original = positionsOf(
    pending ? undefined : (choices[selected] ?? draft),
  );
  const positions = edits[selected] ?? original;
  const crop = positions[layout];
  const updateCrop = (patch: Partial<Position>) => {
    const next = { ...positions, [layout]: { ...crop, ...patch } };
    const changes = { ...edits };
    const modified = (Object.keys(next) as (keyof Positions)[]).some((key) => {
      const a = next[key],
        b = original[key];
      return a.x !== b.x || a.y !== b.y || a.zoom !== b.zoom;
    });
    if (modified) changes[selected] = next;
    else delete changes[selected];
    setEdits(changes);
    inform("");
    fail("");
  };
  const valid = /^#[a-f0-9]{6}$/i.test(hex);
  const choose = (i: number) => {
    const { url, focusX, focusY } = choices[i];
    if (selected === i || !url) return;
    change({ photo: url, focusX, focusY, positions: choices[i].positions });
  };
  const activeDelete =
    deleting !== undefined &&
    !!saved.photo &&
    choices[deleting].url === saved.photo;
  const updateLibrary = async () => {
    if (busy || (!pending && deleting === undefined)) return;
    wait(pending ? "Saving…" : "Deleting…");
    report("");
    inform("");
    try {
      // Use only published values for library actions. Keep draft copy, art and
      // edits to other photos local until the admin publishes them.
      const next = await kit.save({
        revision: saved.revision,
        color: saved.color,
        headline: saved.headline,
        focusX: saved.focusX,
        focusY: saved.focusY,
        ...(pending
          ? {
              libraryOnly: true,
              photo: pending,
              positions,
              ...(name.trim() && { uploadName: name.trim() }),
            }
          : {
              removeChoice: deleting,
              ...(activeDelete
                ? { photo: null }
                : saved.positions
                  ? { positions: saved.positions }
                  : {}),
            }),
      });
      const patch = {
        photos: next.photos,
        revision: next.revision,
        updatedAt: next.updatedAt,
      };
      if (pending) {
        const added = next.photos.at(-1)!;
        setDraft({
          ...draft,
          ...patch,
          photo: added.url,
          focusX: added.focusX,
          focusY: added.focusY,
          positions: added.positions,
        });
        clearUpload();
        inform(
          preview
            ? "Photo saved to the preview."
            : "Photo saved. Publish changes to use it.",
        );
      } else if (deleting !== undefined) {
        const fallback =
          selected === deleting
            ? {
                photo: next.photo,
                focusX: next.focusX,
                focusY: next.focusY,
                positions: next.positions,
              }
            : {};
        setDraft({ ...draft, ...patch, ...fallback });
        setEdits(reindexPositions(edits, deleting));
        askDelete(undefined);
        inform(
          activeDelete
            ? "Photo deleted. The background is off."
            : "Photo deleted.",
        );
      }
      setSaved(next);
    } catch (e) {
      report(
        e instanceof ConvexError
          ? String(e.data)
          : "The library couldn’t be updated. Reload to check the latest photos.",
      );
    } finally {
      wait("");
    }
  };
  const save = async () => {
    if (!dirty || busy || !valid || pending || deleting !== undefined) return;
    wait("Saving…");
    fail("");
    try {
      const { revision, color, headline, focusX, focusY, logo, photo } = draft;
      const positionEdits = Object.entries(edits)
        .map(([index, positions]) => ({ choice: Number(index), positions }))
        .filter(({ choice }) => choice >= 0 && choice !== selected);
      const next = await kit.save({
        revision,
        color,
        headline: headline.trim(),
        focusX: photo ? positions.flyer.x : focusX,
        focusY: photo ? positions.flyer.y : focusY,
        ...(photo && { positions }),
        ...(positionEdits.length && { positionEdits }),
        ...(photo === saved.photo
          ? {}
          : selected >= 0
            ? { choice: selected }
            : { photo }),
        ...(logo === saved.logo ? {} : { logo }),
      });
      resetPhoto();
      setSaved(next);
      setDraft(next);
      type(next.color);
      inform(
        preview ? "Preview updated." : "Changes published to all sessions.",
      );
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Couldn’t save the kit. Check your connection and try again.",
      );
    } finally {
      wait("");
    }
  };
  const editColor = (value: string) => {
    type(value);
    if (/^#[a-f0-9]{6}$/i.test(value)) change({ color: value.toLowerCase() });
  };
  const remove = () => {
    clearUpload();
    change({ photo: null, focusX: 50, focusY: 50, positions: undefined });
  };
  return (
    <div className="bk">
      <section className="sw-panel bk-editor">
        <header>
          <h2>College branding</h2>
          <span role="status">
            {busy ||
              (dirty
                ? "Draft"
                : saved.revision
                  ? preview
                    ? "Applied"
                    : "Published"
                  : "Default")}
          </span>
        </header>
        <fieldset disabled={!!busy}>
          <div className="bk-group">
            <h3 id="bk-photos">Background photo</h3>
            {(choices.length > 0 || pending) && (
              <div
                ref={gallery}
                className="bk-choices"
                role="group"
                aria-labelledby="bk-photos"
              >
                {choices.map((p, i) => (
                  <div className="bk-choice" key={p.url ?? i}>
                    <button
                      className="bk-pick"
                      type="button"
                      disabled={!p.url || !!pending || deleting !== undefined}
                      aria-pressed={selected === i}
                      onClick={() => choose(i)}
                    >
                      <span className="bk-picture">
                        {p.url && (
                          <img
                            alt=""
                            src={p.url}
                            loading="lazy"
                            style={{
                              objectPosition: p.focusX + "% " + p.focusY + "%",
                            }}
                          />
                        )}
                        {selected === i && (
                          <span className="bk-tick">
                            <Icon name="check" size={14} strokeWidth={2.5} />
                          </span>
                        )}
                      </span>
                      <span className="bk-caption">{p.name}</span>
                    </button>
                    {!pending && (
                      <button
                        type="button"
                        className="bk-delete"
                        aria-label={"Delete " + p.name}
                        aria-expanded={deleting === i}
                        onClick={() => {
                          askDelete(deleting === i ? undefined : i);
                          report("");
                          inform("");
                        }}
                      >
                        <Icon name="Trash" size={14} />
                      </button>
                    )}
                  </div>
                ))}
                {pending && (
                  <div className="bk-choice bk-pick bk-new">
                    <span className="bk-picture">
                      <img src={pending} alt="New background preview" />
                      <span className="bk-tick">
                        <Icon name="check" size={14} strokeWidth={2.5} />
                      </span>
                    </span>
                    <input
                      className="bk-caption"
                      aria-label="Photo name (optional)"
                      maxLength={48}
                      placeholder="Name this photo"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}
            {pending ? (
              <div className="bk-photo-actions">
                <Button
                  size="sm"
                  type="button"
                  variant="secondary"
                  onClick={clearUpload}
                >
                  Remove
                </Button>
                <Button
                  size="sm"
                  type="button"
                  onClick={() => void updateLibrary()}
                >
                  Save photo
                </Button>
              </div>
            ) : deleting !== undefined ? (
              <div
                className="bk-confirm"
                role="group"
                aria-label="Confirm photo deletion"
              >
                <strong>Delete “{choices[deleting].name}”?</strong>
                <p>
                  {preview
                    ? "This removes the photo from this preview only."
                    : activeDelete
                      ? "This permanently deletes the live photo. Session pages and new flyers will have no background photo."
                      : "This permanently deletes the photo and its saved positions."}
                </p>
                <div className="bk-photo-actions">
                  <Button
                    size="sm"
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      askDelete(undefined);
                      report("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    type="button"
                    variant="danger"
                    onClick={() => void updateLibrary()}
                  >
                    Delete photo
                  </Button>
                </div>
              </div>
            ) : (
              <Upload
                compact={!!choices.length}
                kind="photo"
                src={draft.photo}
                code={code}
                pick={(f) => void upload(f, false)}
                remove={remove}
              />
            )}
            {galleryError && (
              <div role="alert">
                {galleryError} {reload}
              </div>
            )}
            {photo ? (
              <div
                className="bk-position"
                role="group"
                aria-labelledby="bk-crop-title"
              >
                <div className="bk-crop-heading">
                  <h3 id="bk-crop-title">{mode} position</h3>
                  <button
                    type="button"
                    onClick={() => updateCrop({ x: 50, y: 50, zoom: 100 })}
                  >
                    Reset crop
                  </button>
                </div>
                {(
                  [
                    ["zoom", "Zoom", 100, 200],
                    ["x", "Horizontal", 0, 100],
                    ["y", "Vertical", 0, 100],
                  ] as const
                ).map(([key, label, min, max]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="range"
                      aria-label={label}
                      min={min}
                      max={max}
                      value={crop[key]}
                      aria-valuetext={crop[key] + "%"}
                      style={{
                        backgroundSize:
                          ((crop[key] - min) * 100) / (max - min) +
                          "% 4px, 100% 4px",
                      }}
                      onChange={(e) =>
                        updateCrop({ [key]: e.target.valueAsNumber })
                      }
                    />
                    <output aria-hidden="true">{crop[key]}%</output>
                  </label>
                ))}
              </div>
            ) : (
              <p>
                Up to 20 MB. Choose a landscape photo with space around the
                subject.
              </p>
            )}
          </div>
          <div className="bk-group">
            <h3>College logo</h3>
            <Upload
              kind="logo"
              src={draft.logo}
              code={code}
              pick={(f) => void upload(f, true)}
              remove={() => change({ logo: null })}
            />
          </div>
          <div className="bk-group">
            <div className="bk-color">
              <label htmlFor="bk-hex">Accent color</label>
              <div>
                <input
                  type="color"
                  aria-label="Choose accent color"
                  value={draft.color}
                  onChange={(e) => editColor(e.target.value)}
                />
                <input
                  id="bk-hex"
                  value={hex}
                  maxLength={7}
                  spellCheck={false}
                  aria-invalid={!valid}
                  onChange={(e) => editColor(e.target.value)}
                />
              </div>
            </div>
            {!valid && (
              <p role="alert">Enter a six-digit color such as #DA291C.</p>
            )}
            <Input
              label="Headline (optional)"
              maxLength={72}
              placeholder="A message for future students"
              value={draft.headline}
              onChange={(e) => change({ headline: e.target.value })}
            />
          </div>
        </fieldset>
        <footer>
          {error ? (
            <div role="alert">
              {error} {reload}
            </div>
          ) : (
            <p role="status">
              {pending
                ? preview
                  ? "Save the photo to this preview or remove it."
                  : "Save this photo to the library first, then publish it when you’re ready."
                : notice ||
                  (preview
                    ? "Changes apply only to this preview."
                    : "Publishing updates all sessions at " + school + ".")}
            </p>
          )}
          <div className="bk-buttons">
            <Button
              size="sm"
              variant="ghost"
              disabled={!!busy}
              onClick={() => {
                resetPhoto();
                const base = defaults(code);
                setDraft({
                  ...base,
                  revision: saved.revision,
                  updatedAt: saved.updatedAt,
                });
                fail("");
                type(base.color);
              }}
            >
              Reset
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="bk-discard"
              aria-hidden={!dirty}
              disabled={!dirty || !!busy}
              onClick={() => {
                resetPhoto();
                setDraft(saved);
                type(saved.color);
                fail("");
              }}
            >
              Discard
            </Button>
            <Button
              size="sm"
              disabled={
                !!busy ||
                !dirty ||
                !valid ||
                !!pending ||
                deleting !== undefined
              }
              onClick={() => void save()}
            >
              {preview ? "Apply to preview" : "Publish changes"}
            </Button>
          </div>
        </footer>
      </section>
      <Preview
        mode={mode}
        select={select}
        code={code}
        program={program}
        school={school}
        draft={{ ...draft, photo, positions }}
      />
    </div>
  );
}
