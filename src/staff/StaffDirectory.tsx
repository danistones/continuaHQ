import { useEffect, useRef, useState } from "react";
import { ConvexError } from "convex/values";
import { Button, Dialog, Select, SearchField, Input, Icon, Badge } from "../ui";
import { RequestTable, RequestStatus } from "../ingot/spendix/RequestTable";
import { roles } from "../../convex/staffChecks";
import {
  stateLabels,
  visibleState,
  normalizeInvite,
  inviteError,
  type StaffRole,
  type AccessRow,
  type InviteFields,
} from "../../convex/staffIdentity";
import { staffEmail } from "../../convex/staffEmail";
import { day } from "./model";
import "./directory.css";

import { ProgramAccess } from "./ProgramAccess";
import {
  type DirectoryProgram,
  type Change,
  groups,
  label,
  sameGroup,
  roleOptions,
  pathwayNames,
} from "./accessDirectory";
export type { DirectoryProgram, Change } from "./accessDirectory";
export type DirectoryProps = {
  programs: DirectoryProgram[];
  rows: AccessRow[];
  canSend: boolean;
  development?: boolean;
  invite: (a: InviteFields & { pathwayIds: string[] }) => Promise<unknown>;
  cancel: (id: string) => Promise<boolean>;
  refresh?: () => Promise<unknown>;
  manage: (a: Change) => Promise<unknown>;
  preview?: {
    accept: (row: AccessRow) => void;
    open: (row: AccessRow) => void;
  };
};
const tones = {
  active: "green",
  pending: "blue",
  creating: "gray",
  paused: "yellow",
  expired: "yellow",
  revoked: "gray",
  failed: "red",
  blocked: "red",
} as const;
const errorText = (e: unknown) =>
  e instanceof ConvexError
    ? String(e.data)
    : "Couldn’t confirm the change. Check the directory and try again.";
type Invitation =
  { kind: "invite" } | { kind: "cancel" | "accept"; row: AccessRow };
type Modal = Invitation | { kind: "manage"; id: string };

// Only the escaped, link-free staffEmail template is rendered here. Its own
// email styles stay isolated and the dialog has a single scrolling surface.
function EmailPreview({ markup }: { markup: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const root = element.shadowRoot ?? element.attachShadow({ mode: "open" });
    const { body } = new DOMParser().parseFromString(markup, "text/html");
    const container = document.createElement("div");
    container.style.cssText = body.style.cssText;
    container.append(...Array.from(body.childNodes));
    root.replaceChildren(container);
  }, [markup]);
  return (
    <div
      className="oa-email"
      ref={host}
      role="region"
      aria-label="Staff invitation email preview"
    />
  );
}
function Editor({
  d,
  modal,
  close,
}: {
  d: DirectoryProps;
  modal: Invitation;
  close: (m?: string) => void;
}) {
  const row = "row" in modal ? modal.row : undefined;
  const [fields, set] = useState<InviteFields>({
    firstName: "",
    lastName: "",
    email: "",
    programId: row?.programId ?? "",
    role: row?.role ?? "program_coordinator",
  });
  const [college, setCollege] = useState("");
  const [chosenRole, selectRole] = useState(!!row);
  const [reviewedPaths, rememberPaths] = useState<string[]>([]);
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [review, confirm] = useState(false);
  const portal = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (review) summaryRef.current?.focus();
  }, [review]);
  const patch = (a: Partial<InviteFields>) => {
    set({ ...fields, ...a });
    fail("");
  };
  const creating = modal.kind === "invite",
    accepting = modal.kind === "accept",
    cancelling = modal.kind === "cancel";
  const available = groups(d.programs);
  const colleges = Array.from(
    new Map(available.map((p) => [p.institutionId, p.school])),
    ([value, label]) => ({ value, label }),
  );
  const options = available
    .filter((p) => p.institutionId === college)
    .map((p) => ({ label: p.department, value: p.id }));
  const target = d.programs.find((p) => p.id === fields.programId);
  const paths = d.programs.filter((p) =>
    row
      ? (row.pathwayIds ?? [row.programId]).includes(p.id)
      : target && sameGroup(p, target),
  );
  const ids = paths.map((p) => p.id);
  const changed =
    review &&
    (ids.length !== reviewedPaths.length ||
      ids.some((id) => !reviewedPaths.includes(id)));
  const summary = target ? label(target) : "Inactive program";
  const values = normalizeInvite(fields);
  const email =
    (review || accepting) && target
      ? staffEmail({
          development: d.development,
          role: fields.role,
          firstName: row?.name.split(" ")[0] ?? values.firstName,
          school: target.school,
          department: target.department,
          pathways: paths.map((p) => p.name),
        })
      : null;

  const title = creating
    ? review
      ? "Review invitation"
      : "Invite staff"
    : accepting
      ? "Invitation to Continua"
      : "Revoke invitation?";
  const button = creating
    ? review
      ? d.preview
        ? "Create preview invite"
        : "Send invitation"
      : "Review invitation"
    : accepting
      ? "Accept invitation"
      : "Revoke invitation";
  async function submit() {
    if (busy) return;
    fail("");
    if (creating && !review) {
      const problem = inviteError(fields);
      if (problem) return fail(problem);
      if (!target || !chosenRole)
        return fail("Select a college, program and role.");
      rememberPaths(ids);
      confirm(true);
      return;
    }
    wait(true);
    try {
      if (creating) {
        await d.invite({ ...values, pathwayIds: reviewedPaths });
        close(
          d.preview
            ? "Preview ready. Select Preview email in the invited row. No email was sent."
            : "Resend accepted the invitation for delivery.",
        );
      } else if (modal.kind === "cancel") {
        const ok = await d.cancel(modal.row.id);
        close(
          ok
            ? "Invitation revoked."
            : "Access blocked in Continua. Clerk cancellation is unconfirmed. Retry from this row.",
        );
      } else if (modal.kind === "accept") {
        d.preview?.accept(modal.row);
        close();
      }
    } catch (e) {
      fail(errorText(e));
      wait(false);
    }
  }
  return (
    <Dialog
      open
      className={"sw-modal pc-dialog oa-invite" + (email ? " oa-review" : "")}
      title={title}
      onOpenChange={(o) => {
        if (!o && !busy) close();
      }}
      description={
        creating
          ? d.preview
            ? "Synthetic preview · Use fictional information. Email delivery is disabled."
            : "Review the program access and email before sending. The link is valid for seven days."
          : accepting
            ? "Simulated email · No live account is created."
            : row?.name + " · " + row?.email
      }
      footer={
        <>
          <Button disabled={busy} variant="secondary" onClick={() => close()}>
            Cancel
          </Button>
          {review && (
            <Button
              disabled={busy}
              variant="ghost"
              onClick={() => {
                confirm(false);
                fail("");
              }}
            >
              Back
            </Button>
          )}
          <Button
            disabled={busy || changed || (creating && review && !d.canSend)}
            variant={cancelling ? "danger" : "primary"}
            onClick={submit}
          >
            {busy ? "Working…" : button}
          </Button>
        </>
      }
    >
      <div ref={portal} className="pc-stack">
        {creating && !review && (
          <div className="pc-stack pc-choice">
            <span>College</span>
            <Select
              ariaLabel="College"
              portalContainer={portal}
              options={[{ label: "Select a college", value: "" }, ...colleges]}
              value={college}
              onValueChange={(v) => {
                setCollege(v);
                patch({ programId: "" });
                if (creating) selectRole(false);
              }}
            />
            <span>Program</span>
            <Select
              ariaLabel="Program"
              portalContainer={portal}
              disabled={!college}
              options={[{ label: "Select a program", value: "" }, ...options]}
              value={fields.programId}
              onValueChange={(programId) => {
                patch({ programId });
                if (creating) selectRole(false);
              }}
            />
            {target && (
              <p className="pc-hint" role="status">
                Includes {paths.map((p) => p.name).join(" · ")}
              </p>
            )}
          </div>
        )}
        {creating && !review && (
          <div className="pc-stack pc-choice">
            <span>Program role</span>
            <Select
              ariaLabel="Program role"
              portalContainer={portal}
              options={
                chosenRole
                  ? roleOptions
                  : [{ label: "Select a role", value: "" }, ...roleOptions]
              }
              disabled={!target}
              value={chosenRole ? fields.role : ""}
              onValueChange={(v) => {
                if (v) {
                  selectRole(true);
                  patch({ role: v as StaffRole });
                }
              }}
            />
          </div>
        )}
        {creating && !review && (
          <>
            <div className="pc-grid">
              <Input
                label="First name"
                autoComplete="off"
                maxLength={60}
                value={fields.firstName}
                onChange={(e) => patch({ firstName: e.target.value })}
              />
              <Input
                label="Last name"
                autoComplete="off"
                maxLength={60}
                value={fields.lastName}
                onChange={(e) => patch({ lastName: e.target.value })}
              />
            </div>
            <Input
              label="Work email"
              type="email"
              autoComplete="off"
              placeholder="name@college.example"
              value={fields.email}
              onChange={(e) => patch({ email: e.target.value })}
            />
          </>
        )}
        {(review || row) && (
          <div className="pc-box" ref={summaryRef} tabIndex={-1}>
            {review && (
              <>
                <strong>
                  {values.firstName} {values.lastName}
                </strong>
                <span>{values.email}</span>
              </>
            )}
            {accepting && (
              <p>
                Hello {row?.name}, you’ve been invited to join the admissions
                team.
              </p>
            )}
            <strong>{summary}</strong>
            <span>{paths.map((p) => p.name).join(" · ")}</span>
            <span>{roles[fields.role]}</span>
            {accepting && (
              <p>
                Sign in with {row?.email}. This invitation expires{" "}
                {day(row!.expiresAt!)}.
              </p>
            )}
          </div>
        )}
        {changed && (
          <p role="alert">
            Program access changed. Go back and review the invitation again.
          </p>
        )}
        {review && !d.canSend && (
          <p role="status">
            Email delivery is disabled. Check Clerk, Resend and the test
            recipient.
          </p>
        )}
        {email && (
          <div className="pc-stack">
            <strong>Preview email</strong>
            <span className="pc-hint">{email.subject}</span>
            <EmailPreview markup={email.html} />
          </div>
        )}
        {cancelling && (
          <p className="pc-hint">
            This link will no longer grant program access.
          </p>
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

export function StaffDirectory(d: DirectoryProps) {
  const [program, filter] = useState("all"),
    [search, find] = useState(""),
    [state, status] = useState("all"),
    [role, select] = useState("all"),
    [modal, edit] = useState<Modal>(),
    [message, show] = useState(""),
    [now, tick] = useState(Date.now),
    [page, go] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  const rows = d.rows.map((r) => ({ ...r, state: visibleState(r, now) }));
  const selectedProgram = d.programs.find((p) => p.id === program);
  const available = rows.filter(
    (r) =>
      (program === "all" ||
        (selectedProgram &&
          d.programs.some(
            (p) => p.id === r.programId && sameGroup(p, selectedProgram),
          ))) &&
      (role === "all" || role === r.role) &&
      [r.name, r.email]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const filtered = available.filter(
    (r) => state === "all" || state === r.state,
  );
  const last = Math.max(0, Math.ceil(filtered.length / 12) - 1),
    current = Math.min(page, last);
  const clear = () => {
    filter("all");
    find("");
    status("all");
    select("all");
    go(0);
  };
  const close = (message?: string) => {
    edit(undefined);
    if (message) {
      clear();
      show(message);
    }
  };
  return (
    <>
      {modal?.kind === "manage" ? (
        <ProgramAccess d={d} id={modal.id} close={close} />
      ) : (
        modal && <Editor d={d} modal={modal} close={close} />
      )}
      <section className="sw-panel oa-directory">
        <div className="sw-head">
          <h2>Program access</h2>
          <Badge>
            {available.filter((r) => r.state === "active").length} active
          </Badge>
          <Badge tone="accent">
            {available.filter((r) => r.state === "pending").length} invited
          </Badge>
          <Button
            className="ml-auto"
            size="sm"
            disabled={!d.programs.length}
            onClick={() => {
              show("");
              edit({ kind: "invite" });
            }}
          >
            Invite staff
          </Button>
        </div>
        {d.development && d.canSend && (
          <p className="pc-banner">
            Development · Sends real email only to the configured test address.
            Acceptance opens localhost.
          </p>
        )}
        {!d.canSend && (
          <p role="status" className="pc-warning">
            Email preview is available. To send, configure Clerk, Resend and the
            test recipient.
          </p>
        )}
        {message && (
          <div role="status" className="sw-notice">
            {message}
            <Button size="sm" variant="ghost" onClick={() => show("")}>
              Dismiss
            </Button>
          </div>
        )}
        <div className="ap-controls">
          <SearchField
            shortcut=""
            aria-label="Search staff"
            placeholder="Search name or email"
            value={search}
            onChange={(e) => {
              find(e.target.value);
              go(0);
            }}
          />
          <Select
            ariaLabel="Filter programs"
            value={program}
            options={[
              { label: "All programs", value: "all" },
              ...groups(d.programs).map((p) => ({
                label: label(p),
                value: p.id,
              })),
            ]}
            onValueChange={(v) => {
              filter(v);
              go(0);
            }}
          />
          <Select
            ariaLabel="Filter roles"
            value={role}
            options={[{ label: "All roles", value: "all" }, ...roleOptions]}
            onValueChange={(v) => {
              select(v);
              go(0);
            }}
          />
          <Select
            ariaLabel="Filter access"
            value={state}
            options={[
              { label: "All statuses", value: "all" },
              ...Object.entries(stateLabels).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
            onValueChange={(v) => {
              status(v);
              go(0);
            }}
          />
          <Button size="sm" variant="ghost" onClick={clear}>
            Reset
          </Button>
        </div>
        <div
          className="ap-scroll"
          tabIndex={0}
          role="region"
          aria-label="Staff assignments"
        >
          <RequestTable aria-label="Staff directory">
            <thead>
              <tr>
                {[
                  "Staff member",
                  "Program",
                  "Role",
                  "Access",
                  "Last update",
                  "Actions",
                ].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(12 * current, 12 * (current + 1)).map((row) => {
                const p = d.programs.find((p) => p.id === row.programId);
                const paths = pathwayNames(d.programs, row);
                return (
                  <tr key={row.id}>
                    <td>
                      <div className="oa-name">
                        <span aria-hidden="true" className="sw-initials">
                          {row.name
                            .split(" ")
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join("")}
                        </span>
                        <div>
                          <strong>{row.name}</strong>
                          <small>{row.email || "Email sync pending"}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{p?.department ?? "Inactive program"}</strong>
                      <small>{p?.school}</small>
                      {p && (paths.length > 1 || paths[0] !== p.department) && (
                        <small>{paths.join(" · ")}</small>
                      )}
                    </td>
                    <td>{roles[row.role]}</td>
                    <td>
                      <RequestStatus tone={tones[row.state]}>
                        {stateLabels[row.state]}
                      </RequestStatus>
                      {row.revocationPending && (
                        <small>Clerk check needed</small>
                      )}
                      {row.state === "pending" && (
                        <small>Expires {day(row.expiresAt!)}</small>
                      )}
                    </td>
                    <td>{day(row.updatedAt)}</td>
                    <td>
                      <div className="oa-actions">
                        {row.state === "pending" && d.preview && (
                          <Button
                            size="sm"
                            variant="secondary"
                            aria-label={"Preview email for " + row.name}
                            onClick={() => edit({ kind: "accept", row })}
                          >
                            Preview email
                          </Button>
                        )}
                        {row.state === "active" && d.preview && (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={"View as staff · " + row.name}
                            onClick={() => d.preview?.open(row)}
                          >
                            View as staff
                          </Button>
                        )}
                        {(row.state === "pending" ||
                          row.revocationPending ||
                          row.state === "creating") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={"Revoke invitation for " + row.name}
                            onClick={() => edit({ kind: "cancel", row })}
                          >
                            {row.revocationPending ? "Retry" : "Revoke"}
                          </Button>
                        )}
                        {(row.state === "active" || row.state === "paused") && (
                          <Button
                            size="sm"
                            aria-label={
                              "Manage " +
                              row.name +
                              " · " +
                              (p ? label(p) : "Inactive program")
                            }
                            variant="secondary"
                            onClick={() => {
                              show("");
                              edit({ kind: "manage", id: row.id });
                              void d.refresh?.();
                            }}
                          >
                            Manage
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </RequestTable>
        </div>
        {!filtered.length && (
          <div className="sw-empty">
            <Icon name="Users" size={28} />
            <h2>
              {rows.length
                ? "No matching staff"
                : "Invite your first staff member"}
            </h2>
            {!!rows.length && (
              <Button size="sm" variant="secondary" onClick={clear}>
                Clear filters
              </Button>
            )}
          </div>
        )}
        <div className="ap-pages">
          <span role="status">
            {filtered.length}{" "}
            {filtered.length === 1 ? "assignment" : "assignments"}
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
              {current + 1} / {last + 1}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={current === last}
              onClick={() => go(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
