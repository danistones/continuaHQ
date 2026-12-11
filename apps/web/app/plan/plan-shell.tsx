import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";

export function EducationPlanShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 py-8 sm:px-6 lg:px-8">
      <a href="/account" className="mb-6 flex items-center gap-2 text-fu-ink">
        <Icon name="layers" size={20} />
        <span className="text-base font-medium tracking-tight">Continua</span>
      </a>
      <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Education plan</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-fu-body">
        Choose a target cycle, generate a term plan, and review advisory readiness. Figures on this page come from the
        eligibility engine. Synthetic records are labeled as synthetic.
      </p>
      <div className="mt-6">{children}</div>
    </main>
  );
}
