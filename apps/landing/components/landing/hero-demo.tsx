"use client";

import { useState } from "react";
import { Icon } from "@/components/ingot/icons";

const ROLES = [
  {
    id: "admissions",
    label: "Admissions",
    prompt: "Which file should I open first?",
  },
  {
    id: "counseling",
    label: "Counseling",
    prompt: "What should this appointment be about?",
  },
  {
    id: "director",
    label: "Director",
    prompt: "What can I say in a cycle brief?",
  },
  {
    id: "student",
    label: "Student",
    prompt: "What do I still have to finish?",
  },
] as const;

export type DemoRole = (typeof ROLES)[number]["id"];

const CHECKS = [
  ["Anatomy", "Met", "On the transcript.", "met"],
  ["Physiology", "Met", "On the transcript.", "met"],
  ["Microbiology", "Missing", "Register before you apply.", "gap"],
  ["TEAS", "Not on file", "Submit the score. A blank is not a zero.", "gap"],
  ["Advisory points", "Provisional", "They wait on the two items above.", "hold"],
] as const;

export function HeroDemo() {
  const [role, setRole] = useState<DemoRole>("admissions");
  const index = ROLES.findIndex((item) => item.id === role);
  const current = ROLES[index];

  function nextRole() {
    setRole(ROLES[(index + 1) % ROLES.length].id);
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_30px_80px_-36px_rgba(13,13,18,0.28),0_1px_2px_rgba(13,13,18,0.06)] ring-1 ring-black/5">
        <div className="flex items-center justify-between gap-4 border-b border-fu-line px-5 py-3 sm:px-6">
          <p className="text-sm font-medium text-fu-ink">Continua</p>
          <p className="text-xs font-medium text-fu-muted">Example · not a live model</p>
        </div>
        <div className="px-5 pt-5 sm:px-7">
          <p className="text-xl font-medium tracking-tight text-fu-ink sm:text-2xl">{current.prompt}</p>
        </div>

        <div className="flex flex-col gap-3 px-3 py-4 sm:flex-row sm:items-center sm:px-4">
          <div role="tablist" aria-label="Who is asking" className="flex min-w-0 flex-1 flex-wrap gap-1 rounded-2xl bg-[#f3f4f6] p-1">
            {ROLES.map((item) => {
              const selected = item.id === role;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`demo-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls={`demo-panel-${item.id}`}
                  onClick={() => setRole(item.id)}
                  className={
                    selected
                      ? "rounded-xl bg-white px-3 py-2 text-sm font-medium text-fu-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                      : "rounded-xl px-3 py-2 text-sm font-medium text-fu-muted"
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={nextRole}
            aria-label="Show the next role"
            className="inline-flex size-12 shrink-0 items-center justify-center self-end rounded-2xl bg-fu-accent text-white shadow-fu-button sm:self-auto"
          >
            <Icon name="arrow-up-right" size={18} />
          </button>
        </div>

        <div
          id={`demo-panel-${role}`}
          role="tabpanel"
          aria-labelledby={`demo-tab-${role}`}
          aria-live="polite"
          key={role}
          className="demo-reveal border-t border-fu-line px-5 py-6 sm:px-7"
        >
          {role === "admissions" ? <AdmissionsAnswer /> : null}
          {role === "counseling" ? <CounselingAnswer /> : null}
          {role === "director" ? <DirectorAnswer /> : null}
          {role === "student" ? <StudentAnswer /> : null}
        </div>
      </div>
      <p className="mt-4 text-center text-sm leading-6 text-fu-muted">
        Harbor College in these examples is not a customer. Every decision stays with a person.
      </p>
    </div>
  );
}

function Change({ children }: { children: string }) {
  return <p className="mt-6 rounded-2xl bg-[#e7f4f1] px-4 py-3 text-sm leading-6 text-[#0f766e]">{children}</p>;
}

function AdmissionsAnswer() {
  return (
    <div>
      <p className="text-sm font-medium text-fu-accent">Open this one. Leave the complete files.</p>
      <h3 className="mt-2 text-2xl font-medium tracking-tight text-fu-ink">Combined anatomy and physiology</h3>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Fact label="Catalog" body="Anatomy and physiology are two separate requirements." />
        <Fact label="Transcript" body="This unofficial transcript has one combined course." />
      </div>
      <Change>You resolve that mismatch, or send it to equivalency. You do not reread a complete application to find it.</Change>
    </div>
  );
}

function CounselingAnswer() {
  return (
    <div>
      <p className="text-sm font-medium text-fu-accent">Consent is on file</p>
      <h3 className="mt-2 text-2xl font-medium tracking-tight text-fu-ink">The meeting is about microbiology</h3>
      <ul className="mt-6 space-y-3 text-base leading-7 text-fu-body">
        <li>It is not on the record, so that is the course to plan.</li>
        <li>Science GPA is 2.90. The example floor is 3.00, so points stay off.</li>
        <li>You still write the note. This is only the brief.</li>
      </ul>
      <Change>The hour starts at the gap. You do not reconstruct the transcript first.</Change>
    </div>
  );
}

function DirectorAnswer() {
  return (
    <div>
      <p className="text-sm font-medium text-fu-accent">Safe to say</p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <dt className="text-3xl font-medium tracking-tight text-fu-ink">40</dt>
          <dd className="mt-1 text-sm leading-6 text-fu-body">Example seats for this cohort.</dd>
        </div>
        <div>
          <dt className="text-3xl font-medium tracking-tight text-fu-ink">All year</dt>
          <dd className="mt-1 text-sm leading-6 text-fu-body">When applications actually arrive.</dd>
        </div>
        <div>
          <dt className="text-3xl font-medium tracking-tight text-fu-ink">Unknown</dt>
          <dd className="mt-1 text-sm leading-6 text-fu-body">Completion, with no source attached.</dd>
        </div>
      </dl>
      <Change>The brief uses those three lines. It does not invent a monthly funnel or a completion rate.</Change>
    </div>
  );
}

function StudentAnswer() {
  return (
    <div>
      <p className="text-sm font-medium text-fu-accent">Do these two things before you apply</p>
      <ul className="mt-4 divide-y divide-fu-line">
        {CHECKS.map(([name, status, next, tone]) => (
          <li key={name} className="py-3">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-base text-fu-ink">{name}</span>
              <span className={tone === "met" ? "text-sm font-medium text-fu-positive-text" : tone === "gap" ? "text-sm font-medium text-fu-negative-text" : "text-sm font-medium text-fu-ink"}>
                {status}
              </span>
            </div>
            <p className="mt-1 text-sm leading-6 text-fu-body">{next}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fact({ label, body }: { label: string; body: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-fu-ink">{label}</p>
      <p className="mt-1 text-sm leading-6 text-fu-body">{body}</p>
    </div>
  );
}
