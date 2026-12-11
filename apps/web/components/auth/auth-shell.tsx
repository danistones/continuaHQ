import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col px-5 py-12">
      <a href="/sign-in" className="mb-8 flex items-center gap-2 text-fu-ink">
        <Icon name="layers" size={20} />
        <span className="text-base font-medium tracking-tight">Continua</span>
      </a>
      <div className="rounded-fu-xl border border-fu-line bg-fu-surface p-6 shadow-fu-card">
        <h1 className="text-2xl font-medium tracking-tight text-fu-ink">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-fu-body">{description}</p>
        <div className="mt-4">
          <FieldInput label="Account" value="Email and password" />
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
