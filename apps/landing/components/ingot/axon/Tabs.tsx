"use client";
// Tabs (axon, Navigation) from Ingot UI (ingotui.com).
// Generated from the Figma original and checked against it. Fonts: Geist.
// Four demonstration roles replace the original five workflow counts. Cell styles are unchanged.

const ITEMS = [
  { id: "admissions", label: "Admissions", count: "14" },
  { id: "counseling", label: "Counseling", count: "3" },
  { id: "director", label: "Director", count: "2" },
  { id: "student", label: "Student", count: "1" },
] as const;

export type DemoRole = (typeof ITEMS)[number]["id"];

export function Tabs({ value, onChange }: { value: DemoRole; onChange: (id: DemoRole) => void }) {
  return (
    <div role="tablist" aria-label="Demonstration" style={{ width: "max-content", maxWidth: "100%", minHeight: "34px", borderRadius: "9px", background: "#f5f5f5", display: "flex", flexDirection: "row", flexWrap: "wrap", padding: "3px 3px 3px 3px", gap: "2px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
      {ITEMS.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`demo-tab-${item.id}`}
            aria-selected={selected}
            aria-controls={`demo-panel-${item.id}`}
            onClick={() => onChange(item.id)}
            style={{ flexShrink: 0, borderRadius: "6px", background: selected ? "#ffffff" : "transparent", boxShadow: selected ? "0px 1.4px 1px 0px rgba(0, 0, 0, 0.06), 0px 0px 1px 0px rgba(0, 0, 0, 0.25)" : "none", display: "flex", flexDirection: "row", padding: "4px 10px 4px 10px", gap: "6px", justifyContent: "center", alignItems: "center", boxSizing: "border-box", border: "none", cursor: "pointer" }}
          >
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: selected ? "#15171c" : "#697386", lineHeight: "20px" }}>{item.label}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: selected ? "#929292" : "#b3b3b3", lineHeight: "20px" }}>{item.count}</p>
          </button>
        );
      })}
    </div>
  );
}
