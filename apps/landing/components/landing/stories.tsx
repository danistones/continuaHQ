import type { ReactNode } from "react";

function Frame({ tool, status, children }: { tool: string; status: string; children: ReactNode }) {
  return (
    <article className="overflow-hidden rounded-[28px] bg-white shadow-[0_24px_70px_-40px_rgba(13,13,18,0.35)] ring-1 ring-black/5">
      <div className="flex items-center justify-between gap-4 border-b border-fu-line px-5 py-3 sm:px-6">
        <p className="text-sm font-medium text-fu-ink">{tool}</p>
        <p className="text-xs font-medium text-fu-muted">{status}</p>
      </div>
      {children}
    </article>
  );
}

export function CatalogCitation() {
  return (
    <Frame tool="Program guide" status="Quotes the catalog">
      <div className="px-5 py-5 sm:px-6">
        <p className="text-xs font-medium text-fu-muted">Student</p>
        <p className="mt-1.5 text-base leading-7 text-fu-ink">Do you accept a combined anatomy and physiology course?</p>
      </div>
      <div className="border-t border-fu-line bg-[#f7f8fa] px-5 py-5 sm:px-6">
        <p className="text-xs font-medium text-fu-accent">Continua</p>
        <p className="mt-2 text-lg font-medium tracking-tight text-fu-ink">Not as two requirements.</p>
        <blockquote className="mt-3 border-l-2 border-fu-accent pl-4 text-base leading-7 text-fu-ink">
          Anatomy and physiology are separate requirements.
        </blockquote>
        <p className="mt-3 text-sm leading-6 text-fu-body">Quoted from the catalog page. Not rewritten into a shorter rule.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-fu-positive-soft px-3 py-1 text-sm font-medium text-fu-positive-text">Source reviewed</span>
          <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-fu-body ring-1 ring-black/5">Not certified by the program</span>
        </div>
      </div>
    </Frame>
  );
}

const READINESS = [
  { name: "Anatomy", status: "Met", tone: "met", next: "Grade is on the unofficial transcript." },
  { name: "Physiology", status: "Met", tone: "met", next: "Grade is on the unofficial transcript." },
  { name: "Microbiology", status: "Missing", tone: "gap", next: "Register before this cycle. It will not be scored as zero." },
  { name: "TEAS", status: "Not on file", tone: "gap", next: "Submit the score. A blank is not a failing score." },
  { name: "Science GPA", status: "2.90", tone: "hold", next: "Under the example floor of 3.00. Points are not awarded." },
  { name: "Advisory points", status: "Provisional", tone: "hold", next: "They wait until microbiology and TEAS are on the record." },
] as const;

export function ReadinessList() {
  return (
    <Frame tool="Student record" status="Student confirms the rows">
      <ul>
        {READINESS.map((row) => (
          <li key={row.name} className="border-b border-fu-line px-5 py-4 last:border-b-0 sm:px-6">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-base font-medium text-fu-ink">{row.name}</p>
              <p
                className={
                  row.tone === "met"
                    ? "text-sm font-medium text-fu-positive-text"
                    : row.tone === "gap"
                      ? "text-sm font-medium text-fu-negative-text"
                      : "text-sm font-medium text-fu-ink"
                }
              >
                {row.status}
              </p>
            </div>
            <p className="mt-1 text-sm leading-6 text-fu-body">{row.next}</p>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

export function CounselorBrief() {
  return (
    <Frame tool="Counselor brief" status="Consent is on file">
      <div className="px-5 py-5 sm:px-6">
        <p className="text-xs font-medium text-fu-muted">Appointment</p>
        <h3 className="mt-1 text-xl font-medium tracking-tight text-fu-ink">Start with microbiology</h3>
        <p className="mt-2 text-sm leading-6 text-fu-body">You do not spend the hour reconstructing the transcript.</p>
      </div>
      <ol className="border-t border-fu-line">
        <Brief n="1" title="Microbiology is not on the record" body="That is the course to plan. The student already confirmed the other science grades." />
        <Brief n="2" title="Science GPA is 2.90" body="The example floor is 3.00, so points stay off until the record changes." />
        <Brief n="3" title="You write the note" body="Continua drafts the brief. The note the student sees is yours." />
      </ol>
    </Frame>
  );
}

function Brief({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <li className="grid grid-cols-[2rem_1fr] gap-2 border-b border-fu-line px-5 py-4 last:border-b-0 sm:px-6">
      <span className="font-fu-mono text-sm text-fu-accent">{n}</span>
      <div>
        <p className="text-base font-medium text-fu-ink">{title}</p>
        <p className="mt-1 text-sm leading-6 text-fu-body">{body}</p>
      </div>
    </li>
  );
}

export function ExceptionFile() {
  return (
    <Frame tool="Admissions review" status="1 file needs a person">
      <div className="flex flex-col gap-3 border-b border-fu-line px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-medium text-fu-muted">Held, because the courses do not match</p>
          <h3 className="mt-1 text-2xl font-medium tracking-tight text-fu-ink">Combined anatomy and physiology</h3>
        </div>
        <p className="w-fit rounded-full bg-fu-warning-soft px-3 py-1 text-sm font-medium text-fu-ink">Held for review</p>
      </div>
      <div className="grid md:grid-cols-3">
        <FileFact label="Catalog" body="Anatomy and physiology are two requirements." />
        <FileFact label="Transcript" body="The unofficial transcript has one combined course." />
        <FileFact label="What you do" body="Ask for the two-course sequence, or send the course to equivalency. Then you admit, waitlist, or deny." />
      </div>
    </Frame>
  );
}

function FileFact({ label, body }: { label: string; body: string }) {
  return (
    <div className="border-t border-fu-line px-5 py-6 sm:px-6 md:border-t-0 md:border-l md:first:border-l-0">
      <p className="text-sm font-medium text-fu-ink">{label}</p>
      <p className="mt-2 text-sm leading-6 text-fu-body">{body}</p>
    </div>
  );
}

export function ReplyDraft() {
  return (
    <Frame tool="Program inbox" status="Draft · not sent">
      <div className="px-5 py-5 sm:px-6">
        <p className="text-xs font-medium text-fu-muted">Incoming question</p>
        <p className="mt-2 text-xl font-medium tracking-tight text-fu-ink">Do you accept a combined anatomy and physiology course?</p>
      </div>
      <div className="grid border-t border-fu-line md:grid-cols-2">
        <div className="px-5 py-5 sm:px-6">
          <p className="text-sm font-medium text-fu-ink">Already attached</p>
          <p className="mt-2 text-base leading-7 text-fu-body">Anatomy and physiology are separate requirements.</p>
          <p className="mt-3 text-sm text-fu-muted">You do not go find the PDF. Source reviewed. Not certified.</p>
        </div>
        <div className="border-t border-fu-line bg-[#f7f8fa] px-5 py-5 sm:px-6 md:border-t-0 md:border-l">
          <p className="text-sm font-medium text-fu-ink">Draft, in the student’s words</p>
          <p className="mt-2 text-base leading-7 text-fu-body">
            A combined course stays in review until a staff member confirms it. This message has not been sent.
          </p>
          <button type="button" disabled className="mt-5 inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-medium text-fu-muted ring-1 ring-black/10">
            Send is off until you send it
          </button>
        </div>
      </div>
    </Frame>
  );
}

export function CyclePicture() {
  const figures = [
    ["40", "Example seats", "The cohort size in this example. Not a count of students who enrolled."],
    ["All year", "When applications arrive", "They come in across the cycle, so one monthly spike would be the wrong brief."],
    ["Unknown", "Completion", "No verified source is attached, so the brief says unknown instead of zero."],
  ] as const;

  return (
    <div>
      <div className="grid gap-px overflow-hidden rounded-[28px] bg-fu-line ring-1 ring-black/5 sm:grid-cols-3">
        {figures.map(([value, label, note]) => (
          <div key={label} className="bg-white px-6 py-8 sm:px-8">
            <p className="text-4xl font-medium tracking-tight text-fu-ink sm:text-5xl">{value}</p>
            <p className="mt-3 text-base font-medium text-fu-ink">{label}</p>
            <p className="mt-2 text-sm leading-6 text-fu-body">{note}</p>
          </div>
        ))}
      </div>
      <p className="mt-5 max-w-2xl text-sm leading-6 text-fu-body">
        A pilot would measure whether repetitive review falls by 60 to 80 percent. That is the target. It is not a result.
      </p>
    </div>
  );
}

const CAPABILITIES = [
  ["Program guide", "Answers the prerequisite question and cites the catalog page, so staff are not the help desk."],
  ["Transcript reader", "Turns the upload into rows the student confirms, instead of someone retyping every course."],
  ["Planner", "Drafts the next term from the courses that are still missing."],
  ["Application review", "Flags the file that fails a rule. It cannot admit, waitlist, or deny."],
  ["Equivalency", "Collects the evidence for a course match. A staff member approves the match."],
  ["Inbox", "Writes the reply from the policy already on the question. A staff member sends it."],
] as const;

export function CapabilityRow() {
  return (
    <ul className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
      {CAPABILITIES.map(([name, line]) => (
        <li key={name} className="border-t border-fu-line pt-4">
          <p className="text-lg font-medium tracking-tight text-fu-ink">{name}</p>
          <p className="mt-2 text-base leading-7 text-fu-body">{line}</p>
        </li>
      ))}
    </ul>
  );
}
