"use client";
// Toast (axon, Feedback) from Ingot UI (ingotui.com).
// Adapted so the close control dismisses the toast and Undo reports the action.
import { useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const CircleCheck = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\" /><path d=\"M9 12l2 2l4 -4\" /></g>");
const X = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6l-12 12\" /><path d=\"M6 6l12 12\" /></g>");

export function Toast({
  title = "Transcript received",
  detail = "Harbor College transcript is ready for review",
  tone = "success",
  onDismiss,
}: {
  title?: string;
  detail?: string;
  tone?: "success" | "warning" | "error";
  onDismiss?: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [undone, setUndone] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} style={{ fontFamily: "'Geist'", fontSize: "14px", color: "#0f766e", background: "transparent", border: "none", cursor: "pointer" }}>
        Show notification
      </button>
    );
  }
  const color = tone === "error" ? "#e5484d" : tone === "warning" ? "#d99a00" : "#17a673";
  return (
    <div role="status" style={{ width: "380px", minHeight: "68px", borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8, 0px 12px 22px 0px rgba(13, 13, 18, 0.08), 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "13px 15px", gap: "10px", alignItems: "flex-start", boxSizing: "border-box" }}>
      <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "8px", background: "#f4fcf7", display: "flex", justifyContent: "center", alignItems: "center" }}>
        <CircleCheck size={14} style={{ width: "14px", height: "14px", color, display: "block" }} />
      </div>
      <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", gap: "2px" }}>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#15171c", lineHeight: "20px" }}>{undone ? "Action undone" : title}</p>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#747474", lineHeight: "20px" }}>{detail}</p>
      </div>
      <button type="button" onClick={() => setUndone(true)} style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#0f766e", background: "transparent", border: "none", cursor: "pointer" }}>
        Undo
      </button>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => {
          setOpen(false);
          onDismiss?.();
        }}
        style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer" }}
      >
        <X size={14} style={{ width: "14px", height: "14px", color: "#b3b3b3", display: "block" }} />
      </button>
    </div>
  );
}
