// Request table (spendix, Tables and lists) from Ingot UI (ingotui.com).
// https://ingotui.com/components/spendix-request-table-3634109
// The Figma rows now repeat from a data source. Retain the original header,
// 64px row rhythm, glyphs, progress artwork and badge treatment. One more
// milestone fits the same 142px track by shortening the connector paths.
import * as React from "react";
import { cx } from "../cx";
import "./request-table.css";

function LoaderIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2.57"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 6l0 -3" />
        <path d="M16.25 7.75l2.15 -2.15" />
        <path d="M18 12l3 0" />
        <path d="M16.25 16.25l2.15 2.15" />
        <path d="M12 18l0 3" />
        <path d="M7.75 16.25l-2.15 2.15" />
        <path d="M6 12l-3 0" />
        <path d="M7.75 7.75l-2.15 -2.15" />
      </g>
    </svg>
  );
}

function DotsIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.51"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
        <path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
        <path d="M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
      </g>
    </svg>
  );
}

const dot =
    "M10 5 C10 7.76142 7.76142 10 5 10 C2.23858 10 0 7.76142 0 5 C0 2.23858 2.23858 0 5 0 C7.76142 0 10 2.23858 10 5 Z",
  line =
    "M0 1 C0 0.447715 0.447715 0 1 0 L25 0 C25.5523 0 26 0.447715 26 1 L26 1 C26 1.55228 25.5523 2 25 2 L1 2 C0.447716 2 0 1.55228 0 1 L0 1 Z",
  ring =
    "M10 5 L7.5 5 C7.5 6.38071 6.38071 7.5 5 7.5 L5 10 L5 12.5 C9.14214 12.5 12.5 9.14214 12.5 5 L10 5 Z M5 10 L5 7.5 C3.61929 7.5 2.5 6.38071 2.5 5 L0 5 L-2.5 5 C-2.5 9.14214 0.857864 12.5 5 12.5 L5 10 Z M0 5 L2.5 5 C2.5 3.61929 3.61929 2.5 5 2.5 L5 0 L5 -2.5 C0.857864 -2.5 -2.5 0.857864 -2.5 5 L0 5 Z M5 0 L5 2.5 C6.38071 2.5 7.5 3.61929 7.5 5 L10 5 L12.5 5 C12.5 0.857864 9.14214 -2.5 5 -2.5 L5 0 Z";
export function RequestProgress({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div className="flex flex-col items-start shrink-0 gap-1.5">
      <svg
        aria-hidden="true"
        className="shrink-0 w-[142px] h-[10px]"
        viewBox="0 0 142 10"
        fill="none"
        overflow="visible"
      >
        {[1, 2, 3, 4, 5].map((step) => (
          <g key={step} transform={"translate(" + (step - 1) * 33 + " 0)"}>
            <path
              d={dot}
              fill={
                step < value || value === 5
                  ? "var(--fu-emerald-500-2)"
                  : step === value
                    ? "var(--fu-surface)"
                    : "var(--fu-neutral-200-2)"
              }
            />
            {step === value && value < 5 && (
              <path
                d={ring}
                fill={step <= 2 ? "var(--fu-yellow-300)" : "var(--fu-accent)"}
              />
            )}
            {step < 5 && (
              <path
                d={line}
                transform="translate(14 4) scale(.577 1)"
                fill={
                  step < value
                    ? "var(--fu-emerald-500-2)"
                    : "var(--fu-neutral-200-2)"
                }
                fillOpacity={step < value ? 0.5 : 1}
              />
            )}
          </g>
        ))}
      </svg>
      <span className="text-xs leading-4 text-fu-muted">
        {value}/5 · {label}
      </span>
    </div>
  );
}
export function RequestStatus({
  tone,
  children,
}: {
  tone: "gray" | "blue" | "green" | "yellow" | "red";
  children: React.ReactNode;
}) {
  return (
    <span
      className="rq-status inline-flex items-center shrink-0 gap-1 pl-2 pr-3 h-[26px] rounded-full"
      data-tone={tone}
    >
      <LoaderIcon className="shrink-0 size-[14px]" />
      <span className="text-xs font-medium leading-4 whitespace-nowrap">
        {children}
      </span>
    </span>
  );
}
export function RequestIdentity({
  label,
  sub,
  href,
}: {
  label: string;
  sub: string;
  href: string;
}) {
  return (
    <a className="rq-identity flex items-center gap-2.5" href={href}>
      <span
        className="flex justify-center items-center shrink-0 p-px w-8 h-8 rounded-[8px] bg-fu-surface ring-1 ring-inset ring-fu-neutral-200-2"
        aria-hidden="true"
      >
        {label
          .split(" ")
          .map((x) => x[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()}
      </span>
      <span className="flex flex-col items-start gap-0.5">
        <span className="text-[13px] font-medium leading-[17px] text-fu-ink">
          {label}
        </span>
        <span className="text-xs font-normal leading-4 text-fu-muted">
          {sub}
        </span>
      </span>
    </a>
  );
}
export { DotsIcon };
export function RequestTable({
  children,
  className,
  ...props
}: React.ComponentProps<"table">) {
  return (
    <table
      data-system="spendix"
      data-slot="request-table"
      className={cx("w-full border-collapse", className)}
      {...props}
    >
      {children}
    </table>
  );
}
