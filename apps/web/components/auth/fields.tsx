import type { InputHTMLAttributes } from "react";

export function AuthField({
  id,
  label,
  ...props
}: { id: string; label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
      {label}
      <input
        id={id}
        className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
        {...props}
      />
    </label>
  );
}

export function AuthButton({
  children,
  disabled,
  type = "submit",
  onClick,
  tone = "primary",
}: {
  children: string;
  disabled?: boolean;
  type?: "submit" | "button";
  onClick?: () => void;
  tone?: "primary" | "quiet";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={
        tone === "quiet"
          ? "inline-flex h-11 w-full items-center justify-center rounded-fu-md border border-fu-line-strong bg-fu-surface px-4 text-sm font-medium text-fu-ink disabled:opacity-60 sm:w-auto"
          : "inline-flex h-11 w-full items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink disabled:opacity-60"
      }
    >
      {children}
    </button>
  );
}

export const selectClassName =
  "h-10 w-full rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink";
