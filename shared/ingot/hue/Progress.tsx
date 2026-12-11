"use client";
// Progress (hue, Atoms) from Ingot UI (ingotui.com).
// Adapted with a value prop, Geist, and Axon positive color. Used for loading and processing.
export function Progress({ value = 62, label = "148 / 240 records" }: { value?: number; label?: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * 40);
  return (
    <div style={{ width: "100%", maxWidth: "280px", display: "flex", flexDirection: "column", gap: "6px" }}>
      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
        <p style={{ flex: 1, margin: 0, fontFamily: "'Geist'", fontSize: "12px", color: "#384152" }}>{label}</p>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "12px", fontWeight: 600, color: "#15171c" }}>{Math.round(value)}%</p>
      </div>
      <div style={{ display: "flex", gap: "2px", height: "12px" }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        {Array.from({ length: 40 }, (_, index) => (
          <span key={index} style={{ width: "3px", height: "12px", borderRadius: "1px", background: index < filled ? "#17a673" : "#e8e8e8" }} />
        ))}
      </div>
    </div>
  );
}
