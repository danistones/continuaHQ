"use client";
// Field Environment (axon, Forms) from Ingot UI (ingotui.com).
// Adapted so the two options can be selected.
import { useState } from "react";

export function FieldEnvironment() {
  const [value, setValue] = useState("Sandbox");
  return (
    <div data-ingot-surface="" style={{ display: "inline-block", verticalAlign: "top", background: "#ffffff", borderRadius: "12px", boxShadow: "inset 0 0 0 1px #ededed", padding: "19px" }}>
      <div style={{ width: "175px", display: "flex", flexDirection: "column", gap: "6px" }}>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#384152", lineHeight: "20px" }}>Environment</p>
        <div role="radiogroup" aria-label="Environment" style={{ borderRadius: "9px", background: "#f5f5f5", display: "flex", padding: "3px", gap: "2px" }}>
          {["Sandbox", "Replay live"].map((option) => {
            const on = option === value;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setValue(option)}
                style={{ borderRadius: "6px", background: on ? "#ffffff" : "transparent", boxShadow: on ? "0px 1.4px 1px 0px rgba(0, 0, 0, 0.06), 0px 0px 1px 0px rgba(0, 0, 0, 0.25)" : "none", padding: "4px 10px", border: "none", cursor: "pointer", fontFamily: "'Geist'", fontSize: "14px", color: on ? "#15171c" : "#697386", lineHeight: "20px" }}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
