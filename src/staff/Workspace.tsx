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
  accounts?: ReactNode;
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
  ...tabs.slice(1, 3),
  { label: "Info sessions", icon: "UserCheckBulk" },
  ...tabs.slice(3),
];
const subtitles: Record<string, string> = {
  "Applicant pool":
    "Everyone who selected this college, from first interest to enrollment.",
  "Session outcomes":
    "Track unique attendees and their progress through enrollment for this pathway.",
  Activity: "The latest 60 staff changes in this program.",
};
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
    ["Overview", "Staff", "Accounts"].includes(item.label);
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
      {owner && (
        <Select
          className="admin-mobile-nav"
          ariaLabel="Admin section"
          value={tab}
          onValueChange={go}
          options={items.map(({ label }) => ({ value: label, label }))}
        />
      )}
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
          ) : (
            <OverviewLoading />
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
    ? ownerTabs.filter(({ label }) => label !== "Accounts" || !!accounts)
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
  const pool = tab === "Applicant pool";
  const focusTarget = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef("");
  const [actionTarget, setActionTarget] = useState<HTMLDivElement | null>(null);
  const [dirty, setDirty] = useState(false);
  function allowNavigation() {
    if (!dirty) return true;
    if (
      !window.confirm(
        "Leave this program and discard your unsaved rule changes?",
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
  }, [selected]);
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
  const focused = rows.find((r) => encodeURIComponent(r.id) === selected);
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
    <div className="sw-shell" data-system={directory ? "auton" : undefined}>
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
          {collegePicker}
          {directory ? (
            <h1>{header}</h1>
          ) : (
            <span className="sw-crumb">
              {!collegePicker && school} <span aria-hidden="true">/</span>{" "}
              <b>{header}</b>
            </span>
          )}
          {preview && <Badge tone="accent">Synthetic preview</Badge>}
          {tools}
        </div>
        <main className="sw-page">
          {selected ? (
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
                  {focused?.name ??
                    (loading ? "Loading applicant…" : "Applicant unavailable")}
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
                  <p>
                    {loading
                      ? "Checking the applicant pool."
                      : "This row is outside the current pool."}
                  </p>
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
              {!directory && (
                <div className="ap-title">
                  <div className="sw-title">
                    <h1>{tab}</h1>
                    <p>
                      {tab === "Program rules"
                        ? me?.role === "program_director"
                          ? "Review and publish admission requirements and scoring rules."
                          : "View the current admission requirements and scoring rules."
                        : tab === "Cohorts"
                          ? "View application dates, capacity and confirmation deadlines."
                          : subtitles[tab]}
                      {preview &&
                        tab === "Program rules" &&
                        (data.programId === "adn"
                          ? " Based on Continua’s saved LBCC Generic ADN guide."
                          : " Illustrative rules only.")}
                    </p>
                  </div>
                </div>
              )}
              {!pool &&
                tab !== "Staff" &&
                tab !== "Overview" &&
                tab !== "Accounts" &&
                current && (
                  <div className="oa-scope">
                    {!collegePicker && (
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
                    {tab !== "Info sessions" && (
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
          {tab === "Accounts" && directory && accounts}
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
                <div className="sw-guide" role="status">
                  Loading applicants…
                </div>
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
          {tab === "Info sessions" &&
            directory &&
            (sessions ? (
              <Suspense fallback={<p role="status">Loading sessions…</p>}>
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
