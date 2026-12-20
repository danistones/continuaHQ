import type { InputHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { cx } from "./cx";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  fieldSize?: "md" | "lg";
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: IconName;
  trailing?: ReactNode;
}

export function Input({
  fieldSize = "md",
  label,
  hint,
  error,
  leadingIcon,
  trailing,
  className,
  id,
  ...rest
}: InputProps) {
  const inputId =
    id ??
    (label ? `in-${label.toLowerCase().replace(/\s+/g, "-")}` : undefined);
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-fu-ink">
          {label}
        </label>
      )}
      <div
        className={cx(
          fieldSize === "lg"
            ? "h-12 gap-2.5 rounded-fu-md px-3.5"
            : "h-10 gap-2 rounded-fu-sm px-2.5",
          "flex items-center border bg-fu-surface transition-[border-color,box-shadow] duration-150 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--fu-accent)_14%,transparent)]",
          error
            ? "border-fu-negative"
            : "border-fu-line-strong focus-within:border-fu-accent",
        )}
      >
        {leadingIcon && (
          <Icon
            name={leadingIcon}
            size={fieldSize === "lg" ? 20 : 16}
            className="shrink-0 text-fu-muted"
          />
        )}
        <input
          id={inputId}
          className={cx(
            "h-full w-full min-w-0 bg-transparent text-fu-ink outline-none placeholder:text-fu-faint",
            fieldSize === "lg" ? "text-base" : "text-sm",
          )}
          aria-describedby={
            inputId && (error || hint) ? inputId + "-help" : undefined
          }
          aria-invalid={error ? true : undefined}
          {...rest}
        />
        {trailing}
      </div>
      {(error || hint) && (
        <p
          role={error ? "alert" : undefined}
          id={inputId ? inputId + "-help" : undefined}
          className={cx(
            fieldSize === "lg" ? "text-sm" : "text-xs",
            error ? "text-fu-negative-text" : "text-fu-muted",
          )}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
