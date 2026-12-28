import { useCallback, useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { internal } from "../../convex/_generated/api";
import { Badge, Button, Dialog, Input, Panel, timestamp } from "../ui";
import { editOwnerCode, ownerCodeError } from "./ownerCode";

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
    <li className="grid gap-2 border-t border-fu-line py-4 text-sm first:border-0 sm:grid-cols-[10rem_1fr]">
      <div>
        <strong className="font-medium text-fu-ink">#{row.receipt}</strong>
        <div className="text-xs text-fu-muted">{timestamp(row.created)}</div>
      </div>
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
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
          <span>{row.clerkGone ? "Clerk confirmed" : "Awaiting Clerk"}</span>
          <span aria-hidden="true">·</span>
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
    <div className="grid max-w-4xl gap-5 text-sm text-fu-body">
      <Panel title="Find an account">
        <div className="grid gap-4 p-5">
          <form
            className="flex flex-wrap items-end gap-3"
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
              className="min-w-0 grow basis-60"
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
              Find account
            </Button>
          </form>
          {busy && !open && <p role="status">Checking account…</p>}
          {preview === null && (
            <p role="status">No account matches this email.</p>
          )}
          {error && !open && <p role="alert">{error}</p>}
          {receipt && (
            <p role="status">
              Request #{receipt} received. Access is blocked. Follow the cleanup
              below.
            </p>
          )}
          {preview && (
            <div className="grid gap-4 border-t border-fu-line pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="break-all text-base font-medium text-fu-ink">
                  {preview.email}
                </strong>
                <Badge>{preview.role === "staff" ? "Staff" : "Student"}</Badge>
                <Badge
                  tone={
                    preview.environment === "Production" ? "warning" : "accent"
                  }
                >
                  {preview.environment}
                </Badge>
              </div>
              <p>
                Created{" "}
                {new Date(preview.created).toLocaleDateString("en-US", {
                  dateStyle: "medium",
                })}{" "}
                ·{" "}
                {preview.profile
                  ? "Student profile linked"
                  : "No student profile"}
              </p>
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {[
                  ["Documents", preview.documents],
                  ["Drafts", preview.drafts],
                  ["Submitted", preview.submitted],
                  ["Signed packets", preview.packets],
                  ["Staff assignments", preview.assignments],
                ].map(([label, n]) => (
                  <div key={label}>
                    <dt className="text-fu-muted">{label}</dt>
                    <dd className="text-xl font-medium tabular-nums text-fu-ink">
                      {n}
                    </dd>
                  </div>
                ))}
              </dl>
              <p>
                This closes the login across all programs. It removes private
                records, drafts, unshared files and staff access. Signed
                applications, their evidence, seat decisions and institutional
                history stay on file.
              </p>
              {preview.documents > 0 && (
                <p className="text-fu-body">
                  Reducto may keep a copy of processed documents. Closing the
                  account cannot guarantee removal from Reducto.
                </p>
              )}
              {preview.blocked ? (
                <p role="alert">{preview.blocked}</p>
              ) : (
                <div>
                  <Button variant="secondary" onClick={() => setOpen(true)}>
                    Review deletion
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </Panel>
      <Panel
        title="Recent requests"
        action={
          <Button variant="secondary" size="sm" onClick={() => void refresh()}>
            Refresh
          </Button>
        }
      >
        <div className="px-5 pb-4 pt-3">
          {loadError && <p role="alert">{loadError}</p>}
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
          <p className="mt-3 text-xs leading-relaxed text-fu-muted">
            Up to 25 recent requests. Local cleanup can finish while a provider
            still has a copy. Delivered email and backups require separate
            review.
          </p>
        </div>
      </Panel>
      {preview && (
        <Dialog
          open={open}
          onOpenChange={(o) => {
            if (!o && !busy) reset();
          }}
          title="Delete this account?"
          description={
            preview.environment +
            " · This action is permanent. Access stops immediately. Signed records remain."
          }
          className="max-h-[90dvh] overflow-y-auto"
        >
          <form
            className="grid gap-4 text-sm"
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
            <p className="break-all">
              Type <strong>{phrase}</strong> to confirm.
            </p>
            <Input
              label="Confirmation"
              autoComplete="off"
              value={confirmation}
              disabled={busy}
              spellCheck={false}
              onChange={(e) => confirm(e.target.value)}
            />
            <Input
              type="password"
              label="Re-enter admin code"
              autoComplete="off"
              maxLength={64}
              value={code}
              disabled={busy}
              onChange={(e) => setCode(e.target.value)}
            />
            {error && <p role="alert">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                type="button"
                disabled={busy}
                onClick={reset}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!canDelete} variant="danger">
                {busy ? "Requesting…" : "Delete account"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
