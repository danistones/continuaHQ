"use client";
// Pagination (loopo, Cards and panels) from Ingot UI (ingotui.com).
// Adapted for page changes and Axon text colors.
import { useState, type SVGProps } from "react";

function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const ChevronLeft = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 6l-6 6l6 6\" /></g>");
const ChevronRight = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 6l6 6l-6 6\" /></g>");

export function Pagination({ total = 48, pageSize = 8 }: { total?: number; pageSize?: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const [page, setPage] = useState(1);
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  return (
    <div style={{ width: "100%", minHeight: "37px", display: "flex", flexDirection: "row", padding: "0 13px", justifyContent: "space-between", alignItems: "center", boxSizing: "border-box" }}>
      <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#5c6570" }}>
        Showing <span style={{ fontWeight: 500, color: "#15171c" }}>{start}–{end}</span> of {total} applications
      </p>
      <div style={{ display: "flex", gap: "9px", alignItems: "center" }}>
        <p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "14px", color: "#384152" }}>Page {page} of {pages}</p>
        <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} style={{ width: "37px", height: "37px", borderRadius: "9px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8", border: "none", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <ChevronLeft size={18} style={{ color: "#384152" }} />
        </button>
        <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => setPage((value) => Math.min(pages, value + 1))} style={{ width: "37px", height: "37px", borderRadius: "9px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #e8e8e8", border: "none", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "center" }}>
          <ChevronRight size={18} style={{ color: "#384152" }} />
        </button>
      </div>
    </div>
  );
}
