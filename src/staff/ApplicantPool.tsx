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
import { initial, filterPool, day, type Program, type Sort } from "./model";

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
  const [review, display] = useState<Applicant>();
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
    { ...f, stage: "all", status: "all", query: "" },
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
                  query: "",
                })
              }
            >
              <span>
                <Icon name={icon} size={18} />
                {title}
              </span>
              <b>{counted.filter(match).length}</b>
            </button>
          );
        })}
      </div>
      <section className="sw-panel ap-list" aria-label="Applicant pool">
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
        <div className="ap-scroll">
          <RequestTable aria-label="Applicants and prospective students">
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
                        r.stage === 1
                          ? "Onboarding · " + r.detail
                          : r.stage === 4
                            ? "Application · " + r.detail
                            : stages[r.stage - 1]
                      }
                      href={link(r)}
                    />
                  </td>
                  <td>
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
                  <td className="ap-progress">
                    <RequestProgress
                      value={r.stage}
                      label={
                        r.stage === 1
                          ? "Onboarding"
                          : r.stage === 2
                            ? "Onboarded"
                            : r.stage === 3
                              ? "Started"
                              : r.detail
                      }
                    />
                  </td>
                  <td>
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
                        onClick={() => display(r)}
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
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  set(initial);
                  go(0);
                }}
              >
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
          <div>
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
        <b>Provisional points.</b> From files uses document evidence. Projected
        includes eligible student selections. These are alternative totals, so
        don’t add them together. Private means this program has no access to the
        record.
      </p>
    </>
  );
}
