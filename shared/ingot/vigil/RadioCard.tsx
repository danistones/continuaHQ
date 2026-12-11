"use client";
// Radio card (vigil, Cards and panels) from Ingot UI (ingotui.com).
// Adapted for selection and Axon colors.
import { useState } from "react";

export function RadioCard({
  title = "In-person advising",
  detail = "Harbor campus · 30 minutes",
  selected,
  onSelect,
}: {
  title?: string;
  detail?: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const [on, setOn] = useState(Boolean(selected));
  const active = selected ?? on;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={() => {
        setOn(true);
        onSelect?.();
      }}
      style={{ width: "257px", borderRadius: "10px", background: active ? "#e7f4f1" : "#fafafa", boxShadow: active ? "inset 0 0 0 1px #0f766e" : "inset 0 0 0 1px #e8e8e8", display: "flex", flexDirection: "column", padding: "13px", gap: "8px", border: "none", cursor: "pointer", textAlign: "left" }}
    >
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <div style={{ width: "30px", height: "30px", borderRadius: "100px", background: "#e7f4f1", display: "flex", justifyContent: "center", alignItems: "center", color: "#0f766e", fontFamily: "'Geist'", fontSize: "12px", fontWeight: 500 }}>
          {title.slice(0, 1)}
        </div>
        <p style={{ flex: 1, margin: 0, fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#15171c" }}>{title}</p>
        <span style={{ width: "16px", height: "16px", borderRadius: "8px", background: active ? "#0f766e" : "#ffffff", boxShadow: "inset 0 0 0 1.25px #cfcfd4", display: "block" }} />
      </div>
      <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "12px", color: "#384152" }}>{detail}</p>
    </button>
  );
}
