import type { PdfSnapshot } from "../../convex/pdfStatus";
import { ProviderCleanup } from "./ProviderCleanup";
import { adminTab } from "./adminRoute";
import { editOwnerCode, ownerCodeError } from "./ownerCode";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { InviteCheck } from "../../convex/staffIdentity";
import type { internal } from "../../convex/_generated/api";
import { Button, Input } from "../ui";
import { FormSurface, FormIntro, FormAction } from "../patterns/Form";
import { AccessFrame } from "../auth/AccessFrame";
import { localStudent } from "../authTarget";
import type { Report } from "./Overview";
import { Accounts, type Operation } from "./Accounts";
import { directoryInviteCheck, saveAccess } from "./accessDirectory";
import { SessionPending } from "../auth/SessionPending";
import { OwnerLoading, Workspace } from "./Workspace";
import type { Board } from "./model";
import "../app.css";

type Directory = FunctionReturnType<typeof internal.admin.directory> & {
  metricsAvailable?: boolean;
  testerFilterAvailable?: boolean;
};
function currentProgram(
  directory: Directory | undefined,
  id: string | undefined,
) {
  return (
    directory?.programs.find((p) => p.id === id) ??
    directory?.programs.find(
      (p) => p.schoolCode === "long-beach-city-college" && p.code === "adn",
    ) ??
    directory?.programs[0]
  );
}
type Session = { session: string; lifetime: number };
type Task =
  | "saveRate"
  | "invite"
  | "cancel"
  | "manage"
  | "setupPilot"
  | "saveRules"
  | "confirmRules"
  | "saveCohort"
  | "saveSession"
  | "changeSession"
  | "beginAttendance";
const endpoint = localStudent
  ? "https://abundant-crocodile-963.convex.site/admin"
  : "https://kindred-shark-107.convex.site/admin";
class LegacyDirectory extends Error {}
class Locked extends Error {}
class InvalidCode extends Error {}
async function request<T>(
  op:
    | Operation
    | Task
    | "infoSessions"
    | "sessionRoster"
    | "sessionExport"
    | "sessionExportStarted"
    | "brandKit"
    | "saveBrandKit"
    | "sessionExportHistory"
    | "sessionAnalytics"
    | "sessionConversion"
    | "confirmAttendance"
    | "findSessionCode"
    | "checkInvite"
    | "pdfUploadHealth"
    | "metrics"
    | "extend"
    | "open"
    | "lock"
    | "board"
    | "directory",
  session?: string,
  args?: unknown,
  code?: string,
): Promise<T> {
  const r = await fetch(
    op === "saveBrandKit" ? endpoint + "?brand=1" : endpoint,
    {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      signal:
        op === "brandKit" ||
        op === "saveBrandKit" ||
        op === "extend" ||
        op === "checkInvite" ||
        op === "searchAccounts" ||
        op === "providerCleanup" ||
        op === "pdfUploadHealth" ||
        op === "metrics" ||
        op === "infoSessions" ||
        op === "sessionRoster" ||
        op === "sessionExport" ||
        op === "sessionExportStarted" ||
        op === "sessionExportHistory" ||
        op === "sessionAnalytics" ||
        op === "sessionConversion" ||
        op === "findSessionCode" ||
        op === "directory" ||
        op === "board"
          ? AbortSignal.timeout(20000)
          : undefined,
      body: JSON.stringify({ op, session, args, code }),
    },
  );
  // Older owner routes return exactly 400/null for an unknown operation.
  // A failed session or outage must never fall back to a cached directory.
  if (op === "checkInvite" && r.status === 400 && (await r.json()) === null)
    throw new LegacyDirectory();
  if (r.status === 401) throw new Locked();
  if (r.status === 403)
    throw new InvalidCode("That code didn’t match. Check all four groups.");
  if (r.status === 429)
    throw new InvalidCode("Too many attempts. Wait 10 minutes and try again.");
  if (r.status === 404 || r.status === 405)
    throw new InvalidCode(
      "Admin sign-in is unavailable on this deployment. Try again after the service is restored.",
    );
  if (r.status === 503)
    throw new InvalidCode(
      "Admin access is not configured for this environment.",
    );
  if (r.status === 409) throw new ConvexError(String((await r.json()).message));
  if (!r.ok)
    throw new InvalidCode(
      "Continua could not verify this request. Try again shortly.",
    );
  return r.json();
}

function CodeForm({
  label,
  submit,
}: {
  label: string;
  submit: (value: string) => Promise<void>;
}) {
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const problem = ownerCodeError(code);
        if (problem) return fail(problem);
        wait(true);
        fail("");
        try {
          await submit(code);
          setCode("");
        } catch (e) {
          fail(
            e instanceof InvalidCode
              ? e.message
              : "Couldn’t connect to admin sign-in. Your code is still here. Try again in a moment.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      <Input
        label="Admin code"
        fieldSize="lg"
        className="admin-code"
        type={visible ? "text" : "password"}
        autoCorrect="off"
        data-private=""
        trailing={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="admin-visibility"
            aria-label={visible ? "Hide admin code" : "Show admin code"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? "Hide" : "Show"}
          </Button>
        }
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="XXXX-XXXX-XXXX-XXXX"
        value={code}
        error={error}
        disabled={busy}
        onChange={(e) => {
          const field = e.currentTarget;
          const { value, caret } = editOwnerCode(
            code,
            field.value,
            field.selectionStart ?? field.value.length,
            (e.nativeEvent as InputEvent).inputType,
          );
          setCode(value);
          if (value !== field.value)
            queueMicrotask(() => {
              if (field.isConnected && field.value === value)
                field.setSelectionRange(caret, caret);
            });
          fail("");
        }}
      />
      <FormAction pending={busy ? "Verifying…" : undefined}>{label}</FormAction>
    </form>
  );
}
function Dashboard({ access, lock }: { access: Session; lock: () => void }) {
  const { session, lifetime } = access;
  const [selected, choose] = useState<string>(),
    [tab, switchTab] = useState<string>(() => adminTab(location.hash));
  const [dir, setDir] = useState<Directory>(),
    [data, setData] = useState<Board>(),
    [error, fail] = useState("");
  const accountCall = useCallback(
    async <T,>(
      op: Operation | "checkInvite" | "directory" | "pdfUploadHealth",
      args?: unknown,
      code?: string,
    ) => {
      try {
        return await request<T>(op, session, args, code);
      } catch (e) {
        if (e instanceof Locked) lock();
        throw e;
      }
    },
    [session, lock],
  );
  const loadPdfStatus = useCallback(
    () => accountCall<PdfSnapshot>("pdfUploadHealth"),
    [accountCall],
  );
  const checkInvite = useCallback(
    async (email: string) => {
      try {
        return await accountCall<InviteCheck>("checkInvite", { email });
      } catch (e) {
        if (!(e instanceof LegacyDirectory)) throw e;
        const [directory, accounts] = await Promise.all([
          accountCall<Directory>("directory"),
          accountCall<FunctionReturnType<typeof internal.accountSearch.page>>(
            "searchAccounts",
            { text: email, cursor: null },
          ),
        ]);
        return directoryInviteCheck(
          email,
          directory.rows,
          accounts,
          Date.now(),
        );
      }
    },
    [accountCall],
  );
  const loadReport = useCallback(
    async (days: number) => {
      try {
        return await request<Report>("metrics", session, { days });
      } catch (e) {
        if (e instanceof Locked) lock();
        throw e;
      }
    },
    [session, lock],
  );
  const generation = useRef(0);
  const load = useCallback(async () => {
    const id = ++generation.current;
    try {
      const directory = await request<Directory>("directory", session);
      const program = currentProgram(directory, selected);
      const board = program
        ? await request<Board>("board", session, { programId: program.id })
        : undefined;
      if (id !== generation.current) return;
      setDir((old) =>
        JSON.stringify(old) === JSON.stringify(directory) ? old : directory,
      );
      setData((old) =>
        JSON.stringify(old) === JSON.stringify(board) ? old : board,
      );
      fail("");
      return directory;
    } catch (e) {
      if (id === generation.current) {
        if (e instanceof Locked) lock();
        else fail("Couldn’t refresh the dashboard.");
      }
    }
  }, [session, selected, lock]);
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    return () => {
      ++generation.current;
      window.clearInterval(timer);
    };
  }, [load]);
  useEffect(() => {
    const start = Date.now();
    let expires = start + lifetime,
      extended = start,
      pending = false,
      disposed = false;
    let timer = window.setTimeout(lock, lifetime);
    const check = () => {
      if (Date.now() >= expires) lock();
    };
    const activity = async (event: Event) => {
      const now = Date.now();
      if (now >= expires) return lock();
      if (
        !event.isTrusted ||
        document.hidden ||
        pending ||
        now - extended < 60_000
      )
        return;
      pending = true;
      try {
        const renewal = await request<{ lifetime: number }>("extend", session);
        if (disposed) return;
        extended = now;
        expires = Math.min(start + 8 * lifetime, now + renewal.lifetime);
        window.clearTimeout(timer);
        timer = window.setTimeout(lock, Math.max(0, expires - Date.now()));
      } catch (e) {
        if (!disposed && e instanceof Locked) lock();
        else extended = now - 45_000;
      } finally {
        pending = false;
      }
    };
    const events = ["pointerdown", "keydown", "wheel", "touchstart"];
    for (const event of events)
      window.addEventListener(event, activity, {
        passive: true,
        capture: true,
      });
    window.addEventListener("pagehide", lock);
    document.addEventListener("visibilitychange", check);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      for (const event of events)
        window.removeEventListener(event, activity, true);
      window.removeEventListener("pagehide", lock);
      document.removeEventListener("visibilitychange", check);
    };
  }, [lock, lifetime, session]);
  async function write<T = unknown>(task: Task, args: unknown): Promise<T> {
    try {
      const result = await request<T>(task, session, args);
      void load();
      return result;
    } catch (e) {
      if (e instanceof Locked) lock();
      throw e;
    }
  }
  async function sessionRead<T>(
    op:
      | "infoSessions"
      | "sessionRoster"
      | "sessionExport"
      | "sessionExportStarted"
      | "brandKit"
      | "saveBrandKit"
      | "sessionExportHistory"
      | "findSessionCode"
      | "sessionAnalytics"
      | "sessionConversion"
      | "confirmAttendance",
    args: unknown,
  ) {
    try {
      return await request<T>(op, session, args);
    } catch (e) {
      if (e instanceof Locked) lock();
      throw e;
    }
  }
  const program = currentProgram(dir, selected);
  const programId = program?.id;
  // Program sessions always use the same host, regardless of the pathway
  // previously selected in the rules or cohort editor.
  const sessionProgramId = dir?.programs
    .filter(
      (p) =>
        p.institutionId === program?.institutionId &&
        p.department === program?.department,
    )
    .sort(
      (a, b) =>
        Number(b.code === "adn") - Number(a.code === "adn") ||
        a.code.localeCompare(b.code),
    )[0]?.id;
  const loading =
    !dir ||
    !!(
      program &&
      (!data || data.me !== "owner" || data.programId !== programId)
    );
  if (loading && !error && !data) return <SessionPending />;
  const tools = (
    <>
      {error && (
        <Button size="sm" variant="secondary" onClick={() => void load()}>
          Retry refresh
        </Button>
      )}
      <Button
        size="sm"
        variant="secondary"
        onClick={() => location.assign("/student/home")}
      >
        Student portal
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          lock();
          void request("lock", session).catch(() => {});
        }}
      >
        Lock dashboard
      </Button>
    </>
  );
  return (
    <>
      {!loading && error && (
        <p role="alert" className="p-3 text-center">
          {error}
        </p>
      )}
      {loading || !dir ? (
        <OwnerLoading tab={tab} tools={tools} error={error} />
      ) : !program || !programId || !data ? (
        <main className="sw-page">
          <h1>Set up your first program</h1>
          <Button
            onClick={() =>
              void write("setupPilot", {}).catch(() =>
                fail("Program setup was not completed."),
              )
            }
          >
            Set up LBCC Nursing
          </Button>
          <div className="sw-top">{tools}</div>
        </main>
      ) : (
        <Workspace
          data={data}
          startTab={tab}
          pdfHealth={loadPdfStatus}
          providerCleanup={(receipt) => (
            <ProviderCleanup call={accountCall} receipt={receipt} />
          )}
          accounts={(openCleanup) => (
            <Accounts
              openCleanup={openCleanup}
              call={accountCall}
              missingLinks={dir.missingStaffLinks}
              canListTesters={dir.testerFilterAvailable}
            />
          )}
          reports={
            dir.metricsAvailable
              ? { load: loadReport, save: (rate) => write("saveRate", rate) }
              : undefined
          }
          rememberTab={switchTab}
          ownerName="Continua admin"
          school={program.school}
          tools={tools}
          rows={[]}
          choose={choose}
          programs={dir.programs.map((p) => ({
            value: p.id,
            label: p.name,
            school: p.school,
            institutionId: p.institutionId,
            department: p.department,
          }))}
          directory={{
            ...dir,
            checkInvite,
            invite: (a) => write("invite", a),
            cancel: (id) => write<boolean>("cancel", { id }),
            refresh: load,
            manage: (a) =>
              saveAccess(a, dir, load, async (change) => {
                try {
                  await request("manage", session, change);
                } catch (e) {
                  if (e instanceof Locked) lock();
                  throw e;
                }
              }),
          }}
          sessions={{
            schoolCode: program?.schoolCode,
            kit: {
              read: () =>
                sessionRead("brandKit", {
                  institutionId: program.institutionId,
                }),
              save: (change) =>
                sessionRead("saveBrandKit", {
                  ...change,
                  institutionId: program.institutionId,
                }),
            },
            exportRoster: (sessionId) =>
              sessionRead("sessionExport", {
                programId: sessionProgramId,
                sessionId,
              }),
            confirmExport: (sessionId, exportId) =>
              sessionRead("sessionExportStarted", {
                programId: sessionProgramId,
                sessionId,
                exportId,
              }),
            exportHistory: (sessionId, cursor) =>
              sessionRead("sessionExportHistory", {
                programId: sessionProgramId,
                sessionId,
                cursor,
              }),
            list: () =>
              sessionRead("infoSessions", { programId: sessionProgramId }),
            save: (args) =>
              write("saveSession", { ...args, programId: sessionProgramId }),
            change: (args) =>
              write("changeSession", { ...args, programId: sessionProgramId }),
            verify: (code) => sessionRead("findSessionCode", { code }),
            roster: (sessionId) =>
              sessionRead("sessionRoster", {
                programId: sessionProgramId,
                sessionId,
              }),
            analytics: (days) =>
              sessionRead("sessionAnalytics", {
                programId: sessionProgramId,
                days,
              }),
            conversion: (sessionId) =>
              sessionRead("sessionConversion", {
                programId: sessionProgramId,
                sessionId,
              }),
            begin: (args) =>
              write("beginAttendance", {
                ...args,
                programId: sessionProgramId,
              }),
            confirm: ({ input, ...args }) =>
              sessionRead("confirmAttendance", {
                ...args,
                input: { ...input, programId: sessionProgramId },
              }),
          }}
          commands={{
            saveRules: (a) => write("saveRules", { ...a, programId }),
            saveCohort: (a) => write("saveCohort", { ...a, programId }),
            confirmRules: (revision) =>
              write("confirmRules", { revision, programId }),
          }}
        />
      )}
    </>
  );
}
function OwnerPortal() {
  const [access, setAccess] = useState<Session>();
  const lock = useCallback(() => setAccess(undefined), []);
  if (access) return <Dashboard access={access} lock={lock} />;
  return (
    <AccessFrame
      intent="sign-in"
      notice={localStudent ? <span>Development</span> : undefined}
    >
      <div className="access-form admin-signin">
        <FormSurface footer="The dashboard locks after an hour of inactivity or when you refresh the page.">
          <FormIntro title="Admin dashboard">
            Enter your 16-character admin code. We’ll add the dashes as you
            type.
          </FormIntro>
          <CodeForm
            label="Unlock dashboard"
            submit={async (code) =>
              setAccess(
                await request<Session>("open", undefined, undefined, code),
              )
            }
          />
        </FormSurface>
      </div>
    </AccessFrame>
  );
}
document.title = "Admin dashboard | Continua";
createRoot(document.getElementById("root")!).render(<OwnerPortal />);
