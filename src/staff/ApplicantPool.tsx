import { GridPending } from "../auth/SessionPending";
import { sessionDay } from "../record/RecordIdentity";
import { StatusDialog, statusLabel, type PreviewStatus } from "./Status";
import { useState } from "react";
import {
  RequestIdentity,
  RequestStatus,
  RequestProgress,
  RequestTable,
  DotsIcon,
} from "../ingot/spendix/RequestTable";
import { Button, Icon, DropdownMenu, SearchField, Select } from "../ui";
import { stages, type Applicant } from "../../convex/poolModel";
import {
  initial,
  filterPool,
  recordAccess,
  day,
  type Program,
  type Sort,
} from "./model";

const colors = {
  Prospect: "gray",
  "Ready to apply": "blue",
  Draft: "yellow",
  Submitted: "green",
  "In review": "blue",
  Waitlisted: "yellow",
  Rejected: "red",
  Accepted: "green",
  "Offer declined": "gray",
} as const;
const columns = [
  ["Applicant", "name"],
  ["Program / cohort", null],
  ["Info session", "attendedOn"],
  ["Progress", "stage"],
  ["Status", "status"],
  ["From files", "documented"],
  ["Projected", "projected"],
  ["Submitted", "submittedAt"],
] as const;
const link = (r: Applicant) => "#/applicants/" + encodeURIComponent(r.id);
const label = (r: Applicant, programs: Program[]) =>
  programs.find((p) => p.value === r.programId)?.label ?? "Undecided";
function Points({
  r,
  source,
}: {
  r: Applicant;
  source: "documented" | "projected";
}) {
  return r.score ? (
    <span className="rq-number">
      {r.score[source]}{" "}
      <span className="text-xs text-fu-muted">/ {r.score.maximum}</span>
    </span>
  ) : (
    <span className="text-xs text-fu-muted">
      {source === "documented" ? r.reason : "—"}
    </span>
  );
}
export function ApplicantPool({
  rows,
  programs,
  loading,
  onProgram,
  previewStatus,
  confirmEnrollment,
}: {
  rows: Applicant[];
  programs: Program[];
  loading: boolean;
  previewStatus?: PreviewStatus;
  confirmEnrollment?: import("./model").Commands["confirmEnrollment"];
  onProgram: (value: string) => void;
}) {
  const [expanded, expand] = useState(false);
  const [reviewId, display] = useState<string>();
  const review = rows.find((row) => row.id === reviewId);
  const [f, set] = useState(initial),
    [sort, order] = useState<Sort | null>(null),
    [desc, reverse] = useState(false),
    [page, go] = useState(0);
  function update(patch: Partial<typeof initial>) {
    if (patch.program && programs.some((p) => p.value === patch.program))
      onProgram(patch.program);
    set({ ...f, ...(patch.program ? { cohort: "all" } : {}), ...patch });
    go(0);
  }
  const cohorts = [
    ...new Set([
      ...rows.flatMap((r) =>
        r.cohort && (f.program === "all" || r.programId === f.program)
          ? [r.cohort]
          : [],
      ),
      ...programs.flatMap((p) =>
        f.program === "all" || p.value === f.program ? (p.cohorts ?? []) : [],
      ),
    ]),
  ].sort();
  const extra = [f.stage, f.attendance, f.status, f.corrections].filter(
    (value) => value !== "all",
  ).length;
  const filtered =
    extra ||
    f.query ||
    f.program !== "all" ||
    f.cohort !== "all" ||
    f.access !== "all";
  function clear() {
    set(initial);
    go(0);
    order(null);
  }
  const list = filterPool(rows, f, sort, desc);
  const pages = Math.max(1, Math.ceil(list.length / 10)),
    current = Math.min(page, pages - 1);
  const subset = list.slice(current * 10, current * 10 + 10);
  const select = (
    key: Exclude<keyof typeof f, "query">,
    name: string,
    options: Program[],
  ) => (
    <Select
      ariaLabel={name}
      options={[{ label: name, value: "all" }, ...options]}
      value={f[key]}
      onValueChange={(v) => update({ [key]: v })}
    />
  );
  const chooseSort = (key: Sort) => {
    if (key === sort && desc === (key === "name")) {
      order(null);
      go(0);
      return;
    }
    reverse(key === sort ? !desc : key !== "name");
    order(key);
    go(0);
  };
  const counted = filterPool(
    rows,
    { ...f, stage: "all", status: "all" },
    null,
    false,
  );
  return (
    <>
      <div className="ap-stats" aria-label="Applicant counts">
        {(
          [
            ["All applicants", "all", "Users"],
            ["Onboarding", "1", "ClipboardBulk"],
            ["Ready to apply", "2", "FileBulk"],
            ["Drafts", "draft", "Edit"],
            ["Submitted", "5", "CircleCheckBulk"],
          ] as const
        ).map(([title, value, icon]) => {
          const match = (r: Applicant) =>
            value === "all" ||
            (value === "draft"
              ? r.stage === 3 || r.stage === 4
              : String(r.stage) === value);
          const active =
            value === "draft"
              ? f.status === "Draft"
              : f.stage === value && f.status === "all";
          return (
            <button
              key={value}
              aria-pressed={active}
              onClick={() =>
                update({
                  stage: value === "draft" ? "all" : value,
                  status: value === "draft" ? "Draft" : "all",
                })
              }
            >
              <span>
                <Icon name={icon} size={18} />
                {title}
              </span>
              <b>{loading ? "…" : counted.filter(match).length}</b>
            </button>
          );
        })}
      </div>
      <section
        className="sw-panel ap-list"
        aria-label="Applicant pool"
        aria-busy={loading}
      >
        <div className="ap-controls">
          <SearchField
            shortcut=""
            aria-label="Search applicants"
            placeholder="Name or Continua ID"
            value={f.query}
            onChange={(e) => update({ query: e.target.value })}
          />
          {select("program", "All programs", [
            ...programs,
            { label: "Undecided", value: "none" },
          ])}
          {select("cohort", "All cohorts", [
            ...cohorts.map((label) => ({ value: "term:" + label, label })),
            { label: "No cohort yet", value: "none" },
          ])}
          {select("access", "Record access", [
            { value: "shared", label: "Shared records" },
            { value: "signed", label: "Signed submissions" },
            { value: "limited", label: "Limited access" },
          ])}
          <Button
            size="sm"
            variant="secondary"
            aria-expanded={expanded}
            aria-controls="pool-refine"
            onClick={() => expand(!expanded)}
            trailing={<Icon name="chevron-down" size={15} />}
          >
            Filters{extra ? " · " + extra : ""}
          </Button>
          {filtered || sort ? (
            <Button
              className="ap-reset"
              size="sm"
              variant="ghost"
              onClick={clear}
            >
              Reset
            </Button>
          ) : null}
        </div>
        <div
          id="pool-refine"
          hidden={!expanded}
          className="ap-controls ap-refine"
        >
          <Select
            className="ap-sort"
            ariaLabel="Sort applicants"
            options={[
              { value: "default", label: "Sort by" },
              ...columns.flatMap(([title, key]) =>
                key
                  ? [
                      { value: key + "-asc", label: title + " ↑" },
                      { value: key + "-desc", label: title + " ↓" },
                    ]
                  : [],
              ),
            ]}
            value={sort ? sort + (desc ? "-desc" : "-asc") : "default"}
            onValueChange={(value) => {
              const [key, direction] = value.split("-");
              order(columns.find(([, field]) => field === key)?.[1] ?? null);
              reverse(direction === "desc");
              go(0);
            }}
          />
          {select("corrections", "All reviews", [
            {
              value: "open",
              label:
                "Outstanding corrections (" +
                filterPool(rows, { ...f, corrections: "open" }, null, false)
                  .length +
                ")",
            },
          ])}
          {select("attendance", "Info session", [
            { value: "attended", label: "Attended" },
            { value: "absent", label: "Not attended" },
          ])}
          {select(
            "stage",
            "All stages",
            stages.map((label, i) => ({ label, value: String(i + 1) })),
          )}
          {select(
            "status",
            "All statuses",
            (Object.keys(colors) as Applicant["status"][]).map((label) => ({
              label: statusLabel(label),
              value: label,
            })),
          )}
        </div>
        {loading && !list.length && <GridPending label="Loading applicants" />}
        <div className="ap-scroll" hidden={!list.length}>
          <RequestTable
            aria-label="Applicants and prospective students"
            data-private=""
          >
            <thead>
              <tr>
                {columns.map(([title, key]) => (
                  <th
                    key={title}
                    scope="col"
                    aria-sort={
                      key && sort === key
                        ? desc
                          ? "descending"
                          : "ascending"
                        : undefined
                    }
                  >
                    {key ? (
                      <button onClick={() => chooseSort(key)}>
                        {title}
                        {sort === key ? (
                          <span>{desc ? "↓" : "↑"}</span>
                        ) : (
                          <Icon name="ArrowUpDownBulk" size={13} />
                        )}
                      </button>
                    ) : (
                      title
                    )}
                  </th>
                ))}
                <th scope="col" aria-label="Row actions" />
              </tr>
            </thead>
            <tbody>
              {subset.map((r) => (
                <tr
                  key={r.id}
                  onClick={(e) => {
                    if (
                      !(e.target as Element).closest("a,button,[role=menuitem]")
                    )
                      location.hash = link(r);
                  }}
                >
                  <td>
                    <RequestIdentity
                      label={r.name}
                      sub={
                        {
                          signed: "Signed submission",
                          shared: "Shared record",
                          limited: "Limited access",
                        }[recordAccess(r)]
                      }
                      href={link(r)}
                    />
                    {!!r.outstandingNotes && (
                      <span className="text-xs text-fu-muted">
                        {r.outstandingNotes} open{" "}
                        {r.outstandingNotes === 1 ? "note" : "notes"}
                      </span>
                    )}
                  </td>
                  <td data-label="Program / cohort">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{label(r, programs)}</span>
                      <span className="text-xs text-fu-muted">
                        {r.cohort
                          ? (r.stage < 3 ? "Target · " : "") + r.cohort
                          : "No cohort yet"}
                      </span>
                    </div>
                  </td>
                  <td data-label="Info session">
                    {r.attendedOn && (
                      <div className="ap-attended">
                        <span>Attended</span>
                        <time dateTime={r.attendedOn}>
                          {sessionDay(r.attendedOn)}
                        </time>
                      </div>
                    )}
                  </td>
                  <td className="ap-progress" data-label="Progress">
                    <RequestProgress
                      value={r.stage}
                      label={
                        r.stage === 1
                          ? r.detail
                          : r.stage === 2
                            ? "Onboarded"
                            : r.stage === 3
                              ? "Started"
                              : r.detail
                      }
                    />
                  </td>
                  <td data-label="Status">
                    {r.stage === 5 ? (
                      <button
                        className="pc-status"
                        aria-label={
                          (r.enrollment?.confirmed
                            ? "Enrolled"
                            : statusLabel(r.status)) +
                          " for " +
                          r.name
                        }
                        title="View status details"
                        onClick={() => display(r.id)}
                      >
                        <RequestStatus tone={colors[r.status]}>
                          {r.enrollment?.confirmed
                            ? "Enrolled"
                            : statusLabel(r.status)}
                        </RequestStatus>
                      </button>
                    ) : (
                      <RequestStatus tone={colors[r.status]}>
                        {statusLabel(r.status)}
                      </RequestStatus>
                    )}
                  </td>
                  <td data-label="From files">
                    <Points r={r} source="documented" />
                  </td>
                  <td data-label="Projected">
                    <Points r={r} source="projected" />
                  </td>
                  <td className="rq-date" data-label="Submitted">
                    {r.submittedAt ? day(r.submittedAt) : "—"}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu
                      trigger={
                        <button
                          className="flex justify-center items-center shrink-0 w-7 h-7 rounded-[8px] hover:bg-fu-hover"
                          aria-label={"Actions for " + r.name}
                        >
                          <DotsIcon className="size-[18px]" />
                        </button>
                      }
                      items={[
                        {
                          label: r.packetId
                            ? "View submission"
                            : "Open applicant",
                          icon: "user",
                          onSelect: () => {
                            location.hash = link(r);
                          },
                        },
                        {
                          label: "Show this program",
                          icon: "BuildingBankBulk",
                          onSelect: () =>
                            update({ program: r.programId ?? "none" }),
                        },
                        {
                          label: "Show this cohort",
                          icon: "ListBulk",
                          onSelect: () =>
                            update({
                              cohort: r.cohort ? "term:" + r.cohort : "none",
                            }),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </RequestTable>
        </div>
        {!list.length && !loading && (
          <div className="sw-empty">
            <Icon name="FileSearch" size={29} />
            <h2>
              {rows.length ? "No matching applicants" : "No applicants yet"}
            </h2>
            {rows.length ? (
              <Button size="sm" variant="secondary" onClick={clear}>
                Clear filters
              </Button>
            ) : (
              <p>
                Students appear here after selecting this college or checking in
                at an info session.
              </p>
            )}
          </div>
        )}
        <div className="ap-pages">
          <span role="status">
            {loading
              ? "Loading applicants…"
              : list.length
                ? current * 10 +
                  1 +
                  "–" +
                  (current * 10 + subset.length) +
                  " of " +
                  list.length +
                  (list.length === 1 ? " applicant" : " applicants")
                : "0 applicants"}
          </span>
          <div hidden={pages === 1}>
            <Button
              size="sm"
              variant="secondary"
              disabled={!current}
              onClick={() => go(current - 1)}
            >
              Previous
            </Button>
            <span>
              {current + 1} / {pages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={current + 1 >= pages}
              onClick={() => go(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
      {review && (
        <StatusDialog
          row={review}
          preview={previewStatus}
          confirmEnrollment={confirmEnrollment}
          close={() => display(undefined)}
        />
      )}
      <p className="ap-help">
        Limited access keeps coursework private. Projected points include
        eligible student selections in addition to verified evidence.
      </p>
    </>
  );
}
