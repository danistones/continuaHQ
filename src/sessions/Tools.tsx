import { GridPending } from "../auth/SessionPending";
import { useEffect, useRef, useState } from "react";
import { ConvexError } from "convex/values";
import { Button, Dialog, Badge, Input, Select, Icon, formatDay } from "../ui";
import { cleanCode, displayCode, sessionName } from "../../convex/sessionModel";
import {
  formatLegalName,
  formatPhoneInput,
  displayPhone,
} from "../../convex/setup";
import { checkInLink, clock, sessionDate } from "./shared";
import { drawFlyer, flyerPdf, paper, wallTime, type Flyer } from "./flyers";
import { Conversion } from "./Conversion";
import type { Row, SessionActions, ManualInput, Challenge } from "./Admin";

type Person = Awaited<ReturnType<SessionActions["roster"]>>[number];
type Match = NonNullable<Awaited<ReturnType<SessionActions["verify"]>>>;
const errorText = (e: unknown) =>
  e instanceof ConvexError
    ? String(e.data)
    : "Couldn’t reach the session service. Try again.";
type Close = { close: () => void };
type Scope = { row: Row; actions: SessionActions };

export function flyerLink(token: string | null, sample: boolean) {
  return token
    ? sample
      ? "Continua synthetic flyer " + token
      : checkInLink(token)
    : undefined;
}

export function FlyerCard({ flyer }: { flyer: Flyer }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const draw = () => {
      const c = canvas.current?.getContext("2d");
      if (active && c) drawFlyer(c, flyer);
    };
    draw();
    void document.fonts?.ready.then(draw);
    return () => {
      active = false;
    };
  }, [flyer]);
  return (
    <canvas
      className="is-flyer"
      ref={canvas}
      width={paper.width}
      height={paper.height}
      aria-label={
        "Flyer preview for " + sessionName(flyer.details.name, flyer.program)
      }
      role="img"
    />
  );
}

export function PrintFlyers({ flyer, close }: Close & { flyer: Flyer }) {
  const [qty, setQty] = useState("2"),
    [pending, wait] = useState(false),
    [error, fail] = useState("");
  const count = Number(qty),
    valid = Number.isInteger(count) && count > 0 && count <= 1000;
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  async function download() {
    if (!valid || !flyer.href || pending) return;
    wait(true);
    fail("");
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = paper.width;
      canvas.height = paper.height;
      drawFlyer(canvas.getContext("2d")!, flyer);
      const jpeg = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(Error())),
          "image/jpeg",
          0.98,
        ),
      );
      const data = flyerPdf(new Uint8Array(await jpeg.arrayBuffer()), count);
      const url = URL.createObjectURL(
        new Blob([data], { type: "application/pdf" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download =
        "Continua-" + flyer.details.date + "-" + count + "-flyers.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      fail("Couldn’t build the PDF. Try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      open
      className="sw-modal is-dialog is-print"
      title="Print flyers"
      description="Two half-page flyers per A4 sheet. Cut along the dotted line."
      onOpenChange={(o) => {
        if (!o) close();
      }}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Done
          </Button>
          <Button disabled={!valid || pending} onClick={download}>
            {pending ? "Preparing…" : "Download PDF"}
          </Button>
        </>
      }
    >
      <div className="is-fields">
        <FlyerCard flyer={flyer} />
        <Input
          label="Number of flyers"
          type="number"
          min={1}
          max={1000}
          step={1}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          hint={
            valid
              ? Math.ceil(count / 2) +
                " A4 " +
                (count <= 2 ? "sheet" : "sheets") +
                (count % 2 ? " · Last half left blank" : "")
              : "Enter 1 to 1,000 flyers."
          }
        />
        {flyer.sample ? (
          <p>Sample only. This QR contains sample text.</p>
        ) : local ? (
          <p>
            Local preview only. The QR opens on this computer. Print the live
            version for students after publication.
          </p>
        ) : null}
        {error && <p role="alert">{error}</p>}
      </div>
    </Dialog>
  );
}

function Identity({ person: p }: { person: Person }) {
  return (
    <div className="is-person" data-private="">
      <strong>{p.name}</strong>
      <span>{p.email}</span>
      <span>{p.phone}</span>
      <small>{[p.ref, p.source].filter(Boolean).join(" · ")}</small>
    </div>
  );
}
function Visit({ event: e }: { event: Match["event"] }) {
  return (
    <div className="is-visit">
      <b>{e.title}</b>
      <span>
        {e.school} · {e.pathway}
      </span>
      <span>
        {[formatDay(e.date), e.start && wallTime(e.start) + " PT", e.format]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </div>
  );
}
export function Verify({
  actions,
  close,
}: Close & { actions: SessionActions }) {
  const [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [result, setResult] = useState<Match>();
  return (
    <Dialog
      open
      className="sw-modal is-dialog"
      title="Verify attendance"
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <form
        className="is-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          fail("");
          setResult(undefined);
          try {
            const match = await actions.verify(cleanCode(code));
            if (match) setResult(match);
            else
              fail(
                "No matching code in this database. Check the code and whether it came from development or production.",
              );
          } catch (err) {
            fail(errorText(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Input
          label="Student confirmation code"
          placeholder="XXXX-XXXX-XXXX"
          autoComplete="off"
          spellCheck={false}
          data-private=""
          value={code}
          readOnly={busy}
          maxLength={40}
          onChange={(e) => {
            setCode(displayCode(e.target.value));
            fail("");
            setResult(undefined);
          }}
        />
        <Button
          type="submit"
          disabled={busy || !/^[A-F0-9]{12}$/.test(cleanCode(code))}
        >
          {busy ? "Checking…" : "Verify code"}
        </Button>
        {error && <p role="alert">{error}</p>}
        {result && <History result={result} />}
      </form>
    </Dialog>
  );
}

function History({ result }: { result: Match }) {
  const [index, select] = useState(0);
  const visits = [result.event, ...result.others].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.start ?? "").localeCompare(a.start ?? "") ||
      b.at - a.at,
  );
  const current = visits[index];
  const matched = visits.indexOf(result.event);
  return (
    <div data-private="" className="is-result" aria-live="polite">
      <div className="is-history-head">
        <Badge tone="positive">Attendance confirmed</Badge>
        {visits.length > 1 && (
          <div className="is-history-nav">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label="Newer session"
              disabled={index === 0}
              onClick={() => select(index - 1)}
            >
              <span style={{ transform: "rotate(180deg)" }}>
                <Icon name="chevron-right" size={18} />
              </span>
            </Button>
            <span>
              {index + 1} of {visits.length}
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label="Older session"
              disabled={index === visits.length - 1}
              onClick={() => select(index + 1)}
            >
              <Icon name="chevron-right" size={18} />
            </Button>
          </div>
        )}
      </div>
      <Identity person={{ ...result.person, source: current.source }} />
      <Visit event={current} />
      {visits.length > 1 && (
        <div className="is-visit-code">
          <code>{current.code}</code>
          {index === 0 && <Badge tone="accent">Latest</Badge>}
          {index === matched ? (
            <Badge tone="positive">Code match</Badge>
          ) : (
            <button type="button" onClick={() => select(matched)}>
              View code match
            </button>
          )}
        </div>
      )}
      <small>
        Recorded {sessionDate(current.at)} at {clock(current.at)} PT
      </small>
    </div>
  );
}

export function Roster({
  actions,
  row,
  refresh,
  region,
}: { refresh: number; region: string } & Scope) {
  const [students, setStudents] = useState<Person[]>(),
    [error, fail] = useState(""),
    [retry, load] = useState(0);
  const [counts, setCounts] =
    useState<Awaited<ReturnType<SessionActions["conversion"]>>>();
  const [reportFailed, failed] = useState(false);
  const convert = useRef(actions.conversion);
  convert.current = actions.conversion;
  const fetchRoster = useRef(actions.roster);
  fetchRoster.current = actions.roster;
  useEffect(() => {
    let live = true;
    fail("");
    convert
      .current(row.id)
      .then((c) => {
        if (live) {
          setCounts(c);
          failed(false);
        }
      })
      .catch(() => {
        if (live) {
          setCounts(undefined);
          failed(true);
        }
      });
    fetchRoster
      .current(row.id)
      .then((list) => {
        if (live) setStudents(list);
      })
      .catch((e) => {
        if (live) fail(errorText(e));
      });
    return () => {
      live = false;
    };
  }, [row, refresh, retry]);
  if (!students && !error && !counts && !reportFailed)
    return (
      <div id={region} className="is-roster">
        <GridPending label="Loading session attendance and outcomes" />
      </div>
    );
  return (
    <div id={region} className="is-roster" data-private="">
      <div className="is-roster-head">
        <b>Session conversion</b>
      </div>
      {counts ? (
        <Conversion counts={counts} />
      ) : reportFailed ? (
        <p role="alert">
          Couldn’t load application outcomes.{" "}
          <button type="button" onClick={() => load((n) => n + 1)}>
            Retry
          </button>
        </p>
      ) : (
        <GridPending label="Loading outcomes" />
      )}
      <div className="is-roster-head">
        <b>Attendance</b>
      </div>
      {error ? (
        <p role="alert">
          {error}{" "}
          <Button size="sm" onClick={() => load((x) => x + 1)}>
            Retry
          </Button>
        </p>
      ) : !students ? (
        <GridPending label="Loading attendance" />
      ) : !students.length ? (
        <p>No attendance recorded yet.</p>
      ) : (
        <div className="is-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Confirmation</th>
                <th>Recorded</th>
              </tr>
            </thead>
            <tbody>
              {students.map((p) => (
                <tr key={p.code}>
                  <td>
                    <b>{p.name}</b>
                    {(p.ref || p.source === "Pending verification") && (
                      <small>{p.ref || p.source}</small>
                    )}
                  </td>
                  <td>{p.email}</td>
                  <td>{p.phone || "—"}</td>
                  <td>
                    <code>{p.code}</code>
                  </td>
                  <td>
                    {row.details.date !==
                    new Date(p.at).toLocaleDateString("sv-SE", {
                      timeZone: "America/Los_Angeles",
                    })
                      ? formatDay(p.at) + " · "
                      : ""}
                    {clock(p.at)} PT
                    <small>
                      {p.source === "Pending verification"
                        ? "Manual"
                        : p.source}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function Manual({
  rows,
  actions,
  close,
  refresh,
  name,
}: Close & {
  rows: Row[];
  actions: SessionActions;
  refresh: (id: string) => void;
  name: string;
}) {
  const [email, setEmail] = useState(""),
    [firstName, setFirst] = useState(""),
    [lastName, setLast] = useState(""),
    [phone, setPhone] = useState("");
  const [pending, wait] = useState(false),
    [error, fail] = useState(""),
    [result, show] = useState<Awaited<ReturnType<SessionActions["confirm"]>>>();
  const [challenge, receive] = useState<{
      request: Challenge;
      input: ManualInput;
      description: string;
    }>(),
    [otp, type] = useState("");
  const paths = Array.from(
    new Map(rows.flatMap((r) => r.paths).map((p) => [p.id, p])).values(),
  );
  const [path, choose] = useState<string>(paths[0]?.id ?? "");
  const sessions = rows.filter((r) => r.paths.some((p) => p.id === path));
  const [sessionId, setSession] = useState<string>(sessions[0]?.id ?? "");
  useEffect(() => {
    if (!path && paths[0]) {
      choose(paths[0].id);
      setSession(rows[0].id);
    }
  }, [path, paths, rows]);
  const row = sessions.find((r) => r.id === sessionId);
  const label = (r: Row) =>
    formatDay(r.details.date) +
    " · " +
    clock(r.startsAt) +
    " PT · " +
    (r.details.name && r.details.name !== name
      ? r.details.name
      : r.details.place);
  const [resendAt, setResendAt] = useState(0),
    [seconds, left] = useState(0);
  useEffect(() => {
    if (!resendAt || result) return;
    const update = () =>
      left(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [resendAt, result]);
  async function begin(input: ManualInput, description: string) {
    if (pending) return;
    wait(true);
    fail("");
    try {
      const request = await actions.begin(input);
      receive({ input, request, description });
      type("");
      setResendAt(Date.now() + (actions.preview ? 0 : 60000));
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      open
      className="sw-modal is-dialog"
      title={
        result
          ? result.duplicate
            ? "Already recorded"
            : "Attendance recorded"
          : challenge
            ? "Verify student email"
            : "Add a student"
      }
      onOpenChange={(o) => {
        if (!o && !pending) close();
      }}
    >
      {result?.person ? (
        <div className="is-fields" data-private="">
          <Identity person={result.person} />
          <p>{challenge?.description}</p>
          <div className="is-code">
            <small>Student confirmation code</small>
            <strong>{result.person.code}</strong>
          </div>
          <Button onClick={close}>Done</Button>
        </div>
      ) : challenge ? (
        <form
          className="is-fields"
          data-private=""
          onSubmit={async (e) => {
            e.preventDefault();
            if (pending || otp.length !== 6) return;
            wait(true);
            fail("");
            try {
              const {
                input,
                request: { id, nonce },
              } = challenge;
              const saved = await actions.confirm({ input, id, nonce, otp });
              if (!saved.person)
                throw new ConvexError("The student profile is unavailable.");
              type("");
              show(saved);
              refresh(input.sessionId);
            } catch (e) {
              fail(errorText(e));
              type("");
            } finally {
              wait(false);
            }
          }}
        >
          <div>
            <b>{challenge.input.email}</b>
            <p>{challenge.description}</p>
          </div>
          <p>
            {actions.preview
              ? "Use 123456 in this sample. No email was sent."
              : challenge.request.test
                ? "A six-digit code was sent to the development test inbox. It expires in 10 minutes."
                : "Enter the six-digit attendance code sent to the student. It expires in 10 minutes."}
          </p>
          <Input
            autoFocus
            label="Email verification code"
            value={otp}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            required
            readOnly={pending}
            onChange={(e) => {
              type(e.currentTarget.value.replace(/\D/g, "").slice(0, 6));
              fail("");
            }}
          />
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={pending || otp.length !== 6}>
            {pending ? "Verifying…" : "Confirm attendance"}
          </Button>
          <div className="is-actions">
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => {
                receive(undefined);
                fail("");
                type("");
              }}
            >
              Edit details
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={pending || seconds > 0}
              onClick={() => void begin(challenge.input, challenge.description)}
            >
              {seconds ? "Resend in " + seconds + "s" : "Resend code"}
            </Button>
          </div>
        </form>
      ) : !paths.length ? (
        <p>
          There are no activated sessions that have started for this program.
        </p>
      ) : (
        <form
          className="is-fields"
          autoComplete="off"
          data-private=""
          onSubmit={(e) => {
            e.preventDefault();
            if (!row || pending || !path) return;
            void begin(
              {
                sessionId: row.id,
                revision: row.revision,
                interestProgramId: path,
                email: email.trim().toLowerCase(),
                firstName: formatLegalName(firstName),
                lastName: formatLegalName(lastName),
                phone: displayPhone(phone),
              },
              paths.find((p) => p.id === path)?.name + " · " + label(row),
            );
          }}
        >
          <div>
            <span>Program</span>
            <Select
              ariaLabel="Student program"
              disabled={pending}
              value={path}
              options={paths.map((p) => ({
                value: p.id,
                label: name + " · " + p.name,
              }))}
              onValueChange={(v) => {
                choose(v);
                setSession(
                  rows.find((r) => r.paths.some((p) => p.id === v))?.id ?? "",
                );
                fail("");
              }}
            />
          </div>
          <div>
            <span>Session date</span>
            <Select
              ariaLabel="Session date"
              disabled={pending}
              value={sessionId}
              options={sessions.map((r) => ({ value: r.id, label: label(r) }))}
              onValueChange={(v) => {
                setSession(v);
                fail("");
              }}
            />
          </div>
          <Input
            label="Student email"
            type="email"
            required
            readOnly={pending}
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmail(email.trim().toLowerCase())}
            placeholder={actions.preview ? "student@example.test" : undefined}
            hint={
              !actions.preview &&
              ["localhost", "127.0.0.1"].includes(location.hostname)
                ? "Use the test inbox or an address ending in +clerk_test@example.com. Codes go to the test inbox."
                : undefined
            }
          />
          <div className="is-pair">
            <Input
              label="Legal first name"
              value={firstName}
              maxLength={160}
              readOnly={pending}
              onChange={(e) => setFirst(e.target.value)}
              onBlur={() => setFirst(formatLegalName(firstName))}
            />
            <Input
              label="Legal last name"
              value={lastName}
              maxLength={160}
              readOnly={pending}
              onChange={(e) => setLast(e.target.value)}
              onBlur={() => setLast(formatLegalName(lastName))}
            />
          </div>
          <Input
            label="Phone number"
            type="tel"
            value={phone}
            readOnly={pending}
            maxLength={32}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            onBlur={() => setPhone(displayPhone(phone))}
          />
          <p>
            Existing students only need their email. Confirm the student’s email
            code to save attendance.
          </p>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={pending || !row}>
            {pending ? "Preparing…" : "Record attendance"}
          </Button>
        </form>
      )}
    </Dialog>
  );
}
