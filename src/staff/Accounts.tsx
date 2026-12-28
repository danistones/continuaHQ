import { useCallback, useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { internal } from "../../convex/_generated/api";
import { Badge, Button, Dialog, Icon, Input, timestamp } from "../ui";
import { editOwnerCode, ownerCodeError } from "./ownerCode";
import "./accounts.css";

type Preview = FunctionReturnType<typeof internal.accountDeletion.preview>;
type History = FunctionReturnType<typeof internal.accountDeletion.recent>;
export type Operation =
  "previewDeletion" | "confirmDeletion" | "recentDeletions";
type Call = <T>(op: Operation, args?: unknown, code?: string) => Promise<T>;
const reasons = {
  hold: "Preservation hold",
  identity: "Check identity",
  provider: "Check Clerk",
  stalled: "Cleanup stalled",
  inconsistent: "Check linked records",
};
const errorText = (e: unknown) =>
  e instanceof ConvexError
    ? String(e.data)
    : e instanceof Error && e.constructor !== TypeError
      ? e.message
      : "Connection interrupted. Check recent requests before trying again.";
function Receipt({ row }: { row: History[number] }) {
  const provider =
    row.provider === "review"
      ? "Provider review needed"
      : row.provider === "pending"
        ? "Provider cleanup pending"
        : row.provider === "checking"
          ? "Checking provider tasks"
          : "No open provider tasks";
  return (
    <li className="oa-receipt">
      <div>
        <b>#{row.receipt}</b>
        <div className="text-xs text-fu-muted">{timestamp(row.created)}</div>
      </div>
      <Badge
        className="justify-self-start"
        tone={
          row.state === "closed"
            ? "positive"
            : row.state === "pending"
              ? "accent"
              : "warning"
        }
      >
        {row.state === "closed"
          ? "Local cleanup complete"
          : row.state === "pending"
            ? "In progress"
            : "Review needed"}
      </Badge>
      <div className="grid gap-1 text-fu-muted">
        <div className="oa-provider-status">
          <span>{row.clerkGone ? "Clerk confirmed" : "Awaiting Clerk"}</span>
          <span>{provider}</span>
        </div>
        {(row.issue || row.provider === "review") && (
          <p className="text-fu-negative-text">
            {row.issue ? reasons[row.issue] + ". " : ""}Give the request number
            to a deployment operator for review.
          </p>
        )}
        {row.retained && <p>Institutional records retained.</p>}
        {row.legacyReader && (
          <p>Earlier document processing has no verified deletion receipt.</p>
        )}
        {row.deliveredMail && (
          <p>Previously sent email may remain with recipients.</p>
        )}
      </div>
    </li>
  );
}

type Account = NonNullable<Preview>;
export function AccountSummary({
  account,
  review,
}: {
  account: Account;
  review: () => void;
}) {
  return (
    <div className="oa-account-result">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2>{account.email}</h2>
          <div className="flex items-center gap-2">
            <Badge>{account.role === "staff" ? "Staff" : "Student"}</Badge>
            <Badge
              tone={account.environment === "Production" ? "warning" : "accent"}
            >
              {account.environment}
            </Badge>
          </div>
        </div>
        <p className="oa-account-meta">
          <span>
            Created{" "}
            {new Date(account.created).toLocaleDateString("en-US", {
              dateStyle: "medium",
            })}
          </span>
          <span>
            {account.profile ? "Student profile linked" : "No student profile"}
          </span>
        </p>
      </div>
      <dl className="oa-account-counts" aria-label="Linked records">
        {[
          ["Documents", account.documents],
          ["Draft applications", account.drafts],
          ["Submitted applications", account.submitted],
          ["Signed packets", account.packets],
          ["Staff assignments", account.assignments],
        ].map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      {account.blocked ? (
        <p role="alert" className="col-span-full text-fu-warning-text">
          {account.blocked}
        </p>
      ) : (
        <Button
          variant="secondary"
          leading={<Icon name="Trash" size={16} />}
          onClick={review}
        >
          Review deletion
        </Button>
      )}
    </div>
  );
}

export function DeletionImpact({ documents }: { documents: number }) {
  return (
    <dl className="oa-account-impact">
      <dt>Removed</dt>
      <dd>Private records, drafts, unshared files and staff access.</dd>
      <dt>Retained</dt>
      <dd>
        Signed applications, supporting evidence, seat decisions and
        institutional history.
      </dd>
      {documents > 0 && (
        <>
          <dt>Reducto</dt>
          <dd>May retain copies of processed documents.</dd>
        </>
      )}
    </dl>
  );
}

export function Accounts({ call }: { call: Call }) {
  const [email, setEmail] = useState(""),
    [preview, setPreview] = useState<Preview>(),
    [history, setHistory] = useState<History>(),
    [error, setError] = useState(""),
    [loadError, setLoadError] = useState(""),
    [receipt, setReceipt] = useState(""),
    [busy, setBusy] = useState(false),
    [open, setOpen] = useState(false),
    [confirmation, confirm] = useState(""),
    [code, setCode] = useState("");
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++generation.current;
    try {
      const rows = await call<History>("recentDeletions");
      if (id === generation.current) {
        setHistory(rows);
        setLoadError("");
      }
    } catch {
      if (id === generation.current)
        setLoadError("Couldn’t refresh recent requests. Try again.");
    }
  }, [call]);
  useEffect(() => {
    void refresh();
    return () => {
      ++generation.current;
    };
  }, [refresh]);
  const active = history?.some(
    (r) => r.state === "pending" || r.provider === "pending",
  );
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [active, refresh]);
  function reset() {
    setOpen(false);
    setCode("");
    confirm("");
    setError("");
  }
  const phrase = "DELETE " + preview?.email;
  const canDelete =
    preview &&
    !preview.blocked &&
    confirmation === phrase &&
    code.length <= 64 &&
    !ownerCodeError(code) &&
    !busy;
  return (
    <div className="oa-accounts">
      <section className="sw-panel" aria-label="Account lookup">
        <div className="oa-account-lookup">
          <form
            role="search"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              setError("");
              setPreview(undefined);
              setReceipt("");
              try {
                setPreview(await call<Preview>("previewDeletion", { email }));
              } catch (e) {
                setError(errorText(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Input
              label="Account email"
              leadingIcon="search"
              placeholder="name@college.edu"
              className="min-w-0"
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              type="email"
              maxLength={254}
              value={email}
              required
              disabled={busy}
              onChange={(e) => {
                setEmail(e.target.value);
                setPreview(undefined);
                setError("");
                setReceipt("");
              }}
            />
            <Button type="submit" disabled={busy || !email.trim()}>
              {busy && !open ? "Searching…" : "Find account"}
            </Button>
          </form>
          {busy && !open && (
            <span className="sr-only" role="status">
              Checking account…
            </span>
          )}
          {preview === null && (
            <p role="status">No account matches this email.</p>
          )}
          {error && !open && (
            <p role="alert" className="text-fu-negative-text">
              {error}
            </p>
          )}
          {receipt && (
            <p role="status">Access blocked. Track request #{receipt} below.</p>
          )}
        </div>
        {preview && (
          <AccountSummary account={preview} review={() => setOpen(true)} />
        )}
      </section>
      <section className="sw-panel" aria-labelledby="oa-requests-heading">
        <div className="oa-request-head">
          <h2 id="oa-requests-heading">Recent deletion requests</h2>
          <Button
            variant="secondary"
            size="sm"
            leading={<Icon name="Refresh" size={15} />}
            onClick={() => void refresh()}
          >
            Refresh
          </Button>
        </div>
        {loadError && (
          <p role="alert" className="text-fu-negative-text">
            {loadError}
          </p>
        )}
        {!history && !loadError ? (
          <p role="status">Loading requests…</p>
        ) : history?.length ? (
          <ul>
            {history.map((row) => (
              <Receipt key={row.receipt} row={row} />
            ))}
          </ul>
        ) : (
          history && <p>No recent requests.</p>
        )}
        {!!history?.length && (
          <p className="oa-history-note">
            Showing up to 25 requests. Providers may retain copies after local
            cleanup. Review delivered email and backups separately.
          </p>
        )}
      </section>
      {preview && (
        <Dialog
          open={open}
          onOpenChange={(o) => {
            if (!o && !busy) reset();
          }}
          title={
            preview.environment === "Production"
              ? "Delete production account?"
              : "Delete development account?"
          }
          description="Deletion is permanent. All program access ends immediately."
          className="sw-modal oa-delete"
          footer={
            <>
              <Button
                variant="secondary"
                type="button"
                disabled={busy}
                onClick={reset}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="oa-confirm-delete"
                disabled={!canDelete}
                variant="danger"
              >
                {busy ? "Requesting…" : "Delete account"}
              </Button>
            </>
          }
        >
          <form
            id="oa-confirm-delete"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!canDelete) return;
              setBusy(true);
              setError("");
              try {
                const result = await call<{ receipt: string }>(
                  "confirmDeletion",
                  {
                    email: preview.email,
                    approval: preview.approval,
                    expires: preview.expires,
                    confirmation,
                  },
                  editOwnerCode("", code, code.length, "insertText").value,
                );
                setReceipt(result.receipt);
                setEmail("");
                setPreview(undefined);
                reset();
              } catch (e) {
                setError(errorText(e));
                setCode("");
              } finally {
                setBusy(false);
                void refresh();
              }
            }}
          >
            <DeletionImpact documents={preview.documents} />
            <div className="grid min-w-0 gap-1.5">
              <label className="font-medium" htmlFor="oa-confirmation">
                Type the text below to confirm
              </label>
              <code id="oa-phrase">{phrase}</code>
              <Input
                id="oa-confirmation"
                aria-describedby="oa-phrase"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                value={confirmation}
                disabled={busy}
                spellCheck={false}
                onChange={(e) => confirm(e.target.value)}
              />
            </div>
            <Input
              type="password"
              label="Re-enter admin code"
              data-private=""
              autoComplete="off"
              maxLength={64}
              value={code}
              disabled={busy}
              onChange={(e) => setCode(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-fu-negative-text">
                {error}
              </p>
            )}
          </form>
        </Dialog>
      )}
    </div>
  );
}
