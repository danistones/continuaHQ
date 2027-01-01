import { useEffect, useRef, useState } from "react";
import { ConvexError } from "convex/values";
import { Button, Dialog, Select, SearchField, Input, Icon, Badge } from "../ui";
import { RequestTable, RequestStatus } from "../ingot/spendix/RequestTable";
import { roles } from "../../convex/staffChecks";
import {
  stateLabels,
  visibleState,
  lifetime,
  normalizeInvite,
  inviteError,
  validInviteEmail,
  type InviteCheck,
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
  groupKey,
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
  checkInvite: (email: string) => Promise<InviteCheck>;
  invite: (a: InviteFields & { pathwayIds: string[] }) => Promise<unknown>;
  cancel: (id: string) => Promise<boolean>;
  refresh?: () => Promise<{ rows: AccessRow[] } | undefined>;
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
function showPathways(program: DirectoryProgram | undefined, paths: string[]) {
  return (
    paths.length > 1 || (paths.length === 1 && paths[0] !== program?.department)
  );
}

export function InvitationDetails({
  name,
  email,
  program,
  pathways,
  role,
}: {
  name: string;
  email: string;
  program?: DirectoryProgram;
  pathways: string[];
  role: StaffRole;
}) {
  return (
    <>
      <div className="oa-recipient">
        <span className="sw-initials" aria-hidden="true">
          {name
            .split(" ")
            .slice(0, 2)
            .map((n) => n[0])
            .join("")}
        </span>
        <div>
          <strong>{name}</strong>
          <span>{email}</span>
        </div>
      </div>
      <dl className="oa-invite-details">
        {program && (
          <>
            <dt>College</dt>
            <dd>{program.school}</dd>
          </>
        )}
        <dt>Program</dt>
        <dd>{program?.department ?? "Inactive program"}</dd>
        {showPathways(program, pathways) && (
          <>
            <dt>{pathways.length === 1 ? "Pathway" : "Pathways"}</dt>
            <dd>{pathways.join(", ")}</dd>
          </>
        )}
        <dt>Role</dt>
        <dd>{roles[role]}</dd>
      </dl>
    </>
  );
}
type Recipient = InviteCheck | { kind: "error" | "checking" };
function useRecipient(email: string, { checkInvite, rows }: DirectoryProps) {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{
    email: string;
    result: Recipient;
  }>();
  const valid = validInviteEmail(email);
  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    let timer = window.setTimeout(async function lookup() {
      try {
        const result = await checkInvite(email);
        if (cancelled) return;
        setResponse({ email, result });
        if (result.kind === "cooldown")
          timer = window.setTimeout(lookup, result.retryAfter + 100);
        else if (result.kind === "sending" || result.kind === "revoking")
          timer = window.setTimeout(lookup, 5000);
        else if (result.kind === "pending")
          timer = window.setTimeout(
            lookup,
            Math.max(5000, result.expiresAt - Date.now() + 100),
          );
      } catch {
        if (!cancelled) setResponse({ email, result: { kind: "error" } });
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [email, valid, checkInvite, rows, attempt]);
  const clear = () => setResponse(undefined);
  const retry = () => {
    clear();
    setAttempt((n) => n + 1);
  };
  const result: Recipient | undefined = valid
    ? response?.email === email
      ? response.result
      : { kind: "checking" }
    : undefined;
  return { result, clear, retry };
}

function recipientNote(result: Recipient) {
  switch (result.kind) {
    case "staff":
      return result.name + " already has a staff account.";
    case "pending":
      return "Already invited. The link expires " + day(result.expiresAt) + ".";
    case "revoking":
      return "An earlier invitation is waiting for revocation.";
    case "sending":
      return "An invitation is already being sent.";
    case "cooldown":
      return "Recently invited. You can try again in a few seconds.";
    case "student":
      return "This is a student account. Use a separate work email.";
    case "blocked":
      return "This account is unavailable. Review it in Accounts.";
    case "ambiguous":
      return "Several accounts use this email. Review them in Accounts.";
    case "error":
      return "Couldn’t check this email. Try again.";
    case "checking":
      return "Checking email…";
    case "available":
      return "";
  }
}

function Editor({
  d,
  modal,
  close,
  manage,
  viewInvitation,
}: {
  manage: (id: string) => void;
  viewInvitation: (email: string) => void;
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
  const [review, setReview] = useState<{
    pathwayIds: string[];
    scope: string;
  }>();
  const [previewEmail, showEmail] = useState(false);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const portal = useRef<HTMLDivElement>(null);
  const step = previewEmail ? "email" : review ? "review" : "edit";
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current === step) return;
    previous.current = step;
    const body = portal.current;
    if (!body) return;
    body.parentElement?.scrollTo(0, 0);
    const focus = step === "edit" ? body.querySelector("input") : body;
    focus?.focus({ preventScroll: true });
  }, [step]);
  const values = normalizeInvite(fields);
  const recipient = useRecipient(values.email, d);
  const match = recipient.result;
  const conflict =
    match && match.kind !== "available" && match.kind !== "checking";
  const [touched, setTouched] = useState(false);
  const invalid = touched && !!values.email && !validInviteEmail(values.email);
  const patch = (a: Partial<InviteFields>) => {
    if (
      a.email !== undefined &&
      a.email.trim().toLowerCase() !== values.email
    ) {
      recipient.clear();
      setTouched(false);
    }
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
  const names = paths.map((p) => p.name);
  const changed =
    review && (!target || groupKey(d.programs, target) !== review.scope);
  const email =
    (previewEmail || accepting) && target && !changed
      ? staffEmail({
          development: d.development,
          role: fields.role,
          firstName: row?.name.split(" ")[0] ?? values.firstName,
          school: target.school,
          department: target.department,
          pathways: names,
        })
      : null;

  const title = cancelling
    ? "Revoke invitation?"
    : previewEmail || accepting
      ? "Email preview"
      : review
        ? "Review invitation"
        : "Invite staff";
  const button = cancelling
    ? "Revoke invitation"
    : accepting
      ? "Accept invitation"
      : !review
        ? "Review invitation"
        : d.preview
          ? "Create preview invite"
          : "Send invitation";
  const disabled =
    busy ||
    !!changed ||
    (!!review && !d.canSend) ||
    (creating && match?.kind !== "available");
  async function openExisting() {
    if (busy || !match) return;
    fail("");
    wait(true);
    try {
      const current = d.refresh ? await d.refresh() : d;
      if (!current) return fail("Couldn’t refresh the directory. Try again.");
      if (match.kind === "staff") {
        if (
          !current.rows.some(
            (r) =>
              r.id === match.id &&
              r.email === values.email &&
              (r.state === "active" || r.state === "paused"),
          )
        ) {
          recipient.retry();
          return;
        }
        manage(match.id);
      } else viewInvitation(values.email);
    } catch {
      fail("Couldn’t refresh the directory. Try again.");
    } finally {
      wait(false);
    }
  }
  async function submit() {
    if (disabled || previewEmail) return;
    fail("");
    if (creating && !review) {
      const problem = inviteError(fields);
      if (problem) return fail(problem);
      if (!target) return fail("Select a program.");
      if (!chosenRole) return fail("Select a program role.");
      setReview({
        pathwayIds: paths.map((p) => p.id),
        scope: groupKey(d.programs, target),
      });
      return;
    }
    wait(true);
    try {
      if (creating && review) {
        await d.invite({ ...values, pathwayIds: review.pathwayIds });
        close(
          d.preview
            ? "Preview created. No email was sent."
            : "Invitation sent to " + values.email + ".",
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
      if (creating) recipient.retry();
      fail(errorText(e));
      wait(false);
    }
  }
  return (
    <Dialog
      open
      className="sw-modal pc-dialog oa-invite"
      title={title}
      onOpenChange={(o) => {
        if (o || busy) return;
        if (previewEmail) showEmail(false);
        else close();
      }}
      description={
        accepting
          ? "Simulated email. No account will be created."
          : creating && d.preview
            ? "Use fictional details. No email will be sent."
            : undefined
      }
      footer={
        previewEmail ? (
          <Button
            variant="secondary"
            leading={<Icon name="ChevronLeft" size={16} />}
            onClick={() => showEmail(false)}
          >
            Back to review
          </Button>
        ) : (
          <>
            <Button
              disabled={busy}
              variant="secondary"
              onClick={() => {
                if (!review) return close();
                setReview(undefined);
                fail("");
              }}
            >
              {review ? "Edit details" : "Cancel"}
            </Button>
            {conflict && !review ? (
              match.kind === "error" ? (
                <Button onClick={recipient.retry}>Retry</Button>
              ) : (
                (match.kind === "staff" ||
                  match.kind === "pending" ||
                  match.kind === "revoking" ||
                  match.kind === "sending") && (
                  <Button disabled={busy} onClick={openExisting}>
                    {busy
                      ? "Opening…"
                      : match.kind === "staff"
                        ? "Manage program access"
                        : "View invitation"}
                  </Button>
                )
              )
            ) : (
              <Button
                disabled={disabled}
                variant={cancelling ? "danger" : "primary"}
                onClick={submit}
              >
                {busy ? (cancelling ? "Revoking…" : "Sending…") : button}
              </Button>
            )}
          </>
        )
      }
    >
      <div ref={portal} className="oa-invite-body" tabIndex={-1}>
        <div className="pc-stack">
          {creating && !review && (
            <>
              <div>
                <Input
                  label="Work email"
                  type="email"
                  autoComplete="off"
                  placeholder="name@college.example"
                  value={fields.email}
                  disabled={busy}
                  onChange={(e) => patch({ email: e.target.value })}
                  onBlur={() => setTouched(true)}
                  error={
                    invalid ? "Enter a valid work email address." : undefined
                  }
                  aria-describedby={
                    match && match.kind !== "available"
                      ? "invite-match"
                      : invalid
                        ? "in-work-email-help"
                        : undefined
                  }
                />
                <p id="invite-match" className="oa-invite-match" role="status">
                  {match && recipientNote(match)}
                </p>
              </div>
              {!conflict && (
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
                  <div className="pc-stack pc-choice">
                    <span>College</span>
                    <Select
                      ariaLabel="College"
                      portalContainer={portal}
                      options={[
                        { label: "Select a college", value: "" },
                        ...colleges,
                      ]}
                      value={college}
                      onValueChange={(v) => {
                        setCollege(v);
                        patch({ programId: "" });
                        selectRole(false);
                      }}
                    />
                  </div>
                  <div className="pc-grid">
                    <div className="pc-stack pc-choice">
                      <span>Program</span>
                      <Select
                        ariaLabel="Program"
                        portalContainer={portal}
                        disabled={!college}
                        options={[
                          { label: "Select a program", value: "" },
                          ...options,
                        ]}
                        value={fields.programId}
                        onValueChange={(programId) => {
                          patch({ programId });
                          selectRole(false);
                        }}
                      />
                    </div>
                    <div className="pc-stack pc-choice">
                      <span>Program role</span>
                      <Select
                        ariaLabel="Program role"
                        portalContainer={portal}
                        options={
                          chosenRole
                            ? roleOptions
                            : [
                                { label: "Select a role", value: "" },
                                ...roleOptions,
                              ]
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
                  </div>
                  {target && showPathways(target, names) && (
                    <p className="pc-hint" role="status">
                      Includes {new Intl.ListFormat("en").format(names)}
                    </p>
                  )}
                </>
              )}
            </>
          )}
          {(cancelling || (review && !previewEmail)) && (
            <InvitationDetails
              name={row?.name ?? values.firstName + " " + values.lastName}
              email={row?.email ?? values.email}
              program={target}
              pathways={row ? pathwayNames(d.programs, row) : names}
              role={fields.role}
            />
          )}
          {review && !previewEmail && (
            <div className="oa-invite-options">
              <Button
                size="sm"
                variant="ghost"
                leading={<Icon name="mail" size={17} />}
                disabled={busy || !!changed}
                onClick={() => showEmail(true)}
              >
                Preview email
              </Button>
              <span>Link expires in {lifetime / 86400000} days</span>
            </div>
          )}
          {review && conflict && !previewEmail && (
            <p className="sw-error" role="alert">
              {recipientNote(match)} Edit details to continue.
            </p>
          )}
          {changed && (
            <p className="sw-error" role="alert">
              Program access changed. Edit the details and review again.
            </p>
          )}
          {review && !d.canSend && !previewEmail && (
            <p role="status">Email delivery is disabled.</p>
          )}
          {email && (
            <>
              <dl className="oa-invite-details">
                <dt>To</dt>
                <dd>{row?.email ?? values.email}</dd>
                <dt>Subject</dt>
                <dd>{email.subject}</dd>
                {accepting && row?.expiresAt && (
                  <>
                    <dt>Expires</dt>
                    <dd>{day(row.expiresAt)}</dd>
                  </>
                )}
              </dl>
              <EmailPreview markup={email.html} />
            </>
          )}
          {cancelling && (
            <p className="pc-hint">
              This link will no longer grant program access.
            </p>
          )}
          {error && !previewEmail && !(review && conflict) && (
            <p className="sw-error" role="alert">
              {error}
            </p>
          )}
        </div>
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
        modal && (
          <Editor
            d={d}
            modal={modal}
            close={close}
            manage={(id) => edit({ kind: "manage", id })}
            viewInvitation={(email) => {
              clear();
              find(email);
              tick(Date.now());
              close();
            }}
          />
        )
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
                    <td data-label="Program">
                      <strong>{p?.department ?? "Inactive program"}</strong>
                      <small>{p?.school}</small>
                      {p && showPathways(p, paths) && (
                        <small>{paths.join(" · ")}</small>
                      )}
                    </td>
                    <td data-label="Role">{roles[row.role]}</td>
                    <td data-label="Access">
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
                    <td data-label="Last update">{day(row.updatedAt)}</td>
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
