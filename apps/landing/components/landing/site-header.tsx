"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ingot/icons";
import { NAV } from "@/lib/nav";
import { appUrl } from "@/lib/app-url";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>("a, button")];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full min-w-0 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#content" className="flex items-center gap-2 text-fu-ink">
          <Icon name="layers" size={20} />
          <span className="text-base font-medium tracking-tight">Continua</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="text-sm font-medium text-fu-body">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={appUrl("/sign-in")}
            className="hidden h-10 items-center justify-center rounded-full px-3 text-sm font-medium text-fu-ink sm:inline-flex"
          >
            Sign in
          </a>
          <a
            href={appUrl("/sign-up")}
            className="hidden h-10 items-center justify-center rounded-full px-3 text-sm font-medium text-fu-ink md:inline-flex"
          >
            Student sign-up
          </a>
          <a
            href="#walkthrough"
            className="inline-flex h-10 items-center justify-center rounded-full bg-fu-accent px-4 text-sm font-medium text-white shadow-fu-button"
          >
            Request a walkthrough
          </a>
          <button
            ref={buttonRef}
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-fu-md border border-fu-line-strong text-fu-ink lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? "x" : "menu"} size={18} />
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </div>

      {open
        ? createPortal(
        <div
          ref={panelRef}
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex flex-col bg-fu-surface lg:hidden"
        >
          <div className="flex h-16 items-center justify-between border-b border-fu-line px-5">
            <p id={titleId} className="text-base font-medium text-fu-ink">
              Menu
            </p>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-fu-md border border-fu-line-strong text-fu-ink"
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
              }}
            >
              <Icon name="x" size={18} />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <nav aria-label="Mobile" className="flex flex-col gap-1 px-5 py-4">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-fu-md px-3 py-3 text-base font-medium text-fu-ink"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <a
              href={appUrl("/sign-up")}
              className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-fu-md border border-fu-line-strong px-4 text-sm font-medium text-fu-ink"
              onClick={() => setOpen(false)}
            >
              Student sign-up
            </a>
            <a
              href={appUrl("/sign-in")}
              className="inline-flex h-11 w-full items-center justify-center rounded-fu-md px-4 text-sm font-medium text-fu-ink"
              onClick={() => setOpen(false)}
            >
              Sign in
            </a>
            <a
              href="#walkthrough"
              className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-fu-md bg-fu-accent px-4 text-sm font-medium text-fu-accent-ink"
              onClick={() => setOpen(false)}
            >
              Request a walkthrough
            </a>
          </nav>
        </div>,
        document.body,
      )
        : null}
    </header>
  );
}
