import { createContext, useContext, type ReactNode } from "react";
import { Icon, type IconName } from "./ingot/icons";
import { Badge } from "./ingot/badge";
import { Button } from "./ingot/button";
import { EmptyState } from "./ingot/empty-state";
import { PillMeter } from "./ingot/pill-meter";
import type { Action, Event, Applicant, Program } from "./data/model";
export { Icon, Badge, Button, EmptyState, PillMeter };
export type { IconName };
export { IconButton } from "./ingot/icon-button";
export { Input } from "./ingot/input";
export { Checkbox } from "./ingot/checkbox";
export { SearchField } from "./ingot/search-field";
export { Dialog } from "./ingot/dialog";
export { Select } from "./ingot/select";
export { AvatarGroup } from "./ingot/avatar-group";
export { Switch } from "./ingot/switch";
export { DropdownMenu } from "./ingot/dropdown-menu";
export { SegmentedControl } from "./ingot/segmented-control";
export { Tabs } from "./ingot/tabs";
export { Tooltip } from "./ingot/tooltip";
export { Toast } from "./ingot/toast";
export { SidebarNav } from "./ingot/sidebar-nav";
export { Donut } from "./ingot/donut";
export const ui = createContext<{
  save: (action: Action, message?: string, next?: string) => Promise<boolean>;
  notify: (message: string) => void;
}>({ save: async () => false, notify: () => {} });
export const useUI = () => useContext(ui);
export const go = (path: string) => {
  location.hash = "/" + path;
};
export const options = (opts: string[]) =>
  opts.map((value) => ({ label: value, value }));
export const formatDay = (value: string | number, year = true) =>
  new Date(
    typeof value === "string" ? value + "T12:00:00" : value,
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
export const timestamp = (value: number) =>
  formatDay(value, false) +
  " · " +
  new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
export const color = "#574ce6";
export function Panel({
  title,
  action,
  children,
  cls = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  cls?: string;
}) {
  return (
    <section data-ingot-surface="" className={"panel " + cls}>
      {title && (
        <div className="between panel-head">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Tile({ icon, tone = "" }: { icon: IconName; tone?: string }) {
  return (
    <span className={"tile " + tone}>
      <Icon name={icon} size={21} strokeWidth={1.65} />
    </span>
  );
}
export function State({ label }: { label: string }) {
  const tone = [
    "Complete",
    "Approved",
    "Admitted",
    "Attached",
    "Open",
    "Done",
  ].includes(label)
    ? "positive"
    : [
          "Missing",
          "Changes requested",
          "Replace",
          "Not admitted",
          "Paused",
        ].includes(label)
      ? "negative"
      : ["In progress", "Pending review", "Waitlisted", "Incomplete"].includes(
            label,
          )
        ? "warning"
        : ["Under review", "Submitted", "Ready", "Current"].includes(label)
          ? "accent"
          : "neutral";
  return (
    <Badge className="state" tone={tone}>
      {label}
    </Badge>
  );
}
export function Continue({
  onClick,
  children,
  disabled = false,
}: {
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="actions">
      <Button disabled={disabled} onClick={onClick}>
        {children}
      </Button>
    </div>
  );
}
export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-label="Loading" role="status" className="skeleton">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="item">
          <span />
          <div>
            <i />
            <i />
          </div>
        </div>
      ))}
    </div>
  );
}
export function Retry({
  retry,
  detail = "There was a problem loading this section.",
}: {
  retry: () => void;
  detail?: string;
}) {
  return (
    <div role="alert" className="retry">
      <EmptyState
        icon="AlertCircleBulk"
        title="Something went wrong"
        description={detail}
        action={
          <Button onClick={retry} leading={<Icon name="Refresh" size={17} />}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
export function Checklist({
  rows,
  label = "Application checklist",
}: {
  rows: {
    label: string;
    icon: IconName;
    status: string;
    detail?: string;
    action: () => void;
  }[];
  label?: string;
}) {
  const n = rows.filter((r) => r.status === "Complete").length;
  return (
    <Panel
      title={label}
      cls="checklist"
      action={
        <span className="small">
          {n} of {rows.length} complete
        </span>
      }
    >
      <PillMeter
        value={n}
        max={rows.length}
        label={label}
        pills={rows.length}
        color={color}
      />
      <div className="rows">
        {rows.map((row, i) => (
          <button key={row.label} className="item hit" onClick={row.action}>
            <Tile
              icon={row.icon}
              tone={["violet", "blue", "orange", "cyan", "slate"][i % 5]}
            />
            <span className="grow">
              <strong>{row.label}</strong>
              {row.detail && <small>{row.detail}</small>}
            </span>
            <State label={row.status} />
            <Icon name="chevron-right" className="chev" />
          </button>
        ))}
      </div>
    </Panel>
  );
}
export function Activity({ events }: { events: Event[] }) {
  return (
    <div className="rows">
      {events.map((e) => (
        <div key={e.at} className="item">
          <Tile
            tone="violet"
            icon={e.title.includes("approved") ? "CircleCheck" : "Activity"}
          />
          <div className="grow">
            <strong>{e.title}</strong>
            <small>{e.detail}</small>
          </div>
          <small>{timestamp(e.at)}</small>
        </div>
      ))}
    </div>
  );
}
export function Timeline({ record: r }: { record: Applicant }) {
  const step = ["Submitted", "Changes requested", "Under review"].includes(
    r.status,
  )
    ? r.status === "Submitted"
      ? 1
      : 2
    : r.status === "In progress"
      ? 0
      : 3;
  return (
    <div className="timeline">
      {[
        "In progress",
        "Submitted",
        r.status === "Changes requested" ? r.status : "Under review",
        "Decision",
      ].map((l, i) => (
        <div
          key={l}
          className={
            i < step || step === 3 ? "done" : i === step ? "active" : ""
          }
        >
          <span>
            {i < step || step === 3 ? (
              <Icon name="check" size={16} strokeWidth={2.5} />
            ) : null}
          </span>
          <strong>{step === 3 && i === 3 ? r.status : l}</strong>
        </div>
      ))}
    </div>
  );
}
export function Dates({ p, full = false }: { p: Program; full?: boolean }) {
  const days = [
    [p.deadline, "Application deadline", "Submit by 11:59 PM PT"],
    [p.review, "Application review begins", "Document and course checks"],
    [p.decision, "Decisions released", "Check your application status"],
  ];
  return (
    <Panel
      title={full ? "Fall 2027 admissions" : "Upcoming dates"}
      cls="dates"
      action={
        full ? (
          <Badge>Simulated dates</Badge>
        ) : (
          <Button
            variant="ghost"
            className="link"
            onClick={() => go("student/dates")}
          >
            View all
          </Button>
        )
      }
    >
      {days.map(([v, l, d], i) => (
        <div key={v} className="item">
          <span className="date-tile">
            <b>{formatDay(v, false).split(" ")[0]}</b>
            {Number(v.slice(-2))}
          </span>
          <div>
            <strong>{l}</strong>
            <small>
              {full ? formatDay(v) + " · " + d : i === 0 ? "11:59 PM PT" : d}
            </small>
          </div>
        </div>
      ))}
    </Panel>
  );
}
