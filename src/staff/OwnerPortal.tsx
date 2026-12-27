import { editOwnerCode, ownerCodeError } from "./ownerCode";
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { internal } from "../../convex/_generated/api";
import { Button, Dialog, Input } from "../ui";
import { FormSurface, FormIntro, FormAction } from "../patterns/Form";
import { AccessFrame } from "../auth/AccessFrame";
import { localStudent } from "../authTarget";
import type { Report } from "./Overview";
import { OwnerLoading, Workspace } from "./Workspace";
import type { Board } from "./model";
import "../app.css";

type Directory = FunctionReturnType<typeof internal.admin.directory> & {
  metricsAvailable?: boolean;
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
const tasks = {
  saveRate: "Save Reducto rate",
  invite: "Send invitation",
  cancel: "Revoke invitation",
  manage: "Change staff access",
  setupPilot: "Set up Nursing",
  saveRules: "Save rule draft",
  confirmRules: "Publish program rules",
  saveCohort: "Save cohort",
  saveSession: "Save information session",
  changeSession: "Confirm session change",
};
type Task = keyof typeof tasks;
const endpoint = localStudent
  ? "https://abundant-crocodile-963.convex.site/owner"
  : "https://kindred-shark-107.convex.site/owner";
class Locked extends Error {}
class InvalidCode extends Error {}
async function request<T>(
  op:
    | Task
    | "infoSessions"
    | "verifyCheckIn"
    | "metrics"
    | "open"
    | "lock"
    | "board"
    | "directory",
  session?: string,
  args?: unknown,
  code?: string,
): Promise<T> {
  const r = await fetch(endpoint, {
    method: "POST",
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal:
      op === "metrics" ||
      op === "infoSessions" ||
      op === "verifyCheckIn" ||
      op === "directory" ||
      op === "board"
        ? AbortSignal.timeout(20000)
        : undefined,
    body: JSON.stringify({ op, session, args, code }),
  });
  if (r.status === 401) throw new Locked();
  if (r.status === 403)
    throw new InvalidCode("That code didn’t match. Check all four groups.");
  if (r.status === 429)
    throw new InvalidCode("Too many attempts. Wait 10 minutes and try again.");
  if (r.status === 404 || r.status === 405)
    throw new InvalidCode(
      "Owner sign-in is unavailable on this deployment. Try again after the service is restored.",
    );
  if (r.status === 503)
    throw new InvalidCode(
      "Owner access is not configured for this environment.",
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
  cancel,
}: {
  label: string;
  submit: (value: string) => Promise<void>;
  cancel?: () => void;
}) {
  const [visible, setVisible] = useState(true);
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
              : "Couldn’t connect to owner sign-in. Your code is still here. Try again in a moment.",
          );
        } finally {
          wait(false);
        }
      }}
    >
      <Input
        label="Owner code"
        fieldSize="lg"
        className="owner-code"
        type={visible ? "text" : "password"}
        autoCorrect="off"
        data-private=""
        trailing={
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="owner-visibility"
            aria-label={visible ? "Hide owner code" : "Show owner code"}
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
      {cancel && (
        <Button type="button" variant="ghost" disabled={busy} onClick={cancel}>
          Cancel
        </Button>
      )}
    </form>
  );
}
type Challenge = {
  task: Task;
  args: unknown;
  resolve: (data: unknown) => void;
  reject: (err: unknown) => void;
};

function Dashboard({ access, lock }: { access: Session; lock: () => void }) {
  const { session, lifetime } = access;
  const [selected, choose] = useState<string>(),
    [tab, switchTab] = useState("Overview");
  const [dir, setDir] = useState<Directory>(),
    [data, setData] = useState<Board>(),
    [error, fail] = useState("");
  const [challenge, ask] = useState<Challenge>(),
    [sending, wait] = useState(false);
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
    const expires = Date.now() + lifetime;
    function check() {
      if (Date.now() >= expires) lock();
    }
    const timer = window.setTimeout(lock, lifetime);
    window.addEventListener("pagehide", lock);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", lock);
      document.removeEventListener("visibilitychange", check);
    };
  }, [lock, lifetime]);
  function write<T = unknown>(task: Task, args: unknown) {
    return new Promise<T>((resolve, reject) => {
      if (challenge)
        return reject(new ConvexError("Finish the open confirmation first."));
      ask({ task, args, resolve: (value) => resolve(value as T), reject });
    });
  }
  async function sessionRead<T>(
    op: "infoSessions" | "verifyCheckIn",
    args: unknown,
  ) {
    try {
      return await request<T>(op, session, args);
    } catch (e) {
      if (e instanceof Locked) lock();
      throw e;
    }
  }
  const cancel = () => {
    if (!sending) {
      challenge?.reject(new ConvexError("Cancelled. No changes were made."));
      ask(undefined);
    }
  };
  const confirm = async (code: string) => {
    if (!challenge || sending) return;
    wait(true);
    try {
      const result = await request(
        challenge.task,
        session,
        challenge.args,
        code,
      );
      challenge.resolve(result);
      ask(undefined);
      void load();
    } catch (e) {
      if (e instanceof InvalidCode) throw e;
      challenge.reject(e);
      ask(undefined);
      if (e instanceof Locked) lock();
    } finally {
      wait(false);
    }
  };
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
          reports={
            dir.metricsAvailable
              ? { load: loadReport, save: (rate) => write("saveRate", rate) }
              : undefined
          }
          rememberTab={switchTab}
          ownerName="Continua owner"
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
            invite: (a) => write("invite", a),
            cancel: (id) => write<boolean>("cancel", { id }),
            manage: (a) => write("manage", a),
          }}
          sessions={{
            list: () =>
              sessionRead("infoSessions", { programId: sessionProgramId }),
            save: (args) =>
              write("saveSession", { ...args, programId: sessionProgramId }),
            change: (args) =>
              write("changeSession", { ...args, programId: sessionProgramId }),
            verify: (sessionId, code) =>
              sessionRead("verifyCheckIn", {
                programId: sessionProgramId,
                sessionId,
                code,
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
      {challenge && (
        <Dialog
          open
          title={tasks[challenge.task]}
          description="Enter your owner code again to confirm this action."
          onOpenChange={(o) => {
            if (!o) cancel();
          }}
        >
          <CodeForm
            label={tasks[challenge.task]}
            submit={confirm}
            cancel={cancel}
          />
        </Dialog>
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
      <div className="access-form">
        <FormSurface footer="The dashboard locks after 20 minutes or when you refresh the page.">
          <FormIntro title="Owner dashboard">
            Enter your 16-character owner code. We’ll add the dashes as you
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
document.title = "Owner dashboard | Continua";
createRoot(document.getElementById("root")!).render(<OwnerPortal />);
