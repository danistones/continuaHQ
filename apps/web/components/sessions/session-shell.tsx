import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";

export function SessionShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="session-motion mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <a href="/sessions" className="mb-6 flex items-center gap-2 text-fu-ink">
        <Icon name="calendar" size={20} />
        <span className="text-base font-medium tracking-tight">Continua sessions</span>
      </a>
      <div className="rounded-fu-xl border border-fu-line bg-fu-surface p-4 shadow-fu-card sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-medium tracking-tight text-fu-ink">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-fu-body">{description}</p>
          </div>
          <div className="w-full max-w-xs">
            <FieldInput label="Sessions" value="Information sessions" />
          </div>
        </div>
        <nav aria-label="Session pages" className="mt-5 flex flex-wrap gap-3 text-sm">
          <a className="font-medium text-fu-accent" href="/sessions">
            Calendar
          </a>
          <a className="font-medium text-fu-accent" href="/sessions/claim">
            Claim registration
          </a>
          <a className="font-medium text-fu-accent" href="/sessions/check-in">
            Check in
          </a>
          <a className="font-medium text-fu-accent" href="/staff/sessions">
            Staff dashboard
          </a>
        </nav>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
