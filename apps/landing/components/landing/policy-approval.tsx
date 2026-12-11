"use client";

import { useState } from "react";

export function PolicyApproval() {
  const [approved, setApproved] = useState(false);

  return (
    <article className="overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-36px_rgba(13,13,18,0.28)] ring-1 ring-black/5">
      <div className="border-b border-fu-line px-6 py-6 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-fu-ink">Policy</p>
          <p className="text-xs font-medium text-fu-muted">Science recency</p>
        </div>
        <h3 className="mt-4 text-2xl font-medium tracking-tight text-fu-ink">
          {approved ? "Seven years is the published line in this demonstration." : "Five years stays in force until you publish seven."}
        </h3>
      </div>
      <div className="grid md:grid-cols-2">
        <div className="px-6 py-7 sm:px-8">
          <p className="text-sm font-medium text-fu-muted">Published</p>
          <p className="mt-3 text-3xl font-medium tracking-tight text-fu-ink">{approved ? "Seven years" : "Five years"}</p>
          <p className="mt-3 text-sm leading-6 text-fu-body">
            {approved
              ? "Students in this demonstration would be evaluated on seven years. The program has not certified the change."
              : "Students are evaluated on five years until a director publishes the draft."}
          </p>
        </div>
        <div className="border-t border-fu-line bg-fu-page px-6 py-7 sm:px-8 md:border-t-0 md:border-l">
          <p className="text-sm font-medium text-fu-accent">Draft</p>
          <p className="mt-3 text-3xl font-medium tracking-tight text-fu-ink">Seven years</p>
          <p className="mt-3 text-sm leading-6 text-fu-body">Proposed by the watcher. It does not replace five years on its own.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-fu-line px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="text-sm leading-6 text-fu-body" role="status">
          {approved ? "Published by the director here. Not certified by the program." : "You publish it. Continua cannot."}
        </p>
        <button
          type="button"
          disabled={approved}
          onClick={() => setApproved(true)}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-fu-accent px-5 text-sm font-medium text-white shadow-fu-button disabled:opacity-60"
        >
          {approved ? "Approved" : "Approve as director"}
        </button>
      </div>
    </article>
  );
}
