// Progress (veriq, Cards and panels) from Ingot UI (ingotui.com).
// Generated from the Figma original and checked against it. Fonts: Geist. Icons: Ingot Icons.
import type { SVGProps } from "react";

// Ingot Icons used here, inlined so this file needs no icon package.
function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const Clock = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\" /><path d=\"M12 7v5l3 3\" /></g>");

export function Progress() {
  return (
    <div data-ingot-surface="" style={{ display: "inline-block", verticalAlign: "top", background: "#ffffff", borderRadius: "14px", boxShadow: "inset 0 0 0 1px #e8e8e8", padding: "21px" }}>
      <div style={{ width: "320px", height: "85px", display: "flex", flexDirection: "column", gap: "12px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
        <div style={{ width: "320px", flexShrink: 0, display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", gap: "2px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", lineHeight: "18px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 600, color: "#1c1b20", letterSpacing: "-0.02em" }}>Progress</p>
          </div>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", lineHeight: "18px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#222222" }}>Step 14 of 22</p>
        </div>
        <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "3px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "linear-gradient(180deg, #fd8232 0%, #fd7116 100%)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
          <div style={{ width: "4px", height: "26px", flexShrink: 0, borderRadius: "2px", background: "rgba(253, 113, 22, 0.16)" }} />
        </div>
        <div style={{ width: "320px", flexShrink: 0, display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <Clock size={14} style={{ width: "14px", height: "14px", flexShrink: 0, color: "#737373", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", lineHeight: "17px", fontFamily: "'Geist'", fontSize: "13px", fontWeight: 500, color: "#989898" }}>
              <span style={{ fontFamily: "'Geist'", fontSize: "13px", fontWeight: 500, color: "#989898" }}>{"Elapsed "}</span>
              <span style={{ fontFamily: "'Geist'", fontSize: "13px", fontWeight: 500, color: "#222222" }}>21m</span>
            </p>
          </div>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", lineHeight: "17px", fontFamily: "'Geist'", fontSize: "13px", fontWeight: 500, color: "#989898" }}>≈ 12m left · auth, IDOR, logic</p>
        </div>
      </div>
    </div>
  );
}
