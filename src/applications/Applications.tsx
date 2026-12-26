import { useState, useRef, useEffect, type ReactNode } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { applicationChoices } from "./choices";
import { StudentTools } from "../points/TrackButton";
import { Readiness } from "./Readiness";
import { steps } from "../../convex/poolModel";
import { emptyForm, type Packet } from "../../convex/applicationModel";
import {
  Button,
  Panel,
  Tooltip,
  DropdownMenu,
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
    page:
      | "points"
      | "colleges"
      | "pathways"
      | "documents"
      | "personal-information"
      | "record",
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
  greeting,
}: Links & { profile: Profile; greeting: ReactNode }) {
  const list = useQuery(api.applications.list, {});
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
  const {
    schools,
    unassigned,
    programs,
    ready,
    reason: unavailable,
  } = applicationChoices(profile, list, selected, formatDay);
  const reason = busy ? "Saving your draft…" : unavailable;
  const [choosing, setChoosing] = useState(false);
  const [explain, setExplain] = useState(false);
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        {greeting}
        <div className="flex items-center gap-2 sm:ml-auto">
          <StudentTools open={open} />
          {reason ? (
            <Tooltip
              content={<span className="block max-w-64">{reason}</span>}
              side="bottom"
            >
              <span
                className="apply-disabled"
                tabIndex={0}
                aria-label={"Apply unavailable. " + reason}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse") setExplain((v) => !v);
                }}
                onBlur={() => setExplain(false)}
              >
                <Button
                  type="button"
                  disabled
                  trailing={<Icon name="chevron-right" size={16} />}
                >
                  Apply
                </Button>
              </span>
            </Tooltip>
          ) : (
            <Button
              type="button"
              trailing={<Icon name="chevron-right" size={16} />}
              onClick={() => {
                const t = ready[0]?.term;
                if (ready.length === 1 && t) void start(t);
                else setChoosing(true);
              }}
            >
              Apply
            </Button>
          )}
        </div>
        {explain && reason && (
          <p role="status" className="apply-info w-full">
            {reason}
          </p>
        )}
      </div>
      {choosing && (
        <Dialog
          open
          title="Choose a program"
          className="apply-dialog"
          onOpenChange={(v) => setChoosing(v)}
        >
          <div className="apply-list">
            {ready.map(
              ({ plan, term }) =>
                term && (
                  <div key={plan.id} className="apply-line">
                    <div>
                      <b>
                        {plan.college} · {plan.name}
                      </b>
                      <div>
                        {term.name} · {dates(term)}
                      </div>
                    </div>
                    <Button
                      onClick={() => {
                        setChoosing(false);
                        void start(term);
                      }}
                    >
                      {term.step === null
                        ? "Start application"
                        : "Resume draft"}
                    </Button>
                  </div>
                ),
            )}
            {!ready.length && <p>{reason}</p>}
          </div>
        </Dialog>
      )}
      <Panel
        title="My programs"
        action={
          <DropdownMenu
            trigger={
              <Button
                size="sm"
                variant="ghost"
                trailing={<Icon name="chevron-down" size={16} />}
              >
                Manage
              </Button>
            }
            items={[
              {
                label: "Add or edit colleges",
                icon: "BuildingBankBulk",
                onSelect: () => open("colleges"),
              },
              {
                label: "Choose pathways and cohorts",
                icon: "BookBulk",
                onSelect: () => open("pathways"),
              },
            ]}
          />
        }
      >
        {!list ? (
          <Skeleton rows={2} />
        ) : (
          <div className="apply-list">
            {programs.map(
              ({ plan, term, terms, target, sent, needsChoice }) => {
                if (
                  !term &&
                  !terms.length &&
                  sent.length &&
                  (!target || sent.some((r) => r.cohort === target))
                )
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
                          {term.period === "Closed"
                            ? "Closed " + formatDay(term.closes)
                            : dates(term)}
                        </div>
                      ) : (
                        <div>
                          {target && target + " · "}
                          {needsChoice
                            ? "Choose a different cohort."
                            : "No published application window yet."}
                        </div>
                      )}
                      {term && term.step !== null && (
                        <small>
                          Draft saved · {steps[Math.max(0, term.step - 1)]}
                        </small>
                      )}
                    </div>
                    {(terms.length > 1 ||
                      (target &&
                        terms.length > 0 &&
                        !terms.some((t) => t.name === target))) && (
                      <Select
                        ariaLabel={
                          "Application cohort for " +
                          plan.name +
                          " at " +
                          plan.college
                        }
                        value={term?.cohortId ?? ""}
                        options={[
                          ...(needsChoice
                            ? [{ value: "", label: "Select cohort" }]
                            : []),
                          ...terms.map((t) => ({
                            value: t.cohortId,
                            label:
                              t.name +
                              (t.period === "Closed"
                                ? " · Closed"
                                : t.step !== null
                                  ? " · Draft"
                                  : ""),
                          })),
                        ]}
                        onValueChange={(id) =>
                          setSelected({ ...selected, [plan.id]: id })
                        }
                      />
                    )}
                    {term && term.period !== "Closed" && (
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void start(term)}
                        trailing={<Icon name="chevron-right" size={16} />}
                      >
                        {term.step !== null
                          ? "Resume draft"
                          : term.period === "Open"
                            ? "Start application"
                            : "Prepare draft"}
                      </Button>
                    )}
                  </div>
                );
              },
            )}
            {unassigned.map((s) => (
              <div key={s.id} className="apply-line">
                <div>
                  <b>{s.name}</b>
                  <div>No pathway selected</div>
                </div>
                <Button variant="secondary" onClick={() => open("pathways")}>
                  Choose pathway
                </Button>
              </div>
            ))}
            {!schools.length && (
              <div className="apply-line">
                <div>
                  Choose a college and program to see application dates.
                </div>
                <Button variant="secondary" onClick={() => open("colleges")}>
                  Add college
                </Button>
              </div>
            )}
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
            {list.terms.some((t) => t.period !== "Closed") && (
              <p className="apply-note">
                Your draft uses saved documents. Program staff can see your
                progress. Admissions receives the selected files when you
                submit.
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
    </>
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
        [packet.sessionRecorded
          ? "Session · Program check-in"
          : "Session · Self-reported"]:
          form.attendedOn && formatDay(form.attendedOn),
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
        <b>
          {receipt ? "Submitted files" : "Attachments"} ({packet.files.length})
        </b>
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
      {receipt && packet.score && (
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
function Issues({ title, items }: { title: string; items: string[] }) {
  return items.length ? (
    <div className="apply-issues">
      <b>{title}</b>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  ) : null;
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
          form: packet.sessionRecorded ? { ...form, attendedOn: "" } : form,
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
        <div className="apply-line">
          <div className="apply-meta">
            {packet.college} · {packet.program} · {packet.cohort}
          </div>
          <Badge>{closed ? "Closed" : "Draft · Not submitted"}</Badge>
        </div>
        {!closed && (
          <Readiness
            data={data}
            step={step}
            busy={busy}
            changedFiles={
              JSON.stringify(form.extras) !== JSON.stringify(packet.form.extras)
            }
            go={(next) => {
              if (next === step) heading.current?.focus();
              else void change(next);
            }}
          />
        )}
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
              {packet.sessionRecorded ? (
                <div className="apply-line">
                  <div>
                    <b>Information session attended</b>
                    <div>{formatDay(packet.form.attendedOn)}</div>
                  </div>
                  <Badge tone="positive">Program check-in</Badge>
                </div>
              ) : (
                data.attendancePrompt && (
                  <Input
                    type="date"
                    max={data.today}
                    required
                    label="Information session attended"
                    hint={"Self-reported. " + data.attendancePrompt}
                    value={form.attendedOn}
                    onChange={(e) =>
                      setForm({ ...form, attendedOn: e.target.value })
                    }
                  />
                )
              )}
              {data.step > 0 &&
                data.readiness.questionIssues.length > 0 &&
                form.studentNumber === packet.form.studentNumber &&
                form.attendedOn === packet.form.attendedOn && (
                  <Issues
                    title="Before you submit"
                    items={data.readiness.questionIssues}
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
                Resolve items marked “Action needed” before submitting. The
                college checks equivalencies and lab details during review.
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
              <Issues
                title="Check your documents"
                items={data.readiness.documentIssues}
              />
              <p>
                Required files and evidence for your selections are included
                automatically. You can include extra PDFs below. Files are sent
                only when you submit.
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
                        label={o.valid ? "Include" : "Check file"}
                        disabled={!o.valid && !form.extras.includes(o.key)}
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
                    {packet.conditions.some((c) => c.state === "blocked") && (
                      <Button
                        disabled={busy}
                        size="sm"
                        variant="secondary"
                        onClick={() => void change(2)}
                      >
                        Check coursework
                      </Button>
                    )}
                    {edit("documents", "Manage documents")}
                    {edit("personal-information", "Edit profile")}
                  </div>
                </div>
              )}
              {!issues.length && (
                <p className="apply-info">
                  All required files are attached. The college will confirm
                  eligibility after submission.
                </p>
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
                {step === 3 ? "Review application" : "Continue"}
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
