"use client";
// File (hue, Cards and panels) from Ingot UI (ingotui.com).
// Adapted so Replace opens a file picker, with Geist and Axon colors.
import { useRef, useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const FileTypeCsv = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3v4a1 1 0 0 0 1 1h4\" /><path d=\"M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4\" /><path d=\"M7 16.5a1.5 1.5 0 0 0 -3 0v3a1.5 1.5 0 0 0 3 0\" /><path d=\"M10 20.25c0 .414 .336 .75 .75 .75h1.25a1 1 0 0 0 1 -1v-1a1 1 0 0 0 -1 -1h-1a1 1 0 0 1 -1 -1v-1a1 1 0 0 1 1 -1h1.25a.75 .75 0 0 1 .75 .75\" /><path d=\"M16 15l2 6l2 -6\" /></g>");

export function File({ name = "harbor-transcript.pdf", meta = "1.8 MB · ready for review" }: { name?: string; meta?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState(name);
  const [detail, setDetail] = useState(meta);
  return (
    <div style={{ width: "100%", maxWidth: "640px", minHeight: "56px", borderRadius: "10px", boxShadow: "inset 0 0 0 1px #e8e8e8", display: "flex", padding: "11px 13px", gap: "10px", alignItems: "center", boxSizing: "border-box", background: "#ffffff" }}>
      <div style={{ width: "34px", height: "34px", flexShrink: 0, borderRadius: "10px", background: "rgba(15, 118, 110, 0.12)", display: "flex", justifyContent: "center", alignItems: "center" }}>
        <FileTypeCsv size={16} style={{ width: "16px", height: "16px", color: "#0f766e", display: "block" }} />
      </div>
      <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", gap: "2px" }}>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "13px", fontWeight: 600, color: "#15171c" }}>{label}</p>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "12px", color: "#5c6570" }}>{detail}</p>
      </div>
      <button type="button" onClick={() => input.current?.click()} style={{ height: "29px", borderRadius: "10px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8", padding: "0 11px", border: "none", cursor: "pointer", fontFamily: "'Geist'", fontSize: "12px", color: "#15171c" }}>
        Replace
      </button>
      <input
        ref={input}
        type="file"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setLabel(file.name);
          setDetail(`${Math.max(1, Math.round(file.size / 1024))} KB · selected`);
        }}
      />
    </div>
  );
}
