"use client";
// Settings nav (axon, Forms) from Ingot UI (ingotui.com).
// Adapted so each section can be selected.
import { useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const Settings = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065\" /><path d=\"M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\" /></g>");

const ITEMS = ["General", "Security and access", "Staff roles", "Notifications", "Programs", "Data retention", "Data residency", "Danger zone"] as const;

export function SettingsNav({ onChange }: { onChange?: (item: string) => void }) {
  const [active, setActive] = useState<(typeof ITEMS)[number]>("General");
  return (
    <nav aria-label="Settings" style={{ width: "220px", borderRadius: "12px", background: "#f5f5f5", display: "flex", flexDirection: "column", padding: "6px", gap: "2px", boxSizing: "border-box" }}>
      {ITEMS.map((item) => {
        const on = item === active;
        return (
          <button
            key={item}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => {
              setActive(item);
              onChange?.(item);
            }}
            style={{ borderRadius: "8px", background: on ? "#ffffff" : "transparent", boxShadow: on ? "0px 1.4px 1px 0px rgba(0, 0, 0, 0.06), 0px 0px 1px 0px rgba(0, 0, 0, 0.25)" : "none", display: "flex", padding: "8px 10px", gap: "8px", alignItems: "center", border: "none", cursor: "pointer" }}
          >
            <Settings size={16} style={{ width: "16px", height: "16px", color: item === "Danger zone" ? "#e5484d" : on ? "#1b8ce8" : "#929292", display: "block" }} />
            <p style={{ flex: 1, margin: 0, textAlign: "left", fontFamily: "'Geist'", fontSize: "14px", color: item === "Danger zone" ? "#e5484d" : on ? "#15171c" : "#384152", lineHeight: "20px" }}>{item}</p>
          </button>
        );
      })}
    </nav>
  );
}
