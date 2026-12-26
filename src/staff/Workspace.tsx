import { StaffDirectory, type DirectoryProps } from "./StaffDirectory";
import type { PreviewStatus } from "./Status";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { BrandMark } from "../BrandMark";
import { Badge, Icon, Button, Select, SidebarNav, type IconName } from "../ui";
import { assessments, states, roles } from "../../convex/staffChecks";
import type { Applicant } from "../../convex/poolModel";
import {
  type Board,
  type Commands,
  type Program,
  memberName,
  day,
} from "./model";
import { Review, type Edit } from "./Editors";
import { ApplicantPool } from "./ApplicantPool";
import { Cohorts } from "./Cohorts";
import { Rules } from "./Rules";
import "./workspace.css";
import "./pool.css";
type SectionProps = { data: Board; edit: (e: Edit) => void };
function Checks({ data, edit }: SectionProps) {
  return (
    <>
      {assessments.map((a) => {
        const items = a.items.map(([item, title, prompt]) => ({
          title,
          prompt,
          row: data.checks.find((c) => c.item === item) ?? {
            item,
            state: "open" as const,
            reference: "",
            revision: 0,
            owner: data.me,
          },
        }));
        return (
          <section className="sw-panel sw-assessment" key={a.title}>
            <div className="sw-head">
              <h2>{a.title}</h2>
              <Badge>
                {items.filter((i) => i.row.state === "reviewed").length} /{" "}
                {items.length} reviewed
              </Badge>
              <a href={a.href} target="_blank" rel="noreferrer">
                LBCC guidance ↗
              </a>
            </div>
            {items.map(({ row, title, prompt }) => (
              <div className="sw-item" key={row.item}>
                <div>
                  <h3>{title}</h3>
                  <p>{row.reference || prompt}</p>
                  {row.revision > 0 && (
                    <small>Last updated by {memberName(data, row.owner)}</small>
                  )}
                </div>
                <Badge
                  tone={
                    row.state === "reviewed"
                      ? "positive"
                      : row.state === "blocked"
                        ? "warning"
                        : row.state === "prepared"
                          ? "accent"
                          : "neutral"
                  }
                >
                  {states[row.state]}
                </Badge>
                {
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={"Update " + title}
                    onClick={() => edit({ row, title, prompt })}
                  >
                    Update
                  </Button>
                }
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}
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
  rows: Applicant[];
  loading?: boolean;
  collegePicker?: ReactNode;
  directory?: DirectoryProps;
  ownerName?: string;
};
const tabs: { label: string; icon: IconName }[] = [
  { label: "Applicant pool", icon: "Users" },
  { label: "Program rules", icon: "SettingsBulk" },
  { label: "Cohorts", icon: "CalendarCheckBulk" },
  { label: "Assessments", icon: "ShieldBulk" },
  { label: "Activity", icon: "Activity" },
];
const subtitles: Record<string, string> = {
  Staff: "Invite staff and manage their program access.",
  "Applicant pool":
    "Everyone who selected this college, from first interest to enrollment.",
  "Program rules":
    "Publish eligibility and scoring rules for students and future cohorts.",
  Cohorts:
    "Set application dates, seats and post-acceptance requirements for each intake.",
  Assessments:
    "Prepare evidence for college review. Internal progress does not imply approval.",
  Activity: "The latest 60 staff changes in this program.",
};
const route = () =>
  typeof location !== "undefined" && location.hash.startsWith("#/applicants/")
    ? location.hash.slice("#/applicants/".length)
    : "";
export function Workspace({
  data,
  commands,
  school,
  programs,
  choose,
  tools,
  preview,
  previewStatus,
  rows,
  loading = false,
  collegePicker,
  directory,
  ownerName,
  startTab,
  rememberTab,
}: Props) {
  const me = data.members.find((m) => m.id === data.me);
  const name = directory
    ? ownerName || "Continua owner"
    : me?.name || "Staff member";
  const [tab, navigate] = useState(
      startTab ?? (directory ? "Staff" : "Applicant pool"),
    ),
    [selected, select] = useState(() => (directory ? "" : route())),
    [edit, setEdit] = useState<Edit>(),
    [message, notify] = useState("");
  const pool = tab === "Applicant pool";
  const focusTarget = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef("");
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
  const focused = rows.find((r) => encodeURIComponent(r.id) === selected);
  const go = (next: string) => {
    if (next !== tab && !allowNavigation()) return;
    if (selected) {
      history.replaceState(null, "", "#staff");
      select("");
    }
    notify("");
    navigate(next);
    rememberTab?.(next);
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
    <div className="sw-shell">
      <aside className="sw-side">
        <div className="sw-brand">
          <BrandMark size={27} />
          Continua<Badge tone="accent">{directory ? "Owner" : "Staff"}</Badge>
        </div>
        <SidebarNav
          groups={[
            {
              group: directory ? "Administration" : "Admissions",
              items: directory
                ? [{ label: "Staff", icon: "Users" }, ...tabs.slice(1)]
                : tabs,
            },
          ]}
          current={tab}
          onNavigate={go}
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
            <p>{directory ? "Platform owner" : me ? roles[me.role] : ""}</p>
          </div>
        </div>
      </aside>
      <div className="sw-body">
        <div className="sw-top">
          {collegePicker}
          <span className="sw-crumb">
            {!collegePicker && (tab === "Staff" ? "Administration" : school)}{" "}
            <span aria-hidden="true">/</span> <b>{header}</b>
          </span>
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
              <section className="sw-guide">
                <h1 ref={focusTarget} tabIndex={-1}>
                  {focused?.name ??
                    (loading ? "Loading applicant…" : "Applicant unavailable")}
                </h1>
                <p>
                  {focused
                    ? "Applicant review is planned for the next build."
                    : loading
                      ? "Checking the applicant pool."
                      : "This row is outside the current pool."}
                </p>
              </section>
            </>
          ) : (
            <>
              <div className="ap-title">
                <div className="sw-title">
                  <h1>{tab}</h1>
                  <p>
                    {!directory && tab === "Program rules"
                      ? me?.role === "program_director"
                        ? "Review and publish admission requirements and scoring rules."
                        : "View the current admission requirements and scoring rules."
                      : !directory && tab === "Cohorts"
                        ? "View application dates, seats and post-acceptance requirements."
                        : subtitles[tab]}
                    {preview &&
                      tab === "Program rules" &&
                      (data.programId === "adn"
                        ? " Based on Continua’s saved LBCC Generic ADN guide."
                        : " Illustrative rules only.")}
                  </p>
                </div>
              </div>
              {!pool && tab !== "Staff" && current && (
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
                        label: p.department ?? p.label,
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
                  <div>
                    <span>Pathway</span>
                    <Select
                      ariaLabel="Pathway"
                      value={data.programId}
                      options={paths}
                      onValueChange={changePath}
                    />
                  </div>
                </div>
              )}
              {message && (
                <div className="sw-notice" role="status">
                  <Icon name="CircleCheck" size={18} />
                  {message}
                  <Button variant="ghost" size="sm" onClick={() => notify("")}>
                    Dismiss
                  </Button>
                </div>
              )}
            </>
          )}
          {tab === "Staff" && directory && <StaffDirectory {...directory} />}
          {!directory && (
            <div className="ap-keep" hidden={!pool || !!selected}>
              <ApplicantPool
                onProgram={choose}
                previewStatus={previewStatus}
                rows={rows}
                programs={programs}
                loading={loading}
              />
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
          {tab === "Assessments" && <Checks data={data} edit={setEdit} />}
          {tab === "Activity" && <Events data={data} />}
        </main>
      </div>
      {edit && (
        <Review
          {...edit}
          commands={commands}
          close={(m) => {
            setEdit(undefined);
            if (m) notify(m);
          }}
        />
      )}
    </div>
  );
}
