import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";

export function IntakeShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 py-8 md:px-6 md:py-12">
      <a href="/account" className="mb-6 flex items-center gap-2 text-fu-ink">
        <Icon name="layers" size={20} />
        <span className="text-base font-medium tracking-tight">Continua</span>
      </a>
      <div className="rounded-fu-xl border border-fu-line bg-fu-surface p-4 shadow-fu-card md:p-6">
        <h1 className="text-2xl font-medium tracking-tight text-fu-ink">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-fu-body">{description}</p>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
