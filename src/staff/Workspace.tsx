import { PdfUploadHealth, type LoadPdfStatus } from "./PdfUploadHealth";
import { GridPending } from "../auth/SessionPending";
import { adminTab, adminHash, adminPages, staffPages } from "./adminRoute";
import { PortalSidebar } from "./PortalSidebar";
import { ApplicantActionTarget } from "./ApplicantActionTarget";
import { ContinuaId, ReceiptCodes } from "../record/RecordIdentity";
import { mainProgramName } from "../../convex/sessionModel";
import type { SessionActions } from "../sessions/Admin";
import { Overview, OverviewLoading, type Reports } from "./Overview";
import { StaffDirectory, type DirectoryProps } from "./StaffDirectory";
import type { PreviewStatus } from "./Status";
import {
  useState,
  useEffect,
  useRef,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import { Badge, Icon, Button, Select, SegmentedControl } from "../ui";
import { roles } from "../../convex/staffChecks";
import type { Applicant } from "../../convex/poolModel";
import { type Board, type Commands, type Program } from "./model";
import { ApplicantPool } from "./ApplicantPool";
import { Cohorts } from "./Cohorts";
import { Rules } from "./Rules";
import "./workspace.css";
import "./pool.css";
import "./admin.css";
import "./staff.css";
const BrandKit = lazy(() => import("../sessions/BrandKit"));
const InfoSessions = lazy(() => import("../sessions/Admin"));
type Props = {
  applicant?: (row: Applicant) => ReactNode;
  receiptCodes?: (row: Applicant) => ReactNode;
  demo?: {
    poolIntro: ReactNode;
    applicant: (row: Applicant) => ReactNode;
  };
  startTab?: string;
  rememberTab?: (tab: string) => void;
  data: Board;
  commands: Commands;
  school: string;
  programs: Program[];
  choose: (value: string) => void;
  tools: ReactNode;
  preview?: boolean;
  previewStatus?: PreviewStatus;
  testerPool?: { active: boolean; select: (active: boolean) => void };
  rows: Applicant[];
  loading?: boolean;
  collegePicker?: ReactNode;
  directory?: DirectoryProps;
  accounts?:
    ReactNode | ((openCleanup: (receipt: string) => void) => ReactNode);
  pdfHealth?: LoadPdfStatus;
  providerCleanup?: (receipt: string) => ReactNode;
  reports?: Reports;
  sessions?: SessionActions;
  outcomeReport?: ReactNode;
};
const route = () =>
  typeof location !== "undefined" && location.hash.startsWith("#/applicants/")
    ? location.hash.slice("#/applicants/".length)
    : "";
export function OwnerLoading({
  tab,
  tools,
  error,
}: {
  tab: string;
  tools: ReactNode;
  error: string;
}) {
  return (
    <div className="sw-shell" data-system="auton">
      <div inert>
        <PortalSidebar owner tab={tab} go={() => {}} />
      </div>
      <div className="sw-body">
        <div className="sw-top">
          <h1>{tab}</h1>
          {tools}
        </div>
        <main className="sw-page">
          {error ? (
            <p role="alert" className="sw-panel ov-note">
              {error}
            </p>
          ) : tab === "Overview" ? (
            <OverviewLoading />
          ) : (
            <GridPending label={"Loading " + tab} />
          )}
        </main>
      </div>
    </div>
  );
}
export function Workspace({
  applicant,
  receiptCodes,
  demo,
  data,
  commands,
  school,
  programs,
  choose,
  tools,
  preview,
  previewStatus,
  testerPool,
  rows,
  loading = false,
  collegePicker,
  directory,
  accounts,
  providerCleanup,
  pdfHealth,
  reports,
  sessions,
  outcomeReport,
  startTab,
  rememberTab,
}: Props) {
  const me = data.members.find((m) => m.id === data.me);
  const navigation = directory
    ? adminPages.filter(
        ({ label }) =>
          (label !== "Accounts" || !!accounts) &&
          (label !== "Provider cleanup" || !!providerCleanup) &&
          (label !== "Brand kit" || !!sessions),
      )
    : staffPages.filter(
        ({ label }) => label !== "Session outcomes" || !!outcomeReport,
      );
  const [tab, navigate] = useState(
      navigation.find(({ label }) => label === startTab)?.label ??
        navigation[0].label,
    ),
    [selected, select] = useState(() => (directory ? "" : route())),
    [message, notify] = useState("");
  useEffect(() => {
    if (!message || tab !== "Info sessions") return;
    const timer = window.setTimeout(() => notify(""), 6000);
    return () => window.clearTimeout(timer);
  }, [message, tab]);
  useEffect(() => {
    if (!outcomeReport && tab === "Session outcomes")
      navigate("Applicant pool");
  }, [tab, outcomeReport]);
  const [cleanupReceipt, setCleanupReceipt] = useState("");
  useEffect(() => {
    if (tab !== "Provider cleanup") setCleanupReceipt("");
  }, [tab]);
  const pool = tab === "Applicant pool";
  const focused = selected
    ? rows.find((r) => encodeURIComponent(r.id) === selected)
    : undefined;
  const focusTarget = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef("");
  const [actionTarget, setActionTarget] = useState<HTMLDivElement | null>(null);
  const [dirty, setDirty] = useState(false);
  function allowNavigation() {
    if (!dirty) return true;
    if (
      !window.confirm(
        tab === "Brand kit"
          ? "Discard your unsaved brand changes?"
          : "Leave this program and discard your unsaved rule changes?",
      )
    )
      return false;
    setDirty(false);
    return true;
  }
  useEffect(() => {
    if (selected) {
      returnTo.current = selected;
      focusTarget.current?.focus();
    } else if (returnTo.current) {
      const hash = "#/applicants/" + returnTo.current;
      Array.from(document.querySelectorAll<HTMLAnchorElement>(".rq-identity"))
        .find((a) => a.hash === hash)
        ?.focus();
      returnTo.current = "";
    }
  }, [selected, !!focused]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (directory) return;
    const sync = () => {
      select(route());
      if (route()) {
        navigate("Applicant pool");
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  // Synthetic previews and applicant routes have their own navigation.
  useEffect(() => {
    if (!rememberTab) return;
    const sync = () => {
      if (preview && location.hash === "#principles") return;
      const next = adminTab(location.hash);
      if (next !== tab && !allowNavigation()) {
        history.replaceState(null, "", adminHash(tab));
        return;
      }
      if (
        location.hash &&
        location.hash !== "#info-sessions/analytics" &&
        location.hash !== adminHash(next)
      )
        history.replaceState(null, "", adminHash(next));
      if (next !== tab) {
        notify("");
        navigate(next);
        rememberTab(next);
        window.scrollTo(0, 0);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [tab, dirty, rememberTab, preview]);
  const go = (next: string) => {
    if (next !== tab && !allowNavigation()) return;
    if (selected) {
      history.replaceState(null, "", "#staff");
      select("");
    }
    notify("");
    navigate(next);
    if (rememberTab && next !== tab) {
      location.hash = adminHash(next);
      rememberTab(next);
      window.scrollTo(0, 0);
    } else if (
      preview &&
      directory &&
      document.body.dataset.sessions &&
      next !== tab
    ) {
      // The gallery unmounts the workspace when presenting a QR page.
      // Restore the correct section when the presenter returns.
      history.replaceState(null, "", adminHash(next));
      window.scrollTo(0, 0);
    }
  };
  const current = programs.find((p) => p.value === data.programId);
  const atCollege = programs.filter(
    (p) => p.institutionId === current?.institutionId,
  );
  const paths = atCollege.filter((p) => p.department === current?.department);
  function changePath(value: string) {
    if (!value || value === data.programId || !allowNavigation()) return;
    notify("");
    choose(value);
  }
  const colleges = programs.filter(
    (p, i) =>
      i === programs.findIndex((q) => q.institutionId === p.institutionId),
  );
  const departments = atCollege.filter(
    (p, i) => i === atCollege.findIndex((q) => q.department === p.department),
  );
  const header = selected ? "Applicant profile" : tab;
  return (
    <div
      className="sw-shell"
      data-system="auton"
      data-portal={directory ? "admin" : "staff"}
    >
      <PortalSidebar
        pages={navigation}
        owner={!!directory}
        preview={preview}
        staff={
          !directory && me ? { name: me.name, role: roles[me.role] } : undefined
        }
        tab={tab}
        go={go}
      />
      <div className="sw-body">
        <div className="sw-top">
          {selected ? (
            <span className="staff-section">{header}</span>
          ) : (
            <h1>{header}</h1>
          )}
          {collegePicker ||
            (!directory && <span className="staff-campus">{school}</span>)}
          {preview && <Badge tone="accent">Synthetic preview</Badge>}
          {tools}
        </div>
        <main className="sw-page">
          {directory && pdfHealth && (
            <PdfUploadHealth load={pdfHealth} overview={tab === "Overview"} />
          )}
          {selected && !focused && loading ? (
            <GridPending label="Loading applicant" />
          ) : selected ? (
            <>
              <Button
                variant="ghost"
                leading={<Icon name="ChevronLeft" size={16} />}
                onClick={() => go("Applicant pool")}
              >
                Applicant pool
              </Button>
              <section className="sw-title">
                <h1 ref={focusTarget} tabIndex={-1}>
                  {focused?.name ?? "Applicant unavailable"}
                </h1>
                {focused ? (
                  <p>
                    {[
                      programs.find((p) => p.value === focused.programId)
                        ?.label ?? "Undecided",
                      focused.cohort,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : (
                  <p>This row is outside the current pool.</p>
                )}
                {focused && (
                  <div className="sw-applicant-bar">
                    <div className="ct-identity">
                      {testerPool?.active && (
                        <Badge tone="warning">Tester</Badge>
                      )}
                      <ContinuaId value={focused.continuaId} />
                      {focused.attendedOn &&
                        (preview ? (
                          <ReceiptCodes
                            receipts={[
                              {
                                date: focused.attendedOn,
                                program: "",
                                code:
                                  "DEMO-2026-" +
                                  focused.id.split("-").pop()!.padStart(4, "0"),
                              },
                            ]}
                          />
                        ) : (
                          receiptCodes?.(focused)
                        ))}
                    </div>
                    <div
                      ref={setActionTarget}
                      className="sw-applicant-actions"
                    />
                  </div>
                )}
              </section>
              {focused && (
                <ApplicantActionTarget.Provider value={actionTarget}>
                  {demo?.applicant(focused) ?? applicant?.(focused)}
                </ApplicantActionTarget.Provider>
              )}
            </>
          ) : (
            <>
              {!pool &&
                navigation.find((page) => page.label === tab)?.group !==
                  "Workspace" &&
                current && (
                  <div className="oa-scope">
                    {directory && !collegePicker && (
                      <div>
                        <span>College</span>
                        <Select
                          ariaLabel="College"
                          value={current.institutionId ?? school}
                          options={colleges.map((p) => ({
                            value: p.institutionId ?? school,
                            label: p.school ?? school,
                          }))}
                          onValueChange={(id) =>
                            changePath(
                              colleges.find((p) => p.institutionId === id)
                                ?.value ?? "",
                            )
                          }
                        />
                      </div>
                    )}
                    {tab !== "Brand kit" && (
                      <div>
                        <span>Program</span>
                        <Select
                          ariaLabel="Program"
                          value={current.department ?? current.label}
                          options={departments.map((p) => ({
                            value: p.department ?? p.label,
                            label:
                              tab === "Info sessions"
                                ? mainProgramName(p.department ?? p.label)
                                : (p.department ?? p.label),
                          }))}
                          onValueChange={(dept) =>
                            changePath(
                              departments.find(
                                (p) => (p.department ?? p.label) === dept,
                              )?.value ?? "",
                            )
                          }
                        />
                      </div>
                    )}
                    {tab !== "Brand kit" && tab !== "Info sessions" && (
                      <div>
                        <span>Pathway</span>
                        <Select
                          ariaLabel="Pathway"
                          value={data.programId}
                          options={paths}
                          onValueChange={changePath}
                        />
                      </div>
                    )}
                  </div>
                )}
              {message && (
                <div
                  className={
                    tab === "Info sessions"
                      ? "sw-notice is-notice"
                      : "sw-notice"
                  }
                  role="status"
                >
                  <Icon name="CircleCheck" size={18} />
                  {message}
                  <Button variant="ghost" size="sm" onClick={() => notify("")}>
                    Dismiss
                  </Button>
                </div>
              )}
            </>
          )}
          {tab === "Overview" && directory && (
            <Overview board={data} reports={reports} directory={directory} />
          )}
          {tab === "Accounts" &&
            directory &&
            (typeof accounts === "function"
              ? accounts((receipt) => {
                  setCleanupReceipt(receipt);
                  go("Provider cleanup");
                })
              : accounts)}
          {tab === "Provider cleanup" &&
            directory &&
            providerCleanup?.(cleanupReceipt)}
          {tab === "Staff" && directory && <StaffDirectory {...directory} />}
          {!directory && (
            <div className="ap-keep" hidden={!pool || !!selected}>
              {demo?.poolIntro}
              {testerPool && (
                <div className="flex flex-wrap items-center gap-3">
                  <SegmentedControl
                    options={["Live", "Testers"]}
                    defaultValue={testerPool.active ? "Testers" : "Live"}
                    onChange={(value) => testerPool.select(value === "Testers")}
                  />
                  {testerPool.active && (
                    <span className="text-sm text-fu-muted" role="status">
                      Test records only. Live applicant counts stay separate.
                    </span>
                  )}
                </div>
              )}
              {loading && !rows.length ? (
                <GridPending label="Loading applicants" />
              ) : (
                <ApplicantPool
                  key={testerPool?.active ? "testers" : "live"}
                  onProgram={choose}
                  previewStatus={previewStatus}
                  confirmEnrollment={commands?.confirmEnrollment}
                  rows={rows}
                  programs={programs}
                  loading={loading}
                />
              )}
            </div>
          )}
          {tab === "Program rules" && (
            <Rules
              dirtyChanged={setDirty}
              templates={programs
                .filter((p) => p.value !== data.programId)
                .flatMap((p) => p.templates ?? [])}
              key={
                data.programId +
                "-" +
                (directory ? "owner" : me?.role) +
                "-" +
                (directory || me?.role === "program_director"
                  ? "editing"
                  : data.activeRevision)
              }
              data={data}
              commands={commands}
            />
          )}
          {tab === "Cohorts" && (
            <Cohorts
              key={data.programId}
              data={data}
              commands={commands}
              preview={preview}
              notify={notify}
            />
          )}
          {tab === "Brand kit" && directory && sessions && (
            <Suspense fallback={<GridPending label="Loading brand kit" />}>
              <BrandKit
                key={current?.institutionId ?? school}
                school={current?.school ?? school}
                program={mainProgramName(current?.department ?? data.name)}
                code={sessions.schoolCode ?? ""}
                kit={sessions.kit}
                preview={!!sessions.preview}
                dirtyChanged={setDirty}
              />
            </Suspense>
          )}
          {tab === "Info sessions" &&
            directory &&
            (sessions ? (
              <Suspense fallback={<GridPending label="Loading sessions" />}>
                <InfoSessions
                  key={data.programId}
                  actions={sessions}
                  school={current?.school ?? school ?? ""}
                  name={mainProgramName(current?.department ?? data.name)}
                  notify={notify}
                />
              </Suspense>
            ) : (
              <p>Session management is unavailable in this preview.</p>
            ))}
          {tab === "Session outcomes" && outcomeReport}
        </main>
      </div>
    </div>
  );
}
