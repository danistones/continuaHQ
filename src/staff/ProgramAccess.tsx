import { useEffect, useRef, useState } from "react";
import { ConvexError } from "convex/values";
import { Button, Dialog, Icon, Select, Badge } from "../ui";
import { roles } from "../../convex/staffChecks";
import {
  stateLabels,
  type AccessRow,
  type StaffRole,
} from "../../convex/staffIdentity";
import {
  assignments,
  assignmentKey,
  choices,
  groupKey,
  label,
  member,
  pathwayNames,
  roleOptions,
  sameGroup,
  type Change,
  type DirectoryProgram,
} from "./accessDirectory";
import type { DirectoryProps } from "./StaffDirectory";

const updated = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Los_Angeles",
  timeZoneName: "short",
});
const titles = {
  role: "Change role",
  pause: "Pause access",
  resume: "Restore access",
  add: "Add program",
};
const confirm = { ...titles, role: "Save role", add: "Grant access" };
type Edit = { operation: Change["operation"]; id: string; key: string };

export function AssignmentDetails({
  programs,
  row,
  edit,
}: {
  programs: DirectoryProgram[];
  row: AccessRow;
  edit?: (op: Change["operation"], r: AccessRow) => void;
}) {
  const program = programs.find((p) => p.id === row.programId);
  const paths = pathwayNames(programs, row);
  const action = row.state === "paused" ? "resume" : "pause";
  const context = program ? label(program) : "Inactive program";
  return (
    <section className="oa-assignment" aria-label={context}>
      <div className="oa-access-line">
        <h3>{program?.department ?? "Inactive program"}</h3>
        <Badge tone={row.state === "active" ? "positive" : "warning"}>
          {stateLabels[row.state]}
        </Badge>
      </div>
      <p>{program?.school}</p>
      <dl>
        {(paths.length !== 1 || paths[0] !== program?.department) && (
          <>
            <dt>{paths.length === 1 ? "Pathway" : "Pathways"}</dt>
            <dd>{paths.join(" · ")}</dd>
          </>
        )}
        <dt>Role</dt>
        <dd>{roles[row.role]}</dd>
        <dt>Last updated</dt>
        <dd>
          <time dateTime={new Date(row.updatedAt).toISOString()}>
            {updated.format(row.updatedAt)}
          </time>
        </dd>
      </dl>
      {edit && program && (
        <div className="oa-access-buttons">
          <Button
            variant="secondary"
            size="sm"
            aria-label={"Change role for " + context}
            onClick={() => edit("role", row)}
          >
            Change role
          </Button>
          <Button
            variant="ghost"
            size="sm"
            aria-label={titles[action] + " for " + context}
            onClick={() => edit(action, row)}
          >
            {titles[action]}
          </Button>
        </div>
      )}
    </section>
  );
}

export function ProgramAccess({
  d,
  id,
  close,
}: {
  d: DirectoryProps;
  id: string;
  close: (message?: string) => void;
}) {
  const [edit, setEdit] = useState<Edit>();
  const [college, selectCollege] = useState("");
  const [programId, selectProgram] = useState("");
  const [scope, review] = useState("");
  const [role, selectRole] = useState<StaffRole | "">("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const portal = useRef<HTMLDivElement>(null);
  const anchor = d.rows.find((r) => r.id === id && member(r));
  const rows = anchor ? assignments(d.rows, anchor) : [];
  const active = rows.find((r) => r.state === "active");
  const available = choices(d.programs, rows);
  const colleges = Array.from(
    new Map(available.map((p) => [p.institutionId, p.school])),
    ([value, label]) => ({ value, label }),
  );
  const options = available.filter((p) => p.institutionId === college);
  const target = options.find((p) => p.id === programId);
  const paths = target ? d.programs.filter((p) => sameGroup(p, target)) : [];
  const op = edit?.operation;
  const adding = op === "add";
  const selected = rows.find((r) => r.id === edit?.id);
  const changed =
    edit &&
    (!selected ||
      assignmentKey(d.programs, selected) !== edit.key ||
      (adding &&
        !!programId &&
        (!target || groupKey(d.programs, target) !== scope)));
  const reason = !active
    ? "Restore access to a program before adding another."
    : !available.length
      ? "All available programs are already assigned."
      : "";
  const needsRole = adding || op === "role";
  function start(operation: Change["operation"], row: AccessRow) {
    setEdit({ operation, id: row.id, key: assignmentKey(d.programs, row) });
    selectCollege(colleges.length === 1 ? colleges[0].value : "");
    selectProgram("");
    selectRole("");
    review("");
    fail("");
  }
  useEffect(() => {
    portal.current?.focus();
  }, [edit]);
  async function submit() {
    if (
      busy ||
      !selected ||
      !op ||
      changed ||
      (adding && !target) ||
      (needsRole && !role)
    )
      return;
    const destination = adding
      ? target
      : d.programs.find((p) => p.id === selected.programId);
    if (!destination) return;
    wait(true);
    fail("");
    try {
      await d.manage({
        operation: op,
        id: selected.id,
        revision: selected.revision,
        programId: destination.id,
        role: role || selected.role,
      });
      const message = {
        add: "Access granted",
        pause: "Access paused",
        resume: "Access restored",
        role: "Role updated",
      }[op];
      close(message + " · " + selected.name + " · " + label(destination));
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Couldn’t confirm the change. Check the directory before trying again.",
      );
      wait(false);
    }
  }
  return (
    <Dialog
      open
      className="sw-modal pc-dialog oa-access"
      title={anchor?.name ?? "Program access"}
      description={anchor ? anchor.email || "Email sync pending" : undefined}
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
      footer={
        op && anchor ? (
          <>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                fail("");
                setEdit(undefined);
              }}
            >
              Back
            </Button>
            <Button
              variant={op === "pause" ? "danger" : "primary"}
              disabled={
                busy || !!changed || (adding && !target) || (needsRole && !role)
              }
              onClick={submit}
            >
              {busy ? "Saving…" : confirm[op]}
            </Button>
          </>
        ) : undefined
      }
    >
      <div className="oa-access-content" ref={portal} tabIndex={-1}>
        {!anchor ? (
          <p role="alert">
            This assignment is no longer available. Reopen the staff directory.
          </p>
        ) : !op ? (
          <>
            <div className="oa-access-line">
              <h2>Program access</h2>
              <Button
                size="sm"
                disabled={!!reason}
                leading={<Icon name="plus" size={15} />}
                onClick={() => active && start("add", active)}
              >
                Add program
              </Button>
            </div>
            {reason && <p className="oa-access-note">{reason}</p>}
            {rows.map((row) => (
              <AssignmentDetails
                key={row.id}
                programs={d.programs}
                row={row}
                edit={start}
              />
            ))}
          </>
        ) : (
          <>
            <h2>{titles[op]}</h2>
            {changed && !busy ? (
              <p role="alert" className="oa-access-note">
                Assignments changed. Go back to review the latest access.
              </p>
            ) : (
              <fieldset className="oa-access-form" disabled={busy}>
                {adding ? (
                  <>
                    <div className="pc-stack pc-choice">
                      <span>College</span>
                      <Select
                        portalContainer={portal}
                        ariaLabel="College"
                        value={college}
                        options={[
                          { value: "", label: "Select a college" },
                          ...colleges,
                        ]}
                        onValueChange={(value) => {
                          selectCollege(value);
                          selectProgram("");
                          selectRole("");
                          review("");
                          fail("");
                        }}
                      />
                    </div>
                    <div className="pc-stack pc-choice">
                      <span>Program</span>
                      <Select
                        portalContainer={portal}
                        ariaLabel="Program"
                        disabled={!college}
                        options={[
                          { value: "", label: "Select a program" },
                          ...options.map((p) => ({
                            value: p.id,
                            label: p.department,
                          })),
                        ]}
                        value={programId}
                        onValueChange={(value) => {
                          const p = options.find((p) => p.id === value);
                          selectProgram(value);
                          selectRole("");
                          review(p ? groupKey(d.programs, p) : "");
                          fail("");
                        }}
                      />
                      {target &&
                        (paths.length > 1 ||
                          paths[0]?.name !== target.department) && (
                          <p className="oa-access-note" role="status">
                            {paths.length === 1 ? "Pathway" : "Pathways"} ·{" "}
                            {paths.map((p) => p.name).join(" · ")}
                          </p>
                        )}
                    </div>
                  </>
                ) : (
                  selected && (
                    <AssignmentDetails programs={d.programs} row={selected} />
                  )
                )}
                {needsRole ? (
                  <div className="pc-stack pc-choice">
                    <span>{adding ? "Role in this program" : "New role"}</span>
                    <Select
                      ariaLabel={adding ? "Role in this program" : "New role"}
                      disabled={adding && !target}
                      portalContainer={portal}
                      options={[
                        { label: "Select a role", value: "" },
                        ...roleOptions.filter(
                          (o) => adding || o.value !== selected?.role,
                        ),
                      ]}
                      value={role}
                      onValueChange={(v) => {
                        selectRole(v as StaffRole | "");
                        fail("");
                      }}
                    />
                    {role && (
                      <p className="oa-access-note" role="status">
                        {role === "program_director"
                          ? "Can edit and publish program rules."
                          : role === "counselor"
                            ? "Read-only rules. No access to submitted application packets."
                            : "Program rules are read-only."}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="oa-access-note">
                    {op === "pause"
                      ? "Access to this program will stop immediately. You can restore it later."
                      : "Access will resume for the listed role and pathways."}
                  </p>
                )}
              </fieldset>
            )}
          </>
        )}
        {error && (
          <p className="sw-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
