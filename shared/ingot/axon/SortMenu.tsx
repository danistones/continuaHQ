"use client";
// Sort menu (axon, Charts) from Ingot UI (ingotui.com).
// Adapted so each sort and order option can be selected.
import { useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const Check = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12l5 5l10 -10\" /></g>");

const SORTS = ["Last edited", "Name", "Applications", "Completion rate", "Owner"] as const;
const ORDERS = ["Newest first", "Oldest first"] as const;

export function SortMenu({ onChange }: { onChange?: (value: string) => void }) {
  const [sort, setSort] = useState<(typeof SORTS)[number]>("Last edited");
  const [order, setOrder] = useState<(typeof ORDERS)[number]>("Newest first");
  return (
    <div role="menu" aria-label="Sort" style={{ width: "220px", borderRadius: "10px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8, 0px 12px 22px 0px rgba(13, 13, 18, 0.08), 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "column", padding: "5px", boxSizing: "border-box" }}>
      <p style={{ margin: 0, padding: "6px 8px 4px", fontFamily: "'Geist'", fontSize: "14px", color: "#a6a6a6", lineHeight: "20px" }}>Sort by</p>
      {SORTS.map((item) => (
        <button
          key={item}
          type="button"
          role="menuitemradio"
          aria-checked={sort === item}
          onClick={() => {
            setSort(item);
            onChange?.(`${item}, ${order}`);
          }}
          style={{ height: "32px", borderRadius: "6px", background: sort === item ? "#f5f5f5" : "transparent", display: "flex", padding: "6px 8px", gap: "8px", alignItems: "center", border: "none", cursor: "pointer" }}
        >
          <p style={{ flex: 1, margin: 0, textAlign: "left", fontFamily: "'Geist'", fontSize: "14px", color: "#15171c", lineHeight: "20px" }}>{item}</p>
          {sort === item ? <Check size={16} style={{ width: "16px", height: "16px", color: "#1b8ce8" }} /> : null}
        </button>
      ))}
      <div style={{ height: "1px", background: "#ededed", margin: "4px 0" }} />
      <p style={{ margin: 0, padding: "6px 8px 4px", fontFamily: "'Geist'", fontSize: "14px", color: "#a6a6a6", lineHeight: "20px" }}>Order</p>
      {ORDERS.map((item) => (
        <button
          key={item}
          type="button"
          role="menuitemradio"
          aria-checked={order === item}
          onClick={() => {
            setOrder(item);
            onChange?.(`${sort}, ${item}`);
          }}
          style={{ height: "32px", borderRadius: "6px", background: order === item ? "#f5f5f5" : "transparent", display: "flex", padding: "6px 8px", gap: "8px", alignItems: "center", border: "none", cursor: "pointer" }}
        >
          <p style={{ flex: 1, margin: 0, textAlign: "left", fontFamily: "'Geist'", fontSize: "14px", color: "#15171c", lineHeight: "20px" }}>{item}</p>
          {order === item ? <Check size={16} style={{ width: "16px", height: "16px", color: "#1b8ce8" }} /> : null}
        </button>
      ))}
    </div>
  );
}
