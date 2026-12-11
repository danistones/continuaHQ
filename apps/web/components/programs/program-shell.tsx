import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";
import { CardHeader } from "@ingot/axon/CardHeader";

const LINKS = [
  { href: "/programs", label: "Directory" },
  { href: "/programs/compare", label: "Compare" },
  { href: "/staff/programs", label: "Staff editor" },
  { href: "/sign-in", label: "Sign in" },
];

export function ProgramShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-full bg-fu-page">
      <a
        href="#program-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-fu-md focus:bg-fu-surface focus:px-3 focus:py-2"
      >
        Skip to program content
      </a>
      <header className="border-b border-fu-line bg-fu-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <a href="/programs" className="flex items-center gap-2 text-fu-ink">
            <Icon name="layers" size={20} />
            <span className="text-base font-medium tracking-tight">Continua programs</span>
          </a>
          <nav aria-label="Program" className="flex flex-wrap gap-2">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-fu-md px-3 py-2 text-sm text-fu-body hover:bg-fu-hover"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="program-main" tabIndex={-1} className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-fu-ink">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-fu-body">{description}</p>
        </div>
        <div className="max-w-full overflow-x-auto" aria-hidden="true">
          <CardHeader />
        </div>
        {children}
      </main>
    </div>
  );
}
