"use client";
import { Tabs as T } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

export interface TabsProps {
  items: { value: string; label: ReactNode; content: ReactNode }[];
  defaultValue?: string;
  ariaLabel?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export function Tabs({
  items,
  defaultValue,
  ariaLabel,
  value,
  onValueChange,
}: TabsProps) {
  return (
    <T.Root
      value={value}
      onValueChange={(v) => onValueChange?.(v as string)}
      defaultValue={
        value === undefined ? (defaultValue ?? items[0]?.value) : undefined
      }
    >
      <T.List
        aria-label={ariaLabel}
        className="relative flex gap-5 border-b border-fu-line"
      >
        {items.map((i) => (
          <T.Tab
            key={i.value}
            value={i.value}
            className="h-10 text-sm font-medium text-fu-muted outline-none transition-colors hover:text-fu-body data-[active]:text-fu-ink focus-visible:text-fu-ink"
          >
            {i.label}
          </T.Tab>
        ))}
        <T.Indicator className="absolute bottom-[-1px] left-[var(--active-tab-left)] h-0.5 w-[var(--active-tab-width)] rounded-full bg-fu-ink transition-[left,width] duration-200 ease-out" />
      </T.List>
      {items.map((i) => (
        <T.Panel
          key={i.value}
          value={i.value}
          className="pt-4 text-sm text-fu-body outline-none"
        >
          {i.content}
        </T.Panel>
      ))}
    </T.Root>
  );
}
