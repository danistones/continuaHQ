import { BrandMark } from "../BrandMark";
import { useEffect, useRef, useState } from "react";
import { useClerk } from "@clerk/react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { selectedSchools } from "../../convex/adnSchools";
import {
  pathways,
  steps,
  validateDraft,
  type Draft,
  type Step,
} from "../../convex/setup";
import { Badge, Button, Dialog, Icon, Panel, Skeleton, Tile } from "../ui";
import { Personal, Pathways } from "./Fields";
import { SchoolGuide, SchoolPicker } from "./SchoolPicker";
import { Documents } from "./Documents";
import { portal, authOrigin } from "../authTarget";
import "./student.css";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
const titles = {
  personal: "Personal information",
  schools: "Schools of interest",
  pathways: "Pathways of interest",
  documents: "Documents",
  review: "Review your setup",
  home: "Student home",
};
const short = {
  personal: "Personal",
  schools: "Schools",
  pathways: "Pathways",
  documents: "Files",
  review: "Review",
};
const prefix = portal === "student" ? "" : "/student";
const routes = {
  home: prefix + "/home",
  personal: prefix + "/profile",
  schools: prefix + "/interests#schools",
  pathways: prefix + "/interests#pathways",
  documents: prefix + "/documents",
  review: prefix + "/onboarding/review",
};
const path = () => location.pathname.replace(/\/$/, "") + location.hash;
function currentView(profile: Profile) {
  if (profile.step !== "home") return profile.step;
  if (path() === prefix + "/interests") return "schools";
  return steps.find((s) => s !== "review" && routes[s] === path()) ?? "home";
}
function message(error: unknown) {
  if (error instanceof ConvexError && typeof error.data === "string")
    return error.data;
  if (error instanceof RangeError) return error.message;
  return "We couldn’t finish that request. Check your connection and try again.";
}

function Summary({
  profile,
  open,
  welcome,
}: {
  profile: Profile;
  open: (s: Step) => void;
  welcome: boolean;
}) {
  const d = profile.draft;
  const name = d.preferredFirstName.trim() || d.firstName.trim();
  const edit = (s: Step, label = "Edit") => (
    <Button
      variant="ghost"
      size="sm"
      aria-label={label + " · " + titles[s]}
      onClick={() => open(s)}
    >
      {label}
    </Button>
  );
  const docs = profile.documents;
  const row = (name: string, added: boolean, key = name) => (
    <div className="setup-doc-summary" key={key}>
      <span>{name}</span>
      <Badge tone={added ? "positive" : "neutral"}>
        {added ? "File added" : "Add later"}
      </Badge>
    </div>
  );
  return (
    <div className="setup-summary">
      <div className="flex items-center gap-4">
        <span className="setup-avatar">
          {name[0]}
          {d.lastName.trim()[0]}
        </span>
        <div>
          <h1>
            {welcome ? "Welcome" : "Welcome back"}, {name}
          </h1>
          <p className="setup-hint">Your student profile</p>
        </div>
      </div>
      <Panel
        title="Personal information"
        action={edit("personal", "Edit profile")}
      >
        <div className="setup-pair">
          <div>
            <small>Legal name</small>
            {d.firstName} {d.lastName}
          </div>
          <div>
            <small>Mailing location</small>
            {d.mailing.city}, {d.mailing.state}
          </div>
          <div>
            <small>Verified email</small>
            {profile.email}
          </div>
          <div>
            <small>Phone</small>
            {d.phone}
          </div>
          <div>
            <small>Contact permission</small>
            {d.contactConsent ? "Email or phone" : "Not granted"}
          </div>
        </div>
      </Panel>
      <div className="setup-pair">
        <Panel title="Schools of interest" action={edit("schools")}>
          {d.schools.length ? (
            selectedSchools(d.schools).map((s) => (
              <div className="flex items-center gap-3 mt-3" key={s.id}>
                <Tile icon="BuildingBankBulk" />
                <div>
                  {s.name}
                  <SchoolGuide school={s} />
                </div>
              </div>
            ))
          ) : (
            <small>No schools selected yet.</small>
          )}
        </Panel>
        <Panel title="Pathways" action={edit("pathways")}>
          <div className="flex gap-2 flex-wrap">
            {d.pathways.length ? (
              pathways
                .filter((p) => d.pathways.includes(p.id))
                .map((p) => (
                  <Badge tone="accent" key={p.id}>
                    {p.name}
                  </Badge>
                ))
            ) : (
              <small>No pathways selected yet.</small>
            )}
          </div>
        </Panel>
      </div>
      <Panel title="Documents" action={edit("documents", "Manage files")}>
        {docs.some((r) => r.target.kind === "school")
          ? docs.map(
              ({ target, file }) =>
                target.kind === "school" &&
                row(target.school, !!file, "school:" + target.school),
            )
          : row("School transcripts", false)}
        {row(
          "TEAS transcript",
          docs.some((r) => r.target.kind === "teas" && !!r.file),
        )}
        {docs.map(
          ({ target, file }) =>
            target.kind === "supplemental" &&
            row(target.label, !!file, "extra:" + target.label),
        )}
        <small>Private copies only. No application has been submitted.</small>
      </Panel>
    </div>
  );
}
function Progress({
  step,
  draft,
  files,
}: {
  step: Step;
  draft: Draft;
  files: boolean;
}) {
  const index = steps.indexOf(step);
  return (
    <nav className="setup-progress" aria-label="Student setup">
      <div>
        <h2>Student setup</h2>
        <small>
          Step {index + 1} of {steps.length}
        </small>
      </div>
      <ol>
        {steps.map((s, i) => {
          const skipped =
            (s === "documents" && !files) ||
            ((s === "schools" || s === "pathways") && !draft[s].length);
          return (
            <li
              key={s}
              aria-current={s === step ? "step" : undefined}
              data-saved={i < index && !skipped}
            >
              <span>
                {i < index ? (
                  skipped ? (
                    "–"
                  ) : (
                    <Icon name="check" size={16} />
                  )
                ) : (
                  i + 1
                )}
              </span>
              <span className="setup-long">
                {s === "documents" ? "Documents" : titles[s]}
              </span>
              <span className="setup-short">{short[s]}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Review({ profile }: { profile: Profile }) {
  const d = profile.draft;
  const selected = (choices: { name: string; id: string }[], ids: string[]) =>
    choices
      .filter((c) => ids.includes(c.id))
      .map((c) => c.name)
      .join(", ") || "Add later";
  const files = profile.documents.filter((r) => r.file);
  return (
    <>
      <p className="setup-hint">
        Check your details before finishing. You can update your profile and add
        documents later. Finishing setup keeps your information private and does
        not submit an application.
      </p>
      <dl className="setup-review">
        <div>
          <dt>Personal information</dt>
          <dd>
            {d.firstName} {d.lastName}
            <br />
            {profile.email}
            <br />
            {d.phone}
          </dd>
        </div>
        <div>
          <dt>Schools of interest</dt>
          <dd>
            {selectedSchools(d.schools)
              .map((s) => s.name)
              .join(", ") || "Add later"}
          </dd>
        </div>
        <div>
          <dt>Pathways of interest</dt>
          <dd>{selected(pathways, d.pathways)}</dd>
        </div>
        <div>
          <dt>Documents</dt>
          <dd>
            {files.length
              ? files.map((r) => r.file?.name).join(", ")
              : "Add later"}
          </dd>
        </div>
      </dl>
    </>
  );
}
type SaveIntent = "draft" | "back" | "next" | "skip" | "finish" | "edit";
function Editor({
  profile,
  step,
  home,
}: {
  profile: Profile;
  step: Step;
  home: () => void;
}) {
  const editing = profile.step === "home";
  const { signOut } = useClerk();
  const save = useMutation(api.onboarding.save);
  const [data, setData] = useState(profile.draft);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [confirmExit, setConfirmExit] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const revision = useRef(profile.revision);
  const latest = useRef(data);
  const queue = useRef(Promise.resolve());
  const lock = useRef(false);
  const leaving = useRef(false);
  const index = steps.indexOf(step);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!busy && !status) return;
    function warn(e: BeforeUnloadEvent) {
      if (leaving.current) return;
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy, status]);

  // One write at a time so an older autosave cannot move the checkpoint back.
  function write(draft: Draft, intent: SaveIntent) {
    const op = queue.current.then(async () => {
      revision.current = await save({
        draft,
        revision: revision.current,
        intent,
      });
      if (draft === latest.current) {
        setStatus("");
        setError("");
      }
    });
    queue.current = op.catch(() => {});
    return op;
  }
  function change(patch: Partial<Draft>) {
    const draft = { ...latest.current, ...patch };
    setData(draft);
    latest.current = draft;
    setError("");
    if (editing) {
      setStatus("Unsaved changes");
      return;
    }
    setStatus("Saving…");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void write(draft, "draft").catch((e) => {
        if (draft === latest.current) {
          setStatus("Not saved");
          setError(message(e));
        }
      });
    }, 480);
  }
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
      setStatus((s) => (s ? "Not saved" : s));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  function submit(intent: "exit" | SaveIntent) {
    if (intent !== "exit" && intent !== "draft" && intent !== "back") {
      const invalid = validateDraft(
        latest.current,
        true,
        new Date().toISOString().slice(0, 10),
        !editing,
      );
      if (invalid) {
        setError(invalid);
        return;
      }
    }
    window.clearTimeout(timer.current);
    void run(async () => {
      if (intent !== "exit") await write(latest.current, intent);
      else if (!editing && status) await write(latest.current, "draft");
      if (intent === "exit") {
        leaving.current = true;
        try {
          await signOut({ redirectUrl: authOrigin + "/sign-in" });
        } catch {
          leaving.current = false;
          throw new ConvexError("Couldn’t sign out. Please try again.");
        }
      }
      if (intent === "edit") home();
    });
  }
  const files = profile.documents.some((r) => r.file);
  const skipSchools = !editing && step === "schools" && !data.schools.length;
  const canSkip =
    (step === "documents" && !files) ||
    (step === "pathways" && !data.pathways.length);
  const forward = editing
    ? "edit"
    : step === "review"
      ? "finish"
      : canSkip
        ? "skip"
        : "next";
  const action = {
    edit: "Save changes",
    finish: "Finish setup",
    skip: "Skip",
    next: "Continue",
  }[forward];
  return (
    <>
      <Header
        status={
          busy
            ? "Working…"
            : status || (!editing && profile.revision ? "Saved" : "")
        }
        disabled={busy}
        exit={() => (editing && status ? setConfirmExit(true) : submit("exit"))}
      />
      <Dialog
        open={confirmExit}
        onOpenChange={setConfirmExit}
        title="Sign out without saving?"
        description="Your unsaved profile changes will be discarded."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmExit(false)}>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmExit(false);
                submit("exit");
              }}
            >
              Discard and sign out
            </Button>
          </>
        }
      />
      <div className={editing ? "setup-edit" : "setup-workspace"}>
        {!editing && <Progress step={step} draft={data} files={files} />}
        <Panel>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (editing && step === "documents") home();
              else if (!skipSchools) submit(forward);
            }}
          >
            <fieldset disabled={busy}>
              <h1>{titles[step]}</h1>
              {step === "review" ? (
                <Review profile={profile} />
              ) : step === "personal" ? (
                <Personal
                  email={profile.email}
                  editing={editing}
                  data={data}
                  change={change}
                />
              ) : step === "documents" ? (
                <Documents rows={profile.documents} run={run} />
              ) : step === "schools" ? (
                <SchoolPicker
                  selected={data.schools}
                  onChange={(schools) => change({ schools })}
                />
              ) : (
                <Pathways data={data} change={change} />
              )}
              {error && (
                <div className="setup-error" role="alert">
                  {error}
                  {error.includes("Reload") ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      type="button"
                      onClick={() => location.reload()}
                    >
                      Reload
                    </Button>
                  ) : (
                    status === "Not saved" &&
                    !editing && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => submit("draft")}
                      >
                        Retry save
                      </Button>
                    )
                  )}
                </div>
              )}
              <div className="setup-footer">
                {editing ? (
                  step !== "documents" && (
                    <Button type="button" variant="ghost" onClick={home}>
                      Cancel
                    </Button>
                  )
                ) : index === 0 ? (
                  <small>Step 1 of {steps.length}</small>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    leading={<Icon name="ChevronLeft" size={16} />}
                    onClick={() => submit("back")}
                  >
                    Back
                  </Button>
                )}
                {skipSchools && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => submit("skip")}
                  >
                    Skip
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={
                    skipSchools ||
                    (!editing && step === "personal" && !data.contactConsent)
                  }
                  variant="accent"
                  className={skipSchools ? undefined : "ml-auto"}
                  trailing={
                    !editing &&
                    step !== "review" && <Icon name="chevron-right" size={16} />
                  }
                >
                  {editing && step === "documents" ? "Back to profile" : action}
                </Button>
              </div>
            </fieldset>
          </form>
        </Panel>
      </div>
    </>
  );
}
function Header({
  status,
  disabled,
  exit,
}: {
  status?: string;
  disabled?: boolean;
  exit?: () => void;
}) {
  return (
    <header className="setup-header">
      <div className="flex items-center gap-2 font-semibold text-xl tracking-tight text-fu-ink">
        <BrandMark size={26} />
        Continua
      </div>
      <div className="setup-session">
        <span className="text-sm text-fu-muted" role="status">
          {status}
        </span>
        {exit && (
          <Button
            type="button"
            variant="ghost"
            disabled={disabled}
            onClick={exit}
          >
            Sign out
          </Button>
        )}
      </div>
    </header>
  );
}
export function StudentLoading() {
  return (
    <main aria-label="Loading student account" className="student-setup">
      <Header disabled exit={() => {}} />
      <div className="setup-summary">
        <Skeleton rows={3} />
      </div>
    </main>
  );
}
export function StudentPortal() {
  const profile = useQuery(api.onboarding.get);
  const { signOut } = useClerk();
  const [signOutError, setSignOutError] = useState(false);
  const [, refresh] = useState(0);
  const initial = useRef<Profile["step"] | undefined>(undefined);
  const view = profile ? currentView(profile) : undefined;
  const url =
    profile && view
      ? profile.step === "home"
        ? routes[view]
        : prefix + "/onboarding/" + view
      : null;
  useEffect(() => {
    function sync() {
      refresh((n) => n + 1);
    }
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(() => {
    if (!view || !url) return;
    initial.current ??= view;
    if (path() !== url) history.replaceState(null, "", url);
    document.title = titles[view] + " | Continua";
    window.scrollTo(0, 0);
  }, [url, view]);
  function open(s: Step | "home") {
    history.pushState(null, "", routes[s]);
    refresh((n) => n + 1);
  }
  if (!profile || !view) return <StudentLoading />;
  return (
    <main aria-label="Student" className="student-setup">
      {view === "home" ? (
        <>
          <Header
            exit={() =>
              void signOut({ redirectUrl: authOrigin + "/sign-in" }).catch(() =>
                setSignOutError(true),
              )
            }
          />
          {signOutError && (
            <p role="alert" className="setup-error">
              Couldn’t sign out. Try again.
            </p>
          )}
          <Summary
            profile={profile}
            open={open}
            welcome={
              initial.current !== undefined && initial.current !== "home"
            }
          />
        </>
      ) : (
        <Editor
          key={view}
          profile={profile}
          step={view}
          home={() => open("home")}
        />
      )}
    </main>
  );
}
