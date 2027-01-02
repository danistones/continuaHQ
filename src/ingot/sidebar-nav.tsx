"use client";
import { useState } from "react";
import { Icon, type IconName } from "./icons";
import { Tooltip } from "./tooltip";
import { cx } from "./cx";

export interface NavItem {
  label: string;
  icon: IconName;
  badge?: number;
  description?: string;
}

const DEFAULT: { group: string; items: NavItem[] }[] = [
  {
    group: "Workspace",
    items: [
      { label: "Overview", icon: "home" },
      { label: "Analytics", icon: "chart-capsule" },
      { label: "Invoices", icon: "invoice", badge: 4 },
      { label: "Customers", icon: "user" },
    ],
  },
  {
    group: "Finance",
    items: [
      { label: "Wallet", icon: "wallet" },
      { label: "Cards", icon: "credit-card" },
      { label: "Schedule", icon: "calendar" },
    ],
  },
];

/** Sidebar navigation: grouped items, active surface with hairline, count badges, collapsible width. */
export function SidebarNav({
  groups = DEFAULT,
  brand,
  ariaLabel = "Main",
  current,
  onNavigate,
}: {
  groups?: typeof DEFAULT;
  brand?: string;
  ariaLabel?: string;
  current?: string;
  onNavigate?: (v: string) => void;
}) {
  const [active, setActive] = useState("Overview");
  return (
    <nav
      className="flex w-60 flex-col gap-5 rounded-fu-lg border border-fu-line bg-fu-page p-3"
      aria-label={ariaLabel}
    >
      {brand && (
        <div className="flex items-center gap-2 px-2 pt-1">
          <span className="flex size-7 items-center justify-center rounded-fu-sm text-white shadow-fu-button [background:var(--fu-accent-grad)]">
            <Icon name="layers" size={15} />
          </span>
          <span className="text-[15px] font-medium tracking-[-0.02em] text-fu-ink">
            {brand}
          </span>
        </div>
      )}
      {groups.map((g) => (
        <div key={g.group} className="flex flex-col gap-0.5">
          {g.group && (
            <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-[0.05em] text-fu-faint">
              {g.group}
            </p>
          )}
          {g.items.map((it) => {
            const on = it.label === (current ?? active);
            const button = (
              <button
                key={it.label}
                type="button"
                aria-label={it.description ? it.label : undefined}
                aria-description={it.description}
                onClick={() => {
                  setActive(it.label);
                  onNavigate?.(it.label);
                }}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "flex h-9 items-center gap-2.5 rounded-fu-md border px-2.5 text-[13px] font-medium transition-colors",
                  on
                    ? "border-fu-line-strong bg-fu-selected text-fu-ink"
                    : "border-transparent text-fu-muted hover:bg-fu-hover hover:text-fu-body",
                )}
              >
                <Icon name={it.icon} size={21} />
                <span className="flex-1 text-left">{it.label}</span>
                {it.badge !== undefined && (
                  <span className="rounded-full bg-fu-surface px-1.5 text-[11px] tabular-nums text-fu-muted ring-1 ring-fu-line">
                    {it.badge}
                  </span>
                )}
              </button>
            );
            if (!it.description) return button;
            return (
              <Tooltip
                key={it.label}
                side="right"
                content={
                  <span className="block max-w-52 text-left leading-5">
                    <strong className="block font-medium">{it.label}</strong>
                    <span className="font-normal text-fu-muted">
                      {it.description}
                    </span>
                  </span>
                }
              >
                {button}
              </Tooltip>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
