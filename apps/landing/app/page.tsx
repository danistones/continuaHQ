import type { ReactNode } from "react";
import { appUrl } from "@/lib/app-url";
import { HeroDemo } from "@/components/landing/hero-demo";
import { PilotForm } from "@/components/landing/pilot-form";
import { PolicyApproval } from "@/components/landing/policy-approval";
import { SiteHeader } from "@/components/landing/site-header";
import {
  CapabilityRow,
  CatalogCitation,
  CounselorBrief,
  CyclePicture,
  ExceptionFile,
  ReadinessList,
  ReplyDraft,
} from "@/components/landing/stories";

const JOBS = [
  {
    href: "#knowledge",
    index: "01",
    who: "Students and staff",
    title: "Answer from the catalog page",
    body: "A prerequisite question comes back with the sentence and the page. Staff do not look the PDF up again.",
  },
  {
    href: "#students",
    index: "02",
    who: "The student",
    title: "Name the course still missing",
    body: "Microbiology is missing before they apply, while there is still time to register.",
  },
  {
    href: "#admissions",
    index: "03",
    who: "Admissions",
    title: "Open the file that fails a rule",
    body: "Complete applications wait. The combined-course mismatch is the one on the desk.",
  },
  {
    href: "#trust",
    index: "04",
    who: "The director",
    title: "Hold the send and the rule",
    body: "A reply and a policy change stay drafts until a staff member acts.",
  },
] as const;

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="content" className="min-w-0 overflow-x-clip bg-white">
        <section className="hero-canvas">
          <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-5 pb-8 pt-20 text-center sm:px-8 sm:pt-28">
            <p className="rounded-full bg-white px-3 py-1 text-sm font-medium text-fu-ink ring-1 ring-black/5">
              Community college nursing admissions
            </p>
            <h1 className="mt-6 text-[2.6rem] font-medium leading-[1.05] tracking-[-0.035em] text-fu-ink sm:text-6xl lg:text-[4.5rem]">
              The intelligence layer for allied health <span className="text-fu-accent">admissions.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-fu-body">
              Continua checks a transcript against your catalog, tells the student what is still missing, and puts only the mismatched file on an admissions desk. Your staff still admit.
            </p>
            <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
              <a
                href="#walkthrough"
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-fu-accent px-6 text-sm font-medium text-white shadow-fu-button sm:w-auto"
              >
                Request a walkthrough
              </a>
              <a
                href="#knowledge"
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-white px-6 text-sm font-medium text-fu-ink ring-1 ring-black/10 sm:w-auto"
              >
                Explore the platform
              </a>
              <a
                href={appUrl("/sign-up")}
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-white px-6 text-sm font-medium text-fu-ink ring-1 ring-black/10 sm:w-auto"
              >
                Create a student account
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8 sm:pb-28">
            <HeroDemo />
          </div>
        </section>

        <section aria-label="What the platform does" className="border-t border-fu-line bg-white">
          <div className="mx-auto grid w-full max-w-6xl gap-px bg-fu-line md:grid-cols-2 lg:grid-cols-4">
            {JOBS.map((job) => (
              <a key={job.href} href={job.href} className="group bg-white px-6 py-8 sm:px-7 sm:py-10">
                <p className="text-xs font-medium text-fu-accent">
                  {job.index} {job.who}
                </p>
                <p className="mt-4 text-xl font-medium tracking-tight text-fu-ink group-hover:text-fu-accent">{job.title}</p>
                <p className="mt-3 text-sm leading-6 text-fu-body">{job.body}</p>
              </a>
            ))}
          </div>
        </section>

        <Chapter
          id="knowledge"
          index="01"
          eyebrow="Catalog"
          title="Staff stop looking up the same prerequisite."
          body="A student asks if a combined anatomy and physiology course counts as both. Continua answers with the catalog sentence and the page, so the program director is not the help desk for that question. The program still certifies the rule. Reviewed is not certified."
        >
          <CatalogCitation />
        </Chapter>

        <Chapter
          id="students"
          index="02"
          eyebrow="Student"
          title="The student sees the gap while they can still fix it."
          body="They confirm the unofficial transcript, then each requirement is met, missing, or waiting. Microbiology missing means register for it. A TEAS score that is not on file is not treated as a zero."
          tone="mist"
          flip
        >
          <ReadinessList />
        </Chapter>

        <Chapter
          id="advising"
          index="03"
          eyebrow="Counseling"
          title="The appointment starts at the missing course."
          body="A counselor sees only students who have shared the record. The brief names microbiology and a science GPA of 2.90 against an example floor of 3.00, so the hour is a plan. The counselor still writes the note."
        >
          <CounselorBrief />
        </Chapter>

        <Wide
          id="admissions"
          index="04"
          eyebrow="Admissions"
          title="Read the file that does not match. Skip the ones that do."
          body="The repeating check is whether anatomy and physiology are separate, whether TEAS is on file, and whether science GPA clears the floor. Continua runs that check. The file on the desk fails it. A person admits, waitlists, or asks for the two-course sequence."
          tone="mist"
        >
          <ExceptionFile />
        </Wide>

        <Wide
          id="communications"
          index="05"
          eyebrow="Inbox"
          title="The reply quotes the rule. You are the one who sends it."
          body="The question arrives with the catalog line already attached, so nobody hunts the PDF to answer it. The draft tells the student the combined course stays in review. It is not sent until a staff member sends it."
        >
          <ReplyDraft />
        </Wide>

        <Wide
          id="analytics"
          index="06"
          eyebrow="Cycle brief"
          title="Say only what this cycle can support."
          body="You can brief example seats, the fact that applications arrive all year, and completion as unknown. You cannot brief a funnel or a completion rate that nobody has sourced."
          tone="mist"
        >
          <CyclePicture />
        </Wide>

        <Wide
          id="agents"
          index="07"
          eyebrow="The work"
          title="Six jobs on one student record."
          body="Each one does a specific chore and stops. GPA, points, and eligibility are calculated from the rules. A person admits."
        >
          <CapabilityRow />
        </Wide>

        <Wide
          id="trust"
          index="08"
          eyebrow="Control"
          title="A rule stays as written until a director changes it."
          body="A watcher can propose that science recency move from five years to seven. The published line stays five until a director approves the draft. That approval is not a certification by the program."
          tone="mist"
        >
          <PolicyApproval />
        </Wide>

        <section id="walkthrough" className="scroll-mt-20 bg-white">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
            <div>
              <p className="text-sm font-medium text-fu-accent">09 Walkthrough</p>
              <h2 className="mt-4 text-4xl font-medium tracking-[-0.03em] text-fu-ink sm:text-5xl sm:leading-[1.1]">
                Walk through it on your own prerequisite questions.
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-8 text-fu-body">
                Bring the catalog line your office answers every week. Harbor College on this page is an example, not a customer. LBCC ADN is the intended first pilot, not a customer.
              </p>
            </div>
            <div className="rounded-[28px] bg-white p-6 shadow-[0_24px_60px_-36px_rgba(13,13,18,0.28)] ring-1 ring-black/5 sm:p-8">
              <h3 className="text-xl font-medium tracking-tight text-fu-ink">Request a walkthrough</h3>
              <div className="mt-5">
                <PilotForm />
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-fu-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-10 text-sm text-fu-muted sm:px-8">
          <p className="font-medium text-fu-ink">Continua</p>
          <p>Allied health admissions, starting with community college nursing. Harbor College is an example. Nothing on this page is an admissions decision.</p>
        </div>
      </footer>
    </>
  );
}

function Chapter({
  id,
  index,
  eyebrow,
  title,
  body,
  children,
  tone = "white",
  flip = false,
}: {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  body: string;
  children: ReactNode;
  tone?: "white" | "mist";
  flip?: boolean;
}) {
  return (
    <section id={id} className={tone === "mist" ? "scroll-mt-20 bg-fu-page" : "scroll-mt-20 bg-white"}>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div className={flip ? "min-w-0 lg:order-2" : "min-w-0"}>
          <p className="font-fu-mono text-sm text-fu-accent">
            {index} {eyebrow}
          </p>
          <h2 className="mt-4 text-4xl font-medium tracking-[-0.03em] text-fu-ink sm:text-5xl sm:leading-[1.1]">{title}</h2>
          <p className="mt-5 text-lg leading-8 text-fu-body">{body}</p>
        </div>
        <div className={flip ? "min-w-0 lg:order-1" : "min-w-0"}>{children}</div>
      </div>
    </section>
  );
}

function Wide({
  id,
  index,
  eyebrow,
  title,
  body,
  children,
  tone = "white",
}: {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  body: string;
  children: ReactNode;
  tone?: "white" | "mist";
}) {
  return (
    <section id={id} className={tone === "mist" ? "scroll-mt-20 bg-fu-page" : "scroll-mt-20 bg-white"}>
      <div className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
        <div className="max-w-2xl">
          <p className="font-fu-mono text-sm text-fu-accent">
            {index} {eyebrow}
          </p>
          <h2 className="mt-4 text-4xl font-medium tracking-[-0.03em] text-fu-ink sm:text-5xl sm:leading-[1.1]">{title}</h2>
          <p className="mt-5 text-lg leading-8 text-fu-body">{body}</p>
        </div>
        <div className="mt-12 min-w-0">{children}</div>
      </div>
    </section>
  );
}
