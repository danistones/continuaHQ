import { needsPilotGuide, publishedProfile } from "./publishedProfile";
import { pilotSlug } from "../guideRoutes";
import { BrandMark } from "../BrandMark";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useClerk } from "@clerk/react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { selectedSchools } from "../../convex/adnSchools";
import {
  canonicalStep,
  personalErrors,
  steps,
  validateDraft,
  type Draft,
  type Step,
} from "../../convex/setup";
import { ProfilePhoto } from "./ProfilePhoto";
import { Badge, Button, Dialog, Icon, Panel, Skeleton, Tile } from "../ui";
import { Personal, Pathways } from "./Fields";
import { SchoolGuide, SchoolPicker } from "./SchoolPicker";
import { PersonalSummary, Review, reviewCount } from "./Review";
import { Estimate, Findings } from "./RecordDetails";
import { missingEvidence } from "../../convex/evidence";
import {
  selectedPlans,
  pathwayGap,
  pathwayLabel,
  withSingleCohorts,
} from "../../convex/intake";
import { Documents, focusEvidence } from "./Documents";
import { portal, authOrigin, localStudent } from "../authTarget";
import "./student.css";
import "./review.css";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
const AccessDialog = lazy(() =>
  import("../record/Editors").then((m) => ({ default: m.Sharing })),
);
const Applications = lazy(() => import("../applications/Applications"));
const ProfileDocuments = lazy(() => import("../record/ProfileDocuments"));
const PointTracker = lazy(() => import("../points/PointTracker"));
const StudentRecord = lazy(() => import("../record/StudentRecord"));
const titles = {
  points: "Point tracker",
  record: "Student record",
  "personal-information": "Personal information",
  colleges: "Colleges",
  pathways: "Pathways",
  documents: "Documents",
  review: "Review",
  home: "Student profile",
};
const short = {
  "personal-information": "Personal",
  colleges: "Colleges",
  pathways: "Pathways",
  documents: "Docs",
  review: "Review",
};
const prefix = portal === "student" ? "" : "/student";
const routes = {
  points: prefix + "/points",
  record: prefix + "/record",
  home: prefix + "/home",
  "personal-information": prefix + "/profile",
  colleges: prefix + "/interests#colleges",
  pathways: prefix + "/interests#pathways",
  documents: prefix + "/documents",
  review: prefix + "/onboarding/review",
};
const path = () => location.pathname.replace(/\/$/, "") + location.hash;
function currentView(profile: Profile) {
  if (localStudent && path() === routes.record) return "record";
  if (profile.step !== "home") return canonicalStep(profile.step);
  if (path() === routes.points) return "points";
  if (path() === routes.record) return "record";
  if (
    path() === prefix + "/interests" ||
    path() === prefix + "/interests#schools"
  )
    return "colleges";
  return steps.find((s) => s !== "review" && routes[s] === path()) ?? "home";
}
function message(error: unknown) {
  if (error instanceof ConvexError && typeof error.data === "string")
    return error.data;
  if (error instanceof RangeError) return error.message;
  return "We couldn’t finish that request. Check your connection and try again.";
}

function RecordButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      className="sm:ml-auto"
      leading={<Icon name="BookBulk" size={18} />}
      onClick={onClick}
    >
      Student record
    </Button>
  );
}

function Summary({
  profile,
  open,
  welcome,
}: {
  profile: Profile;
  open: (
    s: Step | "points" | "record",
    target?: string,
    criterion?: string,
  ) => void;
  welcome: boolean;
}) {
  const d = profile.draft;
  const options = useQuery(api.records.sharing, {});
  const [reviewAccess, showAccess] = useState(false);
  const needsNotice = options?.some((o) => o.needsNotice);
  const needsContact = options?.some((o) => o.shared && o.needsContact);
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
  return (
    <div className="setup-summary">
      <Suspense fallback={<Skeleton rows={3} />}>
        <Applications
          profile={profile}
          open={open}
          greeting={
            <>
              <ProfilePhoto
                initials={name.slice(0, 1) + d.lastName.trim().slice(0, 1)}
              />
              <h1>
                {welcome ? "Welcome" : "Welcome back"}, {name}
              </h1>
            </>
          }
        />
      </Suspense>
      {needsNotice && (
        <Panel
          title="Program access"
          action={
            <Button size="sm" onClick={() => showAccess(true)}>
              Review updated file access
            </Button>
          }
        >
          <p className="setup-hint">
            Your earlier permissions limit what admissions staff can review.
            Confirm access once for each listed program to share your contact
            information and supporting PDFs.
          </p>
        </Panel>
      )}
      {reviewAccess && (
        <Suspense fallback={<Skeleton rows={2} />}>
          <AccessDialog close={() => showAccess(false)} />
        </Suspense>
      )}
      {needsContact && (
        <Panel
          title="Contact permission"
          action={edit("personal-information", "Review contact permission")}
        >
          <p className="setup-hint">
            Review your contact permission and save your profile to share
            contact details with admissions staff.
          </p>
        </Panel>
      )}
      <Findings
        profile={profile}
        openDocuments={() => open("documents")}
        track={(id, criterion) => open("points", id, criterion)}
        profileView
      />
      <Panel
        title="Personal information"
        action={edit("personal-information", "Edit profile")}
      >
        <PersonalSummary profile={profile} full />
      </Panel>
      <div className="setup-pair">
        <Panel title="Colleges" action={edit("colleges")}>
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
          <div className="flex gap-2 flex-wrap profile-pathways">
            {d.pathways.length ? (
              selectedPlans(d, profile.programRules).map((p) => (
                <Badge tone="accent" key={p.id}>
                  {p.college} · {pathwayLabel(p)}
                </Badge>
              ))
            ) : (
              <small>No pathways selected yet.</small>
            )}
          </div>
        </Panel>
      </div>
      <Panel title="Documents" action={edit("documents", "Manage files")}>
        <Suspense fallback={<Skeleton rows={3} />}>
          <ProfileDocuments show={(key) => open("record", key)} />
        </Suspense>
      </Panel>
      <Estimate profile={profile} track={(id) => open("points", id)} />
    </div>
  );
}
function Progress({ step }: { step: Step }) {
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
          return (
            <li
              key={s}
              aria-label={titles[s]}
              aria-current={s === step ? "step" : undefined}
              data-saved={i < index}
            >
              <span>{i < index ? <Icon name="check" size={16} /> : i + 1}</span>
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

type SaveIntent = "draft" | "back" | "next" | "finish" | "edit";
function Editor({
  profile,
  step,
  home,
  choosePathways,
  record,
}: {
  profile: Profile;
  step: Step;
  home: () => void;
  choosePathways: () => void;
  record: () => void;
}) {
  const editing = profile.step === "home";
  const access = useQuery(
    api.records.sharing,
    editing && step === "personal-information" ? {} : "skip",
  );
  const [confirmed, setConfirmed] = useState(0);
  const reviewing = step === "review" && !editing && confirmed < reviewCount;
  const { signOut } = useClerk();
  const save = useMutation(api.onboarding.save);
  const [data, setData] = useState<Draft>(() => {
    const draft = profile.draft;
    if (step !== "pathways") return draft;
    const cohorts = withSingleCohorts(
      draft.pathways,
      draft.cohorts ?? [],
      profile.programRules,
    );
    return cohorts.length ? { ...draft, cohorts } : draft;
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [confirmExit, setConfirmExit] = useState<"signOut" | "record" | null>(
    null,
  );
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
  function write(
    draft: Draft,
    intent: SaveIntent,
    revisit?: Exclude<Step, "review">,
  ) {
    const op = queue.current.then(async () => {
      revision.current = await save({
        collegeNotice: 1,
        ...(intent === "finish" || (intent === "edit" && step === "pathways")
          ? { recordNotice: 2 as const }
          : {}),
        draft,
        revision: revision.current,
        intent,
        revisit,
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
    if (patch.schools || patch.pathways) {
      draft.pathways = selectedPlans(draft, profile.programRules).map(
        (p) => p.id,
      );
      draft.cohorts = draft.cohorts?.filter((c) =>
        draft.pathways.includes(c.program),
      );
      draft.responses = (draft.responses ?? []).filter((r) =>
        draft.pathways.includes(r.program),
      );
    }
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
  const personal = step === "personal-information";
  const [reveal, setReveal] = useState(false);
  const issues = personal
    ? personalErrors(data, new Date().toISOString().slice(0, 10), !editing)
    : {};
  const remaining = Object.keys(issues);
  const showAll =
    reveal || (!editing && !!data.contactConsent && !!data.documentConsent);
  const showShortcut =
    remaining.length > 0 &&
    (editing ||
      reveal ||
      data.contactConsent ||
      data.documentConsent ||
      remaining.every(
        (id) => id === "contactConsent" || id === "documentConsent",
      ));
  function firstProblem() {
    setReveal(true);
    requestAnimationFrame(() => {
      const control = document.getElementById(remaining[0]);
      if (!control) return;
      const details = control.closest("details");
      if (details) details.open = true;
      control.focus({ preventScroll: true });
      control.scrollIntoView({ block: "center" });
    });
  }
  const addedCollege =
    editing &&
    step === "colleges" &&
    data.schools.some((id) => !profile.draft.schools.includes(id));
  function submit(intent: "exit" | SaveIntent) {
    if (intent !== "exit" && intent !== "draft" && intent !== "back") {
      if (remaining.length) return firstProblem();
      // Let the server reconcile prior answers against the newly selected term.
      const invalid = validateDraft(
        step === "pathways"
          ? { ...latest.current, responses: [] }
          : latest.current,
        true,
        new Date().toISOString().slice(0, 10),
        !editing,
        profile.programRules,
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
      if (intent === "edit") (addedCollege ? choosePathways : home)();
    });
  }
  const missing =
    !editing && (step === "documents" || step === "review")
      ? missingEvidence(
          data,
          profile.documents,
          profile.requests,
          profile.coverage,
          profile.programRules,
        )
      : [];
  const permissionNeeded =
    !profile.draft.documentConsent &&
    (editing ? step === "documents" : step !== "personal-information");
  const needsCohort =
    step === "pathways" &&
    profile.programRules.some(
      (r) =>
        data.pathways.includes(r.id) &&
        r.cohorts?.length &&
        !data.cohorts?.some((c) => c.program === r.id),
    );
  const emptyChoice =
    needsCohort ||
    (!editing &&
      ((step === "colleges" && !data.schools.length) ||
        (step === "pathways" && pathwayGap(data.schools, data.pathways)) ||
        reviewing ||
        permissionNeeded ||
        missing.length > 0));
  const forward = editing ? "edit" : step === "review" ? "finish" : "next";
  const action = {
    edit: addedCollege ? "Save & choose pathways" : "Save changes",
    finish: "Complete",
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
        exit={() =>
          editing && status ? setConfirmExit("signOut") : submit("exit")
        }
      />
      <Dialog
        open={confirmExit !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmExit(null);
        }}
        title={
          confirmExit === "record"
            ? "Open student record without saving?"
            : "Sign out without saving?"
        }
        description="Your unsaved profile changes will be discarded."
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmExit(null)}>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmExit(null);
                if (confirmExit === "record") record();
                else submit("exit");
              }}
            >
              {confirmExit === "record"
                ? "Discard and open record"
                : "Discard and sign out"}
            </Button>
          </div>
        }
      />
      <div
        className={
          (editing ? "setup-edit" : "setup-workspace") +
          (!editing || personal ? " setup-bounded" : "")
        }
      >
        {!editing && <Progress step={step} />}
        <Panel>
          <form
            noValidate={personal}
            onSubmit={(e) => {
              e.preventDefault();
              if (!emptyChoice) submit(forward);
            }}
          >
            <fieldset disabled={busy}>
              <div className="setup-title">
                {editing && step === "personal-information" ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <h1>{titles[step]}</h1>
                    <RecordButton
                      onClick={() =>
                        status ? setConfirmExit("record") : record()
                      }
                    />
                  </div>
                ) : (
                  <h1>{titles[step]}</h1>
                )}
              </div>
              <div className="setup-scroll">
                {permissionNeeded ? (
                  <section className="setup-part">
                    <h2>Document permission needed</h2>
                    <p>
                      Review how your files are processed in Personal
                      information. Your saved records will stay in place.
                    </p>
                    <Button
                      variant="accent"
                      type="button"
                      onClick={() =>
                        editing
                          ? location.assign(routes["personal-information"])
                          : void run(() =>
                              write(
                                latest.current,
                                "back",
                                "personal-information",
                              ),
                            )
                      }
                    >
                      Review document permission
                    </Button>
                  </section>
                ) : step === "review" ? (
                  <Review
                    confirmed={confirmed}
                    confirm={() => setConfirmed(confirmed + 1)}
                    blocked={missing.length > 0}
                    profile={profile}
                    open={(s) =>
                      void run(() => write(latest.current, "back", s))
                    }
                  />
                ) : step === "personal-information" ? (
                  <Personal
                    issues={issues}
                    showAll={showAll}
                    email={profile.email}
                    editing={editing}
                    locked={
                      access?.some((o) => o.shared && !o.needsNotice)
                        ? profile.draft
                        : undefined
                    }
                    data={data}
                    change={change}
                  />
                ) : step === "documents" ? (
                  <Documents
                    profile={profile}
                    run={run}
                    data={data}
                    change={change}
                  />
                ) : step === "colleges" ? (
                  <SchoolPicker
                    selected={data.schools}
                    onChange={(schools) => change({ schools })}
                  />
                ) : (
                  <Pathways
                    data={data}
                    change={change}
                    rules={profile.programRules}
                  />
                )}
                {!permissionNeeded &&
                  missing.length > 0 &&
                  (step === "review" || profile.coverage) && (
                    <button
                      className="next-document"
                      type="button"
                      onClick={() =>
                        step === "review"
                          ? submit("back")
                          : focusEvidence(missing[0].target)
                      }
                    >
                      <Icon name="FileUpload" size={17} />
                      {missing[0].message}
                      <Icon name="chevron-right" size={18} />
                    </button>
                  )}
              </div>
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
                  <Button type="button" variant="ghost" onClick={home}>
                    Cancel
                  </Button>
                ) : index === 0 ? (
                  !showShortcut ? (
                    <small>Step 1 of {steps.length}</small>
                  ) : null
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
                {showShortcut && (
                  <button
                    type="button"
                    className="setup-fix"
                    onClick={firstProblem}
                  >
                    <Icon name="AlertTriangleBulk" size={16} />
                    Check {remaining.length}{" "}
                    {remaining.length === 1 ? "field" : "fields"}
                  </button>
                )}
                {reviewing ? (
                  <small role="status">
                    {confirmed} of {reviewCount} sections confirmed
                  </small>
                ) : (
                  <Button
                    type="submit"
                    disabled={emptyChoice || remaining.length > 0}
                    variant="accent"
                    className="ml-auto"
                    trailing={
                      !editing &&
                      step !== "review" && (
                        <Icon name="chevron-right" size={16} />
                      )
                    }
                  >
                    {action}
                  </Button>
                )}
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
  const data = useQuery(api.onboarding.get, { version: 2 });
  const guide = useQuery(
    api.guides.get,
    needsPilotGuide(data) ? { slug: pilotSlug } : "skip",
  );
  const profile = useMemo(() => publishedProfile(data, guide), [data, guide]);
  const { signOut } = useClerk();
  const [signOutError, setSignOutError] = useState(false);
  const [, refresh] = useState(0);
  const [sourceFile, setSourceFile] = useState<string>();
  const initial = useRef<Profile["step"] | "points" | "record" | undefined>(
    undefined,
  );
  const view = profile ? currentView(profile) : undefined;
  const url =
    profile && view
      ? profile.step === "home" || view === "record"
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
  function open(
    s: Step | "home" | "points" | "record",
    target?: string,
    criterion?: string,
  ) {
    setSourceFile(s === "record" ? target : undefined);
    history.pushState(
      s === "points" && target ? { program: target, criterion } : null,
      "",
      routes[s],
    );
    refresh((n) => n + 1);
  }
  if (!profile || !view) return <StudentLoading />;
  return (
    <main aria-label="Student" className="student-setup">
      {view === "home" || view === "points" || view === "record" ? (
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
          {view === "points" ? (
            <Suspense
              fallback={
                <p className="setup-summary" role="status">
                  Loading program points…
                </p>
              }
            >
              <PointTracker
                initialPlan={history.state?.program}
                initialCriterion={history.state?.criterion}
                profile={profile}
                home={() => open("home")}
                documents={() => open("documents")}
              />
            </Suspense>
          ) : view === "record" ? (
            <Suspense
              fallback={
                <p className="setup-summary" role="status">
                  Loading student record…
                </p>
              }
            >
              <StudentRecord
                home={() => open("home")}
                initialFile={sourceFile}
              />
            </Suspense>
          ) : (
            <Summary
              profile={profile}
              open={open}
              welcome={
                initial.current !== undefined &&
                initial.current !== "home" &&
                initial.current !== "points" &&
                initial.current !== "record"
              }
            />
          )}
        </>
      ) : (
        <Editor
          key={
            view === "review"
              ? JSON.stringify([
                  profile.revision,
                  profile.documents.map((r) => r.file?.uploadedAt),
                  profile.checks.map((c) => [c.key, c.status]),
                ])
              : view
          }
          profile={profile}
          step={view}
          home={() => open("home")}
          choosePathways={() => open("pathways")}
          record={() => open("record")}
        />
      )}
    </main>
  );
}
