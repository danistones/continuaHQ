import type { ReactNode } from "react";
import { Icon } from "@ingot/icons";
import { FieldInput } from "@ingot/axon/FieldInput";

export function AuthShell({
  title,
  description,
  children,
  wide = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main
      className={`mx-auto flex min-h-full w-full flex-col px-4 py-8 sm:px-5 sm:py-12 ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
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
