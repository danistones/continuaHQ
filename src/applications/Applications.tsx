import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { selectedPlans } from "../../convex/intake";
import { steps } from "../../convex/poolModel";
import { emptyForm, type Packet } from "../../convex/applicationModel";
import {
  Button,
  Panel,
  Badge,
  Select,
  Input,
  Dialog,
  Checkbox,
  Icon,
  Skeleton,
  formatDay,
} from "../ui";
import "./applications.css";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type List = FunctionReturnType<typeof api.applications.list>;
type Term = List["terms"][number];
type Review = NonNullable<FunctionReturnType<typeof api.applications.review>>;
type ReceiptId = Id<"applicationProgress">;
type Links = {
  open: (
    page: "pathways" | "documents" | "personal-information" | "record",
  ) => void;
};
type Modal = { receipt: ReceiptId } | { term: Term };
function errorText(e: unknown) {
  return e instanceof ConvexError && typeof e.data === "string"
    ? e.data
    : "Unable to save. Check your connection and try again.";
}
const sentOn = (t: number, zone: string) =>
  new Date(t).toLocaleString("en-US", {
    timeZone: zone,
    dateStyle: "medium",
    timeStyle: "short",
  });
const dates = (term: { opens: string; closes: string }) =>
  formatDay(term.opens) + " – " + formatDay(term.closes);

export default function Applications({
  profile,
  open,
}: Links & { profile: Profile }) {
  const list = useQuery(api.applications.list, {});
  const plans = selectedPlans(profile.draft, profile.programRules);
  const [modal, setModal] = useState<Modal | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = useMutation(api.applications.save);
  const close = () => setModal(null);
  async function start(term: Term) {
    setBusy(true);
    setError("");
    try {
      if (term.step === null)
        await save({
          cohortId: term.cohortId,
          step: 0,
          form: emptyForm,
          revision: 0,
        });
      setModal({ term });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel
      title="Applications"
      action={
        <Button size="sm" variant="ghost" onClick={() => open("pathways")}>
          Edit pathways
        </Button>
      }
    >
      {!list ? (
        <Skeleton rows={2} />
      ) : (
        <div className="apply-list">
          {list.submitted.map((r) => (
            <div className="apply-line" key={r.progressId}>
              <div>
                <b>
                  {r.college} · {r.program}
                </b>
                <div>
                  {r.cohort} · Submitted {sentOn(r.signedAt, r.zone)}
                </div>
                {r.request && <p role="status">{r.request}</p>}
              </div>
              <Badge tone={statusTone(r.status)}>{r.status}</Badge>
              <Button
                variant="secondary"
                onClick={() => setModal({ receipt: r.progressId })}
              >
                View receipt
              </Button>
            </div>
          ))}
          {plans.map((plan) => {
            const terms = list.terms.filter((t) => t.pathway === plan.id);
            const term =
              terms.find((t) => t.cohortId === selected[plan.id]) ??
              terms.find((t) => t.name === plan.cohort) ??
              terms.find((t) => t.step !== null) ??
              terms[0];
            if (!term && list.submitted.some((r) => r.pathway === plan.id))
              return null;
            return (
              <div className="apply-line" key={plan.id}>
                <div>
                  <b>
                    {plan.college} · {plan.name}
                  </b>
                  {term ? (
                    <div>
                      {terms.length === 1 && <>{term.name} · </>}
                      {dates(term)}
                    </div>
                  ) : (
                    <div>No published application window in Continua yet.</div>
                  )}
                  {term && term.step !== null && (
                    <small>
                      Draft saved · {steps[Math.max(0, term.step - 1)]}
                    </small>
                  )}
                </div>
                {term && (
                  <>
                    {terms.length > 1 && (
                      <Select
                        ariaLabel={
                          "Application cohort for " +
                          plan.name +
                          " at " +
                          plan.college
                        }
                        value={term.cohortId}
                        options={terms.map((t) => ({
                          value: t.cohortId,
                          label: t.name + (t.step !== null ? " · Draft" : ""),
                        }))}
                        onValueChange={(id) =>
                          setSelected({ ...selected, [plan.id]: id })
                        }
                      />
                    )}
                    <Badge
                      tone={term.period === "Open" ? "positive" : "neutral"}
                    >
                      {term.period}
                    </Badge>
                    {term.period !== "Closed" && (
                      <Button
                        disabled={busy}
                        onClick={() => void start(term)}
                        trailing={<Icon name="chevron-right" size={16} />}
                      >
                        {term.step !== null
                          ? "Resume draft"
                          : term.period === "Open"
                            ? "Apply"
                            : "Prepare draft"}
                      </Button>
                    )}
                  </>
                )}
              </div>
            );
          })}
          {!plans.length && !list.submitted.length && (
            <p>Choose a college and pathway to see application dates.</p>
          )}
          {list.terms.some((t) => t.period !== "Closed") && (
            <p className="apply-note">
              Use your saved documents. The program can see your draft progress.
              Only the files you review and submit go to admissions.
            </p>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {modal &&
        ("receipt" in modal ? (
          <Receipt progressId={modal.receipt} close={close} />
        ) : (
          <ApplicationDialog
            term={modal.term}
            close={close}
            open={(page) => {
              close();
              open(page);
            }}
            done={(receipt) => setModal({ receipt })}
          />
        ))}
    </Panel>
  );
}

function savePDF(bytes: ArrayBuffer, name: string) {
  const url = URL.createObjectURL(
    new Blob([bytes], { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function statusTone(status: string) {
  if (status === "Needs information" || status === "Waitlisted")
    return "warning";
  if (status === "Rejected") return "negative";
  if (["In review", "Reviewed", "Offer declined"].includes(status))
    return "neutral";
  return "positive";
}
function Instructions({ packet }: { packet: Packet }) {
  return packet.instructionsUrl ? (
    <a
      className="apply-link"
      href={packet.instructionsUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      College application instructions <Icon name="arrow-up-right" size={14} />
    </a>
  ) : null;
}

function Details({ packet }: { packet: Packet }) {
  const { applicant: a, form } = packet;
  return (
    <dl className="apply-contact">
      {Object.entries({
        "Legal name": a.name,
        Email: a.email,
        Phone: a.phone,
        "Mailing address": a.mailing,
        "Student ID": form.studentNumber,
        "Session attended": form.attendedOn && formatDay(form.attendedOn),
      }).map(([label, value]) =>
        value ? (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}
function Classes({ packet }: { packet: Packet }) {
  return (
    <div className="apply-list">
      {packet.conditions.map((r, i) => (
        <div key={i} className="apply-line">
          <div>
            <b>{r.title}</b>
            <div>{r.detail}</div>
          </div>
          <Badge
            tone={
              r.state === "matched"
                ? "positive"
                : r.state === "blocked"
                  ? "negative"
                  : "warning"
            }
          >
            {r.state === "matched"
              ? "Matched"
              : r.state === "blocked"
                ? "Action needed"
                : "College review"}
          </Badge>
        </div>
      ))}
    </div>
  );
}
function Summary({
  receipt = false,
  packet,
  download,
}: {
  packet: Packet;
  receipt?: boolean;
  download: (key: string, name: string) => void;
}) {
  return (
    <>
      {receipt && (
        <div>
          <b>
            {packet.college} · {packet.program}
          </b>
          <p>
            {packet.cohort} · {dates(packet)}
          </p>
        </div>
      )}
      <Instructions packet={packet} />
      <Details packet={packet} />
      {packet.questions.length > 0 && (
        <div>
          <b>Selected criteria</b>
          <p>{packet.questions.join(" · ")}</p>
        </div>
      )}
      <details>
        <summary>Coursework and eligibility checks</summary>
        <Classes packet={packet} />
      </details>
      <div>
        <b>Attachments ({packet.files.length})</b>
        <div className="apply-list">
          {packet.files.map((f) => (
            <div className="apply-line" key={f.key}>
              <div>
                <b>{f.title}</b>
                <div>{f.name}</div>
              </div>
              <Button
                aria-label={"Download " + f.name}
                variant="secondary"
                size="sm"
                onClick={() => download(f.key, f.name)}
              >
                PDF
              </Button>
            </div>
          ))}
        </div>
      </div>
      {packet.score && (
        <p>
          File estimate · {packet.score.documented} of {packet.score.maximum}{" "}
          points. The program confirms the final score.
        </p>
      )}
    </>
  );
}
type Props = Links & {
  term: Term;
  close: () => void;
  done: (id: ReceiptId) => void;
};
function ApplicationDialog(props: Props) {
  const data = useQuery(api.applications.review, {
    cohortId: props.term.cohortId,
  });
  const [busy, setBusy] = useState(false);
  const saveOnClose = useRef<null | (() => void)>(null);
  return (
    <Dialog
      open
      className="apply-dialog"
      title="Program application"
      onOpenChange={(o) => {
        if (!o && !busy) (saveOnClose.current ?? props.close)();
      }}
    >
      {data === undefined ? (
        <Skeleton rows={4} />
      ) : data === null ? (
        <p>Close this window to see the latest status in your profile.</p>
      ) : (
        <Draft
          {...props}
          key={data.revision}
          saveOnClose={saveOnClose}
          data={data}
          busy={busy}
          setBusy={setBusy}
        />
      )}
    </Dialog>
  );
}
function Draft({
  saveOnClose,
  term,
  close,
  open,
  done,
  data,
  busy,
  setBusy,
}: Props & {
  saveOnClose: { current: null | (() => void) };
  data: Review;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const { packet, issues, period } = data;
  const save = useMutation(api.applications.save);
  const submit = useMutation(api.applications.submit);
  const preview = useAction(api.transcripts.preview);
  async function download(key: string, name: string) {
    const source = data.options.find((o) => o.key === key);
    if (!source) return;
    setError("");
    try {
      const bytes = await preview({
        target: source.target,
        uploadedAt: source.uploadedAt,
      });
      savePDF(bytes, name);
    } catch {
      setError("Check the file in Documents and review the latest version.");
    }
  }
  const step = Math.max(1, data.step);
  const allowed = new Set(
    data.options.filter((o) => !o.required).map((o) => o.key),
  );
  const [form, setForm] = useState({
    ...packet.form,
    extras: packet.form.extras.filter((k) => allowed.has(k)),
  });
  const [error, setError] = useState("");
  const [sign, setSign] = useState({
    version: data.version,
    signature: "",
    certify: false,
  });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest(".modal")?.scrollTo({ top: 0 });
  }, [step]);
  const same = sign.version === data.version;
  const signature = same ? sign.signature : "",
    certify = same && sign.certify;
  async function change(
    next: number,
    exit?: Parameters<Links["open"]>[0] | "close",
  ) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      if (next === 5) {
        const id = await submit({
          cohortId: term.cohortId,
          version: data.version,
          signature,
          certify,
        });
        done(id);
      } else {
        await save({
          cohortId: term.cohortId,
          revision: data.revision,
          step: next,
          form,
        });
        if (exit === "close") close();
        else if (exit) open(exit);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const edit = (page: Parameters<Links["open"]>[0], label: string) => (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={busy}
      onClick={() => void change(step, page)}
    >
      {label}
    </Button>
  );
  const closed = period === "Closed";
  useEffect(() => {
    const dirty =
      form.studentNumber !== packet.form.studentNumber ||
      form.attendedOn !== packet.form.attendedOn ||
      JSON.stringify(form.extras) !== JSON.stringify(packet.form.extras);
    saveOnClose.current =
      !closed && dirty ? () => void change(step, "close") : null;
    return () => {
      saveOnClose.current = null;
    };
  });
  return (
    <div className="apply-body">
      <div>
        <div className="apply-meta">
          {packet.college} · {packet.program} · {packet.cohort}
        </div>
        <div className="apply-steps" aria-hidden="true">
          {steps.map((label, i) => (
            <span key={label} data-active={i < step} />
          ))}
        </div>
        <h3 tabIndex={-1} ref={heading}>
          <span>{step} of 4</span> {steps[step - 1]}
        </h3>
      </div>
      {closed ? (
        <p role="alert">This window closed on {formatDay(packet.closes)}.</p>
      ) : (
        <>
          {step === 1 && (
            <>
              <div className="apply-line">
                <b>From your student profile</b>
                {edit("personal-information", "Edit profile")}
              </div>
              <Details packet={{ ...packet, form: emptyForm }} />
              {data.idPrompt && (
                <Input
                  label="College student ID"
                  required
                  maxLength={40}
                  hint={data.idPrompt}
                  value={form.studentNumber}
                  onChange={(e) =>
                    setForm({ ...form, studentNumber: e.target.value })
                  }
                />
              )}
              {data.attendancePrompt && (
                <Input
                  type="date"
                  max={data.today}
                  required
                  label="Information session attended"
                  hint={data.attendancePrompt}
                  value={form.attendedOn}
                  onChange={(e) =>
                    setForm({ ...form, attendedOn: e.target.value })
                  }
                />
              )}
              <Instructions packet={packet} />
              {packet.notices.length > 0 && (
                <details>
                  <summary>Program instructions</summary>
                  {packet.notices.map((n) => (
                    <p key={n}>{n}</p>
                  ))}
                </details>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <p>
                These checks use your uploaded files. Program staff review
                equivalencies, lab details and any results we can’t verify.
              </p>
              <Classes packet={packet} />
              <div className="apply-buttons">
                {edit("record", "Student record")}
                {edit("documents", "Update documents")}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <p>
                Required files and evidence for your selections are included
                automatically. Choose any additional PDFs you want this program
                to receive.
              </p>
              {packet.questions.length > 0 && (
                <p>
                  <b>Selected criteria</b> · {packet.questions.join(" · ")}
                </p>
              )}
              <div className="apply-list">
                {data.options.map((o) => (
                  <div key={o.key} className="apply-line">
                    <div>
                      <b>{o.title}</b>
                      <div>
                        {o.name} · {formatDay(o.uploadedAt)}
                      </div>
                    </div>
                    {o.required ? (
                      <Badge tone={o.valid ? "positive" : "negative"}>
                        {o.valid ? "Included" : "Check file"}
                      </Badge>
                    ) : (
                      <Checkbox
                        label="Include"
                        checked={form.extras.includes(o.key)}
                        onCheckedChange={(yes) =>
                          setForm({
                            ...form,
                            extras: yes
                              ? [...form.extras, o.key]
                              : form.extras.filter((k) => k !== o.key),
                          })
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
              <div>{edit("documents", "Manage documents")}</div>
            </>
          )}
          {step === 4 && (
            <>
              {period === "Upcoming" && (
                <p className="apply-info">
                  Your draft can be submitted from {formatDay(packet.opens)}{" "}
                  through {formatDay(packet.closes)} ({packet.zone}).
                </p>
              )}
              {issues.length > 0 && (
                <div className="apply-issues">
                  <b>Before you can submit</b>
                  <ul>
                    {issues.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                  <div className="apply-buttons">
                    <Button
                      disabled={busy}
                      size="sm"
                      variant="secondary"
                      onClick={() => void change(1)}
                    >
                      Program questions
                    </Button>
                    {edit("documents", "Manage documents")}
                    {edit("personal-information", "Edit profile")}
                  </div>
                </div>
              )}
              <Summary packet={packet} download={download} />
              <p className="apply-info">
                This submits to the program’s Continua workspace. If your
                college requires its own application portal, complete that step
                separately.
              </p>
              {period === "Open" && !issues.length && (
                <>
                  <Checkbox
                    checked={certify}
                    label={data.attestation}
                    onCheckedChange={(value) =>
                      setSign({
                        version: data.version,
                        signature,
                        certify: value,
                      })
                    }
                  />
                  <Input
                    label="Type your full legal name to sign"
                    autoComplete="off"
                    maxLength={322}
                    placeholder={packet.applicant.name}
                    value={signature}
                    onChange={(e) =>
                      setSign({
                        version: data.version,
                        signature: e.target.value,
                        certify,
                      })
                    }
                  />
                </>
              )}
            </>
          )}
          {error && (
            <p className="apply-issues" role="alert">
              {error}
            </p>
          )}
          <div className="apply-footer">
            {step > 1 && (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => void change(step - 1)}
              >
                Back
              </Button>
            )}
            <Button
              variant={
                step === 4 && (period !== "Open" || issues.length > 0)
                  ? "primary"
                  : "secondary"
              }
              disabled={busy}
              onClick={() => void change(step, "close")}
            >
              Save &amp; close
            </Button>
            {step < 4 ? (
              <Button disabled={busy} onClick={() => void change(step + 1)}>
                {step === 3 ? "Review" : "Continue"}
              </Button>
            ) : (
              period === "Open" &&
              !issues.length && (
                <Button
                  disabled={busy || !certify || !signature.trim()}
                  onClick={() => void change(5)}
                >
                  {busy ? "Submitting…" : "Submit application"}
                </Button>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function Receipt({
  progressId,
  close,
  asStaff = false,
}: {
  progressId: ReceiptId;
  close: () => void;
  asStaff?: boolean;
}) {
  const data = useQuery(api.applications.submitted, { progressId, asStaff });
  const get = useAction(api.applications.download);
  const [error, setError] = useState("");
  async function download(key: string, name: string) {
    setError("");
    try {
      const bytes = await get({ progressId, key, asStaff });
      savePDF(bytes, name);
    } catch {
      setError("We couldn’t open that attachment. Please try again.");
    }
  }
  return (
    <Dialog
      title={asStaff ? "Submitted application" : "Application receipt"}
      open
      className="apply-dialog"
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      {!data ? (
        <Skeleton rows={3} />
      ) : (
        <div className="apply-body">
          <div className="apply-info">
            <Badge tone={statusTone(data.status)}>{data.status}</Badge>{" "}
            Submitted in Continua · {sentOn(data.signedAt, data.packet.zone)}
            <p>Reference · {progressId}</p>
            {data.request && <b>{data.request}</b>}
          </div>
          {error && <p role="alert">{error}</p>}
          <Summary receipt packet={data.packet} download={download} />
          <details>
            <summary>Signed by {data.signature}</summary>
            <p>{data.attestation}</p>
          </details>
          {!asStaff && (
            <p>
              Keep this receipt. Check the college’s instructions for any
              separate filing requirements.
            </p>
          )}
          <div className="apply-footer">
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
