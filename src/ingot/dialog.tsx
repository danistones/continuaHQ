"use client";
import { Dialog as D } from "@base-ui/react/dialog";
import type { ReactElement, ReactNode } from "react";
import { Icon } from "./icons";

export interface DialogProps {
  placement?: "center" | "right";
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  onOpenChangeComplete?: (open: boolean) => void;
  className?: string;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}

export function Dialog({
  open,
  onOpenChange,
  onOpenChangeComplete,
  className,
  trigger,
  placement = "center",
  title,
  description,
  children,
  footer,
}: DialogProps) {
  return (
    <D.Root
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      {trigger && <D.Trigger render={trigger} />}
      <D.Portal>
        <D.Backdrop className="fixed inset-0 z-40 bg-fu-scrim transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <D.Popup
          className={
            (className ?? "") +
            (placement === "right"
              ? " fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(820px,100vw)] flex-col bg-fu-surface shadow-fu-overlay outline-none transition-transform duration-200 ease-out data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full motion-reduce:transition-none"
              : " modal fixed left-1/2 top-1/2 z-50 w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-fu-lg border border-fu-line bg-fu-surface p-5 shadow-fu-overlay outline-none transition-[opacity,transform] duration-200 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0")
          }
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <D.Title className="text-base font-medium tracking-[-0.01em] text-fu-ink">
                {title}
              </D.Title>
              {description && (
                <D.Description className="mt-1 text-[13px] leading-relaxed text-fu-muted">
                  {description}
                </D.Description>
              )}
            </div>
            <D.Close
              aria-label="Close"
              className="-mr-1 -mt-1 rounded-fu-xs p-1 text-fu-muted hover:bg-fu-hover hover:text-fu-ink"
            >
              <Icon name="x" size={16} />
            </D.Close>
          </div>
          {children && <div className="mt-4">{children}</div>}
          {footer && (
            <div className="mt-5 flex justify-end gap-2">{footer}</div>
          )}
        </D.Popup>
      </D.Portal>
    </D.Root>
  );
}
