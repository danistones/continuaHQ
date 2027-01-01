import { GridPending } from "../auth/SessionPending";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { internal } from "../../convex/_generated/api";
import { Badge, Button, Dialog, Icon, Input, Switch, timestamp } from "../ui";
import { editOwnerCode, ownerCodeError } from "./ownerCode";
import "./accounts.css";

type Preview = FunctionReturnType<typeof internal.accountDeletion.preview>;
type SearchPage = FunctionReturnType<typeof internal.accountSearch.page>;
type Hit = SearchPage["rows"][number];
type History = FunctionReturnType<typeof internal.accountDeletion.recent>;
export type Operation =
  | "setTester"
  | "resetTestAccount"
  | "searchAccounts"
  | "previewDeletion"
  | "confirmDeletion"
  | "providerCleanup"
  | "recentDeletions";
type Call = <T>(op: Operation, args?: unknown, code?: string) => Promise<T>;
const reasons = {
  hold: "A preservation hold prevents cleanup. Review the hold before resuming.",
  identity: "Verify the linked account and Clerk identity before resuming.",
  provider:
    "Clerk hasn’t confirmed login removal. Check the Clerk deletion request.",
  stalled:
    "Cleanup stopped after repeated attempts. Check the failed cleanup step in Convex.",
  inconsistent:
    "Check the links between the account and its records in Convex.",
};
const errorText = (e: unknown) =>
  e instanceof ConvexError
    ? String(e.data)
    : e instanceof Error && e.constructor !== TypeError
      ? e.message
      : "Connection interrupted. Check recent requests before trying again.";
type Deletion = History[number];

function accountDeleted(row: Deletion) {
  return row.state === "closed" && row.clerkGone;
}

function needsFollowUp(row: Deletion) {
  return !accountDeleted(row) || row.provider !== "clear";
}

export function deletionStatus(row: Deletion) {
  if (accountDeleted(row)) return "Account deleted";
  if (row.state === "review") return "Deletion paused";
  if (!row.clerkGone) return "Awaiting Clerk";
  return "Removing private data";
}

export function Receipt({
  row,
  openCleanup,
}: {
  row: Deletion;
  openCleanup?: (receipt: string) => void;
}) {
  const deleted = accountDeleted(row);
  return (
    <li className="oa-receipt">
      <div>
        <b>#{row.receipt}</b>
        <div className="text-xs text-fu-muted">{timestamp(row.created)}</div>
      </div>
      <Badge
        className="justify-self-start"
        tone={
          deleted ? "positive" : row.state === "pending" ? "accent" : "warning"
        }
      >
        {deletionStatus(row)}
      </Badge>
      <div className="grid gap-1 text-fu-muted">
        <p className="text-fu-body">
          {deleted
            ? "Clerk removed the login. Continua cleared private account data."
            : row.clerkGone
              ? "Clerk removed the login. Private data cleanup is incomplete."
              : "Access is blocked. Login removal is unconfirmed."}
        </p>
        {!deleted && row.issue && (
          <p className="text-fu-negative-text">{reasons[row.issue]}</p>
        )}
        {row.provider === "review" && (
          <p className="text-fu-warning-text">
            Reducto hasn’t confirmed deletion of all uploads or processing jobs.
            {deleted && " Only document cleanup needs review."}
          </p>
        )}
        {row.provider === "pending" && (
          <p>Reducto document cleanup is in progress.</p>
        )}
        {openCleanup &&
          (row.provider === "review" || row.provider === "pending") && (
            <button
              type="button"
              className="oa-open-cleanup"
              onClick={() => openCleanup(row.receipt)}
            >
              View cleanup tasks
            </button>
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
type TesterChange = "grant" | "revoke" | "reset";
const testLabel = {
  grant: "Grant Tester status",
  revoke: "Remove Tester status",
  reset: "Reset test account",
};
type TesterSelection = { action: TesterChange; hit: Hit };
function TesterDialog({
  selection,
  account,
  production,
  close,
  save,
}: {
  selection: TesterSelection;
  account?: Account;
  production: boolean;
  close: () => void;
  save: (confirmation: string, code: string) => Promise<void>;
}) {
  const { hit, action } = selection;
  const [busy, wait] = useState(false);
  const [phrase, type] = useState("");
  const [code, enter] = useState("");
  const [error, fail] = useState("");
  const resetting = action === "reset";
  const required = "RESET #" + hit.ref;
  const ready =
    !busy && !ownerCodeError(code) && (!resetting || phrase === required);
  return (
    <Dialog
      open
      title={testLabel[action] + "?"}
      description={
        (production ? "Production" : "Development") + " · Account #" + hit.ref
      }
      className="sw-modal oa-delete oa-tester"
      onOpenChange={(o) => {
        if (!o && !busy) close();
      }}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={close}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="oa-tester"
            variant={resetting ? "danger" : "primary"}
            disabled={!ready}
          >
            {busy ? "Saving…" : testLabel[action]}
          </Button>
        </>
      }
    >
      <form
        id="oa-tester"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!ready) return;
          wait(true);
          fail("");
          try {
            await save(
              phrase,
              editOwnerCode("", code, code.length, "insertText").value,
            );
          } catch (e) {
            fail(errorText(e));
            enter("");
            wait(false);
          }
        }}
      >
        <p>
          <b>{hit.email || hit.name || "Email sync pending"}</b>
        </p>
        {resetting ? (
          <>
            <dl className="oa-account-impact">
              <dt>Reset</dt>
              <dd>
                Profile, onboarding, coursework, check-ins, sharing,{" "}
                {account?.documents}{" "}
                {account?.documents === 1 ? "document" : "documents"} and{" "}
                {account?.drafts}{" "}
                {account?.drafts === 1
                  ? "draft application"
                  : "draft applications"}
                .
              </dd>
              <dt>Keep</dt>
              <dd>
                Login, email, Tester status, usage costs and audit history.
              </dd>
            </dl>
            <p>
              This cannot be undone. Previously sent email and provider copies
              may remain.
            </p>
            <div className="grid gap-1.5">
              <label htmlFor="oa-reset-confirmation">
                Type <strong>{required}</strong> to confirm
              </label>
              <Input
                id="oa-reset-confirmation"
                value={phrase}
                disabled={busy}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => type(e.target.value)}
              />
            </div>
          </>
        ) : hit.role === "staff" ? (
          <p>
            Tester status changes the account label. Staff roles and program
            access stay the same. Student resets require a student account.
          </p>
        ) : action === "grant" ? (
          <p>
            Use only for a test login. Admins can reset its private data.
            Student metrics exclude this account and routine emails stop.{" "}
            {production && "Production applications stay in draft."}
          </p>
        ) : (
          <p>
            This student returns to normal reporting and loses reset
            eligibility. Existing data stays on file.{" "}
            {production && "The student can submit real applications."}
          </p>
        )}
        <Input
          type="password"
          label="Re-enter admin code"
          data-private=""
          autoComplete="off"
          maxLength={64}
          value={code}
          disabled={busy}
          onChange={(e) => enter(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-fu-negative-text">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}

export function AccountSummary({
  account,
  hit,
  review,
  inspect,
  manage,
  disabled,
}: {
  account?: Account;
  hit: Hit;
  review: () => void;
  inspect: () => void;
  manage: (action: TesterChange) => void;
  disabled: boolean;
}) {
  const tester = account?.tester ?? hit.tester;
  const change = tester ? "revoke" : "grant";
  const studentTest = tester && hit.role === "student";
  const protectedRecords =
    account &&
    (account.packets > 0 || account.submitted > 0 || account.assignments > 0);
  const blocked =
    hit.status === "pending_deletion"
      ? "Access is blocked. See Deletion history for the latest status."
      : hit.linkIssue
        ? "Check the linked student profiles."
        : !hit.email
          ? "Email sync pending."
          : account?.blocked;
  return (
    <li className="oa-account-result" data-tester={tester || undefined}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2>{hit.name || hit.email || "Account #" + hit.ref}</h2>
          <Badge>{hit.role === "staff" ? "Staff" : "Student"}</Badge>
          {tester && (
            <Badge className="oa-tester-tag" tone="accent">
              Tester
            </Badge>
          )}
          {hit.status !== "active" && (
            <Badge tone="warning">
              {hit.status === "suspended" ? "Suspended" : "Pending deletion"}
            </Badge>
          )}
        </div>
        <p className="oa-account-meta">
          {hit.name && hit.email && <span>{hit.email}</span>}
          {hit.phoneLast4 && <span>Phone ending in {hit.phoneLast4}</span>}
          {hit.continuaId && <span>{hit.continuaId}</span>}
        </p>
        <p className="oa-account-meta">
          <span>Account #{hit.ref}</span>
          <span>
            Created{" "}
            {new Date(hit.created).toLocaleDateString("en-US", {
              dateStyle: "medium",
            })}
          </span>
          {hit.matched !== "Tester status" && (
            <span>Matched on {hit.matched.toLowerCase()}</span>
          )}
          {account && (
            <span>
              {account.profile
                ? "Student profile linked"
                : "No student profile"}
            </span>
          )}
        </p>
      </div>
      {account && (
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
      )}
      {blocked && (
        <p className="col-span-full text-fu-warning-text">{blocked}</p>
      )}
      {studentTest && protectedRecords && (
        <p className="col-span-full text-fu-muted">
          Reset unavailable for accounts with submissions, signed records or
          staff access.
        </p>
      )}
      {!blocked && !account ? (
        <Button
          variant="secondary"
          disabled={disabled}
          onClick={inspect}
          aria-label={"View details for account #" + hit.ref}
        >
          View details
        </Button>
      ) : (
        <div className="oa-account-actions">
          {hit.status === "active" && !hit.linkIssue && !account?.blocked && (
            <>
              {studentTest && account?.profile && !protectedRecords && (
                <Button
                  variant="secondary"
                  disabled={disabled}
                  onClick={() => manage("reset")}
                >
                  Reset test account
                </Button>
              )}
              <Button
                variant="secondary"
                disabled={disabled}
                onClick={() => manage(change)}
              >
                {testLabel[change]}
              </Button>
            </>
          )}
          {!blocked && account && (
            <Button
              variant="secondary"
              className="oa-review-deletion"
              disabled={disabled}
              leading={<Icon name="Trash" size={16} />}
              onClick={review}
            >
              Review deletion
            </Button>
          )}
        </div>
      )}
    </li>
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

function matchCount(
  results: SearchPage,
  testersOnly: boolean,
  browse: boolean,
) {
  const count = results.rows.length;
  if (browse && !count) return "No tester accounts";
  const noun = testersOnly ? "tester" : "account";
  if (!count) return "No matching " + noun + "s";
  return (
    count +
    " " +
    noun +
    (count === 1 ? "" : "s") +
    (results.next ? " so far" : "")
  );
}

export function Accounts({
  call,
  openCleanup,
  missingLinks = 0,
  canListTesters = false,
  readOnly = false,
}: {
  call: Call;
  openCleanup?: (receipt: string) => void;
  canListTesters?: boolean;
  readOnly?: boolean;
  missingLinks?: number;
}) {
  const [testersOnly, setTestersOnly] = useState(false);
  const [management, manage] = useState<TesterSelection>();
  const [saved, success] = useState("");
  const [showHistory, expand] = useState(false);
  const [query, setQuery] = useState(""),
    [results, setResults] = useState<SearchPage>(),
    [looking, setLooking] = useState(false),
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
  const tracked = receipt
    ? history?.find((r) => r.receipt === receipt)
    : undefined;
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
  const searchId = useRef(0);
  useEffect(
    () => () => {
      ++searchId.current;
    },
    [],
  );
  async function inspect(hit: Hit, only = testersOnly) {
    if (!hit.email || hit.linkIssue || hit.status === "pending_deletion")
      return;
    setBusy(true);
    setPreview(undefined);
    setError("");
    try {
      const result = await call<Preview>("previewDeletion", {
        email: hit.email,
        userId: hit.userId,
      });
      if (!result || result.userId !== hit.userId || result.email !== hit.email)
        throw new Error(
          "This account changed. Search again to see the latest details.",
        );
      if (only && !result.tester) {
        setResults(
          (current) =>
            current && {
              ...current,
              rows: current.rows.filter((row) => row.userId !== hit.userId),
            },
        );
        setError("Tester status was removed from this account.");
        return;
      }
      setPreview(result);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  function clearResults() {
    ++searchId.current;
    setLooking(false);
    setResults(undefined);
    setPreview(undefined);
    success("");
    setError("");
    setReceipt("");
  }
  const browse = testersOnly && canListTesters && !query.trim();
  const canSearch = browse || query.trim().length >= 2;
  const readMatches = useCallback(
    async (
      text: string,
      only: boolean,
      current: () => boolean,
      onPage?: (page: SearchPage) => void,
    ) => {
      let last: SearchPage;
      let cursor: string | null = null;
      const rows = new Map<string, Hit>();
      do {
        const page: SearchPage = await call<SearchPage>("searchAccounts", {
          text: text.trim(),
          cursor,
          ...(only && canListTesters && { testersOnly: true }),
        });
        if (!current()) return;
        // Older deployments already return the authoritative flag on each hit.
        for (const row of page.rows) {
          if (!only || row.tester) rows.set(row.userId, row);
        }
        cursor = page.next;
        last = { ...page, rows: [...rows.values()] };
        onPage?.(last);
      } while (cursor !== null);
      return last;
    },
    [call, canListTesters],
  );

  // A receipt has no account link after closure. Re-read pending matches
  // from the same search instead of matching on names, emails or short IDs.
  const pendingHits = results?.rows.some(
    (hit) => hit.status === "pending_deletion",
  );
  useEffect(() => {
    if (!history || !pendingHits || looking || busy || open || management)
      return;
    const run = searchId.current;
    let cancelled = false;
    const current = () => !cancelled && run === searchId.current;
    void readMatches(query, testersOnly, current)
      .then((page) => {
        if (!page || !current()) return;
        setResults(page);
        setPreview((shown) =>
          shown && page.rows.some((r) => r.userId === shown.userId)
            ? shown
            : undefined,
        );
      })
      .catch(() => {
        if (current()) {
          setResults(undefined);
          setPreview(undefined);
          setError("Couldn’t refresh the account list. Search again.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    history,
    pendingHits,
    looking,
    busy,
    open,
    management,
    query,
    testersOnly,
    readMatches,
  ]);

  async function search(
    text = query,
    selected?: Hit["userId"],
    only = testersOnly,
  ) {
    const run = ++searchId.current;
    setLooking(true);
    setPreview(undefined);
    setResults(undefined);
    setError("");
    try {
      const page = await readMatches(
        text,
        only,
        () => run === searchId.current,
        setResults,
      );
      if (!page || run !== searchId.current) return;
      const rows = page.rows;
      setLooking(false);
      const next = selected
        ? rows.find((row) => row.userId === selected)
        : rows.length === 1 && !!text.trim()
          ? rows[0]
          : null;
      if (next) await inspect(next, only);
    } catch (e) {
      if (run === searchId.current) setError(errorText(e));
    } finally {
      if (run === searchId.current) setLooking(false);
    }
  }
  async function saveTester(confirmation: string, secret: string) {
    if (!management) return;
    const { hit, action } = management;
    if (action === "reset") {
      if (!preview || preview.userId !== hit.userId || !preview.tester)
        throw new Error("Refresh this account.");
      await call(
        "resetTestAccount",
        {
          userId: hit.userId,
          email: preview.email,
          approval: preview.approval,
          expires: preview.expires,
          confirmation,
        },
        secret,
      );
    } else {
      await call(
        "setTester",
        {
          userId: hit.userId,
          email: hit.email,
          enabled: action === "grant",
          version:
            preview?.userId === hit.userId
              ? preview.testerVersion
              : hit.testerVersion,
        },
        secret,
      );
    }
    manage(undefined);
    const term = action === "reset" && !browse ? "#" + hit.ref : query;
    setQuery(term);
    success(
      (action === "reset"
        ? "Onboarding reset"
        : action === "grant"
          ? "Tester status granted"
          : "Tester status removed") +
        " for account #" +
        hit.ref +
        ".",
    );
    await search(term, hit.userId);
  }
  const pending = history?.filter(needsFollowUp) ?? [];
  const openAccounts = pending.filter((r) => !accountDeleted(r)).length;
  const documentTasks = pending.length - openAccounts;
  const visible = showHistory ? history : pending;
  const phrase =
    "DELETE " +
    preview?.email +
    (preview?.shared ? " #" + preview.reference : "");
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
        <div
          className="oa-account-lookup"
          data-testers={testersOnly || undefined}
        >
          <div className="oa-account-filters">
            <label htmlFor="oa-query">Search accounts</label>
            <Switch
              label="Testers only"
              checked={testersOnly}
              disabled={busy}
              onCheckedChange={(only) => {
                clearResults();
                setTestersOnly(only);
                if (
                  query.trim().length >= 2 ||
                  (only && canListTesters && !query.trim())
                )
                  void search(query, undefined, only);
              }}
            />
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy && !looking && canSearch) {
                success("");
                setReceipt("");
                void search();
              }
            }}
          >
            <Input
              id="oa-query"
              leadingIcon="search"
              placeholder="Name, email, phone or ID"
              className="min-w-0"
              aria-describedby={browse ? undefined : "oa-account-search-help"}
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              type="search"
              maxLength={254}
              value={query}
              required={!browse}
              disabled={busy}
              onChange={(e) => {
                const text = e.target.value;
                clearResults();
                setQuery(text);
                if (!text.trim() && testersOnly && canListTesters)
                  void search("");
              }}
            />
            <Button type="submit" disabled={busy || looking || !canSearch}>
              {looking ? "Searching…" : browse ? "Refresh" : "Search"}
            </Button>
          </form>
          {!browse && (
            <p
              id="oa-account-search-help"
              className="text-fu-muted text-[13px]"
            >
              {testersOnly
                ? canListTesters
                  ? "Clear the search to see all testers."
                  : "Enter a search term to find tester accounts."
                : "Includes preferred and former names, birth dates, addresses and ZIP codes."}
            </p>
          )}
          {results && (!looking || !!results.rows.length) && (
            <div role="status" className="flex flex-wrap items-center gap-2">
              <b>{matchCount(results, testersOnly, browse)}</b>
              <Badge
                tone={
                  results.environment === "Production" ? "warning" : "accent"
                }
              >
                {results.environment}
              </Badge>
              {busy && !open && <span>Loading details…</span>}
              {readOnly && preview && (
                <span className="text-xs text-fu-muted">
                  Account changes are disabled in the preview.
                </span>
              )}
            </div>
          )}
          {error && !open && (
            <p role="alert" className="text-fu-negative-text">
              {error}
            </p>
          )}
          {saved && <p role="status">{saved}</p>}
          {receipt && (
            <p role="status">
              {tracked ? deletionStatus(tracked) : "Deletion requested"} · #
              {receipt}
            </p>
          )}
        </div>
        {!!results?.rows.length && (
          <ul aria-label="Matching accounts">
            {results.rows.map((hit) => (
              <AccountSummary
                key={hit.userId}
                hit={hit}
                account={preview?.userId === hit.userId ? preview : undefined}
                inspect={() => void inspect(hit)}
                disabled={
                  busy ||
                  looking ||
                  (readOnly && preview?.userId === hit.userId)
                }
                manage={(action) => manage({ hit, action })}
                review={() => setOpen(true)}
              />
            ))}
          </ul>
        )}
      </section>
      {management && (
        <TesterDialog
          selection={management}
          account={preview ?? undefined}
          production={results?.environment === "Production"}
          close={() => manage(undefined)}
          save={saveTester}
        />
      )}
      {missingLinks > 0 && (
        <p role="status" className="text-sm text-fu-muted">
          {missingLinks} staff{" "}
          {missingLinks === 1 ? "assignment has" : "assignments have"} no linked
          account. These records are excluded from Staff and need database
          review.
        </p>
      )}
      <section className="sw-panel" aria-labelledby="oa-requests-heading">
        <div className="oa-request-head">
          <h2 id="oa-requests-heading">Deletion history</h2>
          {openAccounts > 0 && (
            <Badge tone="warning">
              {openAccounts}{" "}
              {openAccounts === 1 ? "account pending" : "accounts pending"}
            </Badge>
          )}
          {documentTasks > 0 && (
            <Badge tone="warning">
              {documentTasks} awaiting Reducto confirmation
            </Badge>
          )}
          <div className="ml-auto flex gap-2">
            {!!history?.length && history.length > pending.length && (
              <Button
                size="sm"
                variant="ghost"
                aria-expanded={showHistory}
                onClick={() => expand(!showHistory)}
              >
                {showHistory
                  ? "Hide completed"
                  : "Show completed (" +
                    (history.length - pending.length) +
                    ")"}
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              leading={<Icon name="Refresh" size={15} />}
              onClick={() => void refresh()}
            >
              Refresh
            </Button>
          </div>
        </div>
        {loadError && (
          <p role="alert" className="text-fu-negative-text">
            {loadError}
          </p>
        )}
        {!history && !loadError ? (
          <GridPending label="Loading requests" />
        ) : visible?.length ? (
          <ul>
            {visible.map((row) => (
              <Receipt key={row.receipt} row={row} openCleanup={openCleanup} />
            ))}
          </ul>
        ) : (
          history && (
            <p>
              {history.length
                ? "All recent requests are complete."
                : "No recent requests."}
            </p>
          )
        )}
        {showHistory && !!history?.length && (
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
                    userId: preview.userId,
                    email: preview.email,
                    approval: preview.approval,
                    expires: preview.expires,
                    confirmation,
                  },
                  editOwnerCode("", code, code.length, "insertText").value,
                );
                success("");
                setReceipt(result.receipt);
                setQuery("");
                setResults(undefined);
                setPreview(undefined);
                reset();
                if (testersOnly && canListTesters) await search("");
              } catch (e) {
                setError(errorText(e));
                setCode("");
              } finally {
                setBusy(false);
                void refresh();
              }
            }}
          >
            {preview.shared && (
              <p className="text-fu-warning-text">
                This email belongs to multiple accounts. Only account #
                {preview.reference} is selected.
              </p>
            )}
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
