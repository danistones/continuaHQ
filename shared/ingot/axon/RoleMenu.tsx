"use client";
// Role menu (axon, Cards and panels) from Ingot UI (ingotui.com).
// Adapted for selection: each role is a button and the check follows the chosen role.
import { useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const Check = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12l5 5l10 -10\" /></g>");
const Plus = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 5l0 14\" /><path d=\"M5 12l14 0\" /></g>");

const ROLES = [
  { name: "Program admin", detail: "Institution settings, staff, and program records" },
  { name: "Counselor", detail: "Advise assigned students and review plans" },
  { name: "Program director", detail: "Review program demand and staffing" },
  { name: "Program coordinator", detail: "Coordinate sessions and application intake" },
  { name: "Student", detail: "View the student record and applications" },
] as const;

export function RoleMenu({ value, onChange }: { value?: string; onChange?: (role: string) => void }) {
  const [selected, setSelected] = useState(value ?? "Counselor");
  const [note, setNote] = useState("");
  return (
    <div role="menu" aria-label="Role" style={{ width: "320px", borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8, 0px 12px 22px 0px rgba(13, 13, 18, 0.08), 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "column", padding: "5px", alignItems: "flex-start", boxSizing: "border-box" }}>
      {ROLES.map((role) => {
        const on = role.name === selected;
        return (
          <button
            key={role.name}
            type="button"
            role="menuitemradio"
            aria-checked={on}
            onClick={() => {
              setSelected(role.name);
              onChange?.(role.name);
            }}
            style={{ alignSelf: "stretch", borderRadius: "6px", background: on ? "#f5f5f5" : "transparent", display: "flex", flexDirection: "row", padding: "7px 8px", gap: "10px", alignItems: "center", border: "none", cursor: "pointer", textAlign: "left" }}
          >
            <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column" }}>
              <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{role.name}</p>
              <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{role.detail}</p>
            </div>
            {on ? <Check size={16} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#1b8ce8", display: "block" }} /> : null}
          </button>
        );
      })}
      <div style={{ alignSelf: "stretch", padding: "4px 0" }}>
        <div style={{ height: "1px", background: "#ededed" }} />
      </div>
      <button
        type="button"
        onClick={() => setNote("Custom roles need Dani's review before they are added.")}
        style={{ alignSelf: "stretch", borderRadius: "6px", display: "flex", flexDirection: "row", padding: "7px 8px", gap: "10px", alignItems: "center", border: "none", background: "transparent", cursor: "pointer" }}
      >
        <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "8px", background: "#f7f8fa", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <Plus size={14} style={{ width: "14px", height: "14px", color: "#697386", display: "block" }} />
        </div>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#15171c", lineHeight: "20px" }}>Create custom role…</p>
      </button>
      {note ? <p style={{ margin: "4px 8px 6px", fontFamily: "'Geist'", fontSize: "12px", color: "#384152" }}>{note}</p> : null}
    </div>
  );
}
