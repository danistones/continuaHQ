import { PdfUploadHealth, type LoadPdfStatus } from "./PdfUploadHealth";
import { GridPending } from "../auth/SessionPending";
import { adminTab, adminHash } from "./adminRoute";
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
import { BrandMark } from "../BrandMark";
import {
  Badge,
  Icon,
  Button,
  Select,
  SegmentedControl,
  SidebarNav,
  type IconName,
} from "../ui";
import { roles } from "../../convex/staffChecks";
import type { Applicant } from "../../convex/poolModel";
import {
  type Board,
  type Commands,
  type Program,
  memberName,
  day,
} from "./model";
import { ApplicantPool } from "./ApplicantPool";
import { Cohorts } from "./Cohorts";
import { Rules } from "./Rules";
import "./workspace.css";
import "./pool.css";
import "./admin.css";
import "./staff.css";
const BrandKit = lazy(() => import("../sessions/BrandKit"));
const InfoSessions = lazy(() => import("../sessions/Admin"));
function Events({ data }: { data: Board }) {
  return (
    <ol data-slot="timeline" className="sw-panel sw-log">
      {!data.events.length && <li>No activity yet.</li>}
      {data.events.map((e) => {
        return (
          <li key={e.id}>
            <Icon name="Activity" size={20} />
            <div>
              <h3>{e.action}</h3>
              <p>
                {[
                  e.actor ? memberName(data, e.actor) : "Operator",

                  e.member ? memberName(data, e.member) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            <time dateTime={new Date(e.at).toISOString()}>
              {day(e.at)} ·{" "}
              {new Date(e.at).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </time>
          </li>
        );
      })}
    </ol>
  );
}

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
  ownerName?: string;
  reports?: Reports;
  sessions?: SessionActions;
  outcomeReport?: ReactNode;
};
const tabs: { label: string; icon: IconName }[] = [
  { label: "Applicant pool", icon: "Users" },
  { label: "Program rules", icon: "SettingsBulk" },
  { label: "Cohorts", icon: "CalendarCheckBulk" },
  { label: "Activity", icon: "Activity" },
];
const ownerTabs: typeof tabs = [
  { label: "Overview", icon: "ChartLineBulk" },
  { label: "Staff", icon: "Users" },
  { label: "Accounts", icon: "ShieldBulk" },
  { label: "Provider cleanup", icon: "Refresh" },
  { label: "Brand kit", icon: "image" },
  ...tabs.slice(1, 3),
  { label: "Info sessions", icon: "UserCheckBulk" },
  ...tabs.slice(3),
];
const route = () =>
  typeof location !== "undefined" && location.hash.startsWith("#/applicants/")
    ? location.hash.slice("#/applicants/".length)
    : "";
function Side({
  navigation,
  owner,
  name,
  preview,
  role,
  tab,
  go,
}: {
  navigation?: typeof tabs;
  owner: boolean;
  name: string;
  preview?: boolean;
  role?: string;
  tab: string;
  go: (tab: string) => void;
}) {
  const items = navigation ?? (owner ? ownerTabs : tabs);
  const workspace = (item: (typeof items)[number]) =>
    ["Overview", "Staff", "Accounts", "Provider cleanup", "Brand kit"].includes(
      item.label,
    );
  return (
    <aside className="sw-side">
      <div className="sw-brand">
        <BrandMark size={27} />
        Continua<Badge tone="accent">{owner ? "Admin" : "Staff"}</Badge>
      </div>
      <SidebarNav
        groups={
          owner
            ? [
                {
                  group: "Workspace",
                  items: items.filter(workspace),
                },
                {
                  group: "Programs",
                  items: items.filter((item) => !workspace(item)),
                },
              ]
            : [{ group: "Admissions", items }]
        }
        current={tab}
        onNavigate={go}
      />
      <Select
        className="admin-mobile-nav"
        ariaLabel={owner ? "Admin section" : "Staff section"}
        value={tab}
        onValueChange={go}
        options={items.map(({ label }) => ({ value: label, label }))}
      />
      <div className="sw-foot">
        <a href={preview ? "#principles" : "/principles"}>
          <Icon name="BookBulk" size={19} />
          Our principles
        </a>
        <div>
          <span className="sw-person">
            <span className="sw-initials" aria-hidden="true">
              {name
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")}
            </span>
            {name}
          </span>
          <p>{owner ? "Platform admin" : role}</p>
        </div>
      </div>
    </aside>
  );
}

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
        <Side owner name="Continua admin" tab={tab} go={() => {}} />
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
  ownerName,
  reports,
  sessions,
  outcomeReport,
  startTab,
  rememberTab,
}: Props) {
  const me = data.members.find((m) => m.id === data.me);
  const name = directory
    ? ownerName || "Continua admin"
    : me?.name || "Staff member";
  const navigation: typeof tabs = directory
    ? ownerTabs.filter(
        ({ label }) =>
          (label !== "Accounts" || !!accounts) &&
          (label !== "Provider cleanup" || !!providerCleanup) &&
          (label !== "Brand kit" || !!sessions),
      )
    : outcomeReport
      ? [
          ...tabs.slice(0, 3),
          { label: "Session outcomes", icon: "ChartLineBulk" },
          ...tabs.slice(3),
        ]
      : tabs;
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
  const header = selected ? "Applicant review" : tab;
  return (
    <div
      className="sw-shell"
      data-system="auton"
      data-portal={directory ? "admin" : "staff"}
    >
      <Side
        navigation={navigation}
        owner={!!directory}
        name={name}
        preview={preview}
        role={me ? roles[me.role] : ""}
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
                tab !== "Staff" &&
                tab !== "Overview" &&
                tab !== "Accounts" &&
                tab !== "Provider cleanup" &&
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
          {tab === "Activity" &&
            (directory ? (
              <section className="sw-panel admin-activity">
                <header className="sw-head">
                  <h2>Recent changes</h2>
                  <span className="sw-muted">
                    {data.events.length}{" "}
                    {data.events.length === 1 ? "event" : "events"}
                  </span>
                </header>
                <Events data={data} />
              </section>
            ) : (
              <Events data={data} />
            ))}
        </main>
      </div>
    </div>
  );
}
