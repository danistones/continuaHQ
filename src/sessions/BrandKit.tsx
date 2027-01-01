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
  code,
  school,
  program,
  draft,
}: {
  code: string;
  school: string;
  program: string;
  draft: Kit;
}) {
  const [mode, select] = useState("Flyer");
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
            No photo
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
  const [message, notify] = useState("");
  const [attempt, retry] = useState(0);
  const [hex, type] = useState("");
  const [removeChoice, markRemoved] = useState<number>();
  const [name, setName] = useState("");
  const resetPhoto = () => {
    markRemoved(undefined);
    setName("");
  };
  const dirty =
    !!draft &&
    !!saved &&
    (removeChoice !== undefined ||
      hex.toLowerCase() !== saved.color.toLowerCase() ||
      (Object.keys(draft) as (keyof Kit)[]).some((k) => draft[k] !== saved[k]));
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
          notify("");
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
    setDraft((d) => (d ? { ...d, ...patch } : d));
    fail("");
    notify("");
  };
  const upload = async (file: File, logo: boolean) => {
    wait("Preparing image…");
    fail("");
    notify("");
    try {
      const data = await prepareImage(file, logo);
      if (!logo) setName("");
      change(logo ? { logo: data } : { photo: data, focusX: 50, focusY: 50 });
    } catch (e) {
      fail(e instanceof Error ? e.message : "Choose another image.");
    } finally {
      wait("");
    }
  };
  // A rolling release may still have a one-photo kit. Its normal upload
  // path remains available until the server supports saved choices.
  const choices = saved.photos ?? [];
  const selected = draft.photo
    ? choices.findIndex((p) => p.url === draft.photo)
    : -1;
  const adding = !!draft.photo && selected < 0 && !!saved.photos;
  const valid = /^#[a-f0-9]{6}$/i.test(hex);
  const choose = (i: number) => {
    const { url, focusX, focusY } = choices[i];
    if (selected === i || !url) return;
    change({ photo: url, focusX, focusY });
    setName("");
  };
  const deleteChoice = (i: number) => {
    markRemoved(i);
    if (selected === i) {
      change({
        photo: saved.photo,
        focusX: saved.focusX,
        focusY: saved.focusY,
      });
    }
    fail("");
    notify("");
  };
  const save = async () => {
    if (!dirty || busy || !valid) return;
    wait("Saving…");
    fail("");
    notify("");
    try {
      const { revision, color, headline, focusX, focusY, logo, photo } = draft;
      const next = await kit.save({
        revision,
        color,
        headline: headline.trim(),
        focusX,
        focusY,
        ...(photo === saved.photo
          ? {}
          : selected >= 0
            ? { choice: selected }
            : { photo }),
        ...(adding && name.trim() ? { photoName: name.trim() } : {}),
        ...(removeChoice === undefined ? {} : { removeChoice }),
        ...(logo === saved.logo ? {} : { logo }),
      });
      resetPhoto();
      setSaved(next);
      setDraft(next);
      type(next.color);
      notify(
        preview
          ? "Applied to this preview only."
          : "Published to all sessions at " + school + ".",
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
  const remove = () => change({ photo: null, focusX: 50, focusY: 50 });
  return (
    <div className="bk">
      <section className="sw-panel bk-editor">
        <header>
          <h2>College branding</h2>
          <span>
            {dirty
              ? "Unsaved"
              : saved.revision
                ? preview
                  ? "Applied"
                  : "Published"
                : "Default"}
          </span>
        </header>
        <fieldset disabled={!!busy}>
          <div className="bk-group">
            <h3 id="bk-photos">Background photo</h3>
            {choices.length > 0 && (
              <div
                className="bk-choices"
                role="group"
                aria-labelledby="bk-photos"
              >
                {choices.map((p, i) =>
                  removeChoice === i ? null : (
                    <div className="bk-choice" key={p.url ?? i}>
                      <button
                        className="bk-pick"
                        type="button"
                        disabled={!p.url}
                        aria-pressed={selected === i}
                        onClick={() => choose(i)}
                        title={p.name}
                      >
                        <span className="bk-picture">
                          {p.url && (
                            <img
                              alt=""
                              src={p.url}
                              loading="lazy"
                              style={{
                                objectPosition:
                                  p.focusX + "% " + p.focusY + "%",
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
                      {p.url !== saved.photo && removeChoice === undefined && (
                        <button
                          type="button"
                          className="bk-delete"
                          title={"Delete " + p.name}
                          aria-label={"Delete " + p.name}
                          onClick={() => deleteChoice(i)}
                        >
                          <Icon name="Trash" size={14} />
                        </button>
                      )}
                    </div>
                  ),
                )}
              </div>
            )}
            {removeChoice !== undefined && (
              <div className="bk-undo">
                <p role="status">
                  Publishing will delete “{choices[removeChoice].name}”.
                </p>
                <Button
                  size="sm"
                  variant="ghost"
                  type="button"
                  onClick={() => markRemoved(undefined)}
                >
                  Undo
                </Button>
              </div>
            )}
            {adding && (
              <div className="bk-new">
                <img src={draft.photo!} alt="New background preview" />
                <Input
                  label="Photo name"
                  maxLength={48}
                  placeholder={"Photo " + (choices.length + 1)}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}
            <Upload
              compact={!!choices.length || adding}
              kind="photo"
              src={draft.photo}
              code={code}
              pick={(f) => void upload(f, false)}
              remove={remove}
            />
            {draft.photo ? (
              <div className="bk-position">
                {(["focusX", "focusY"] as const).map((key, i) => (
                  <label key={key}>
                    {i ? "Vertical" : "Horizontal"}
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={draft[key]}
                      onChange={(e) =>
                        change({ [key]: e.target.valueAsNumber })
                      }
                    />
                    <output>{draft[key]}%</output>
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
              {message ||
                busy ||
                (preview
                  ? "Changes stay in this preview until you reload."
                  : "Publishing updates every session at " + school + ".")}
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
                notify("");
                type(base.color);
              }}
            >
              Reset
            </Button>
            {dirty && (
              <Button
                size="sm"
                variant="secondary"
                disabled={!!busy}
                onClick={() => {
                  resetPhoto();
                  setDraft(saved);
                  type(saved.color);
                  fail("");
                  notify("");
                }}
              >
                Discard
              </Button>
            )}
            <Button
              size="sm"
              disabled={!!busy || !dirty || !valid}
              onClick={() => void save()}
            >
              {preview ? "Apply to preview" : "Publish kit"}
            </Button>
          </div>
        </footer>
      </section>
      <Preview code={code} program={program} school={school} draft={draft} />
    </div>
  );
}
