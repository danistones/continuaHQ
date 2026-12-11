// KPIs (axon, KPI and stats) from Ingot UI (ingotui.com).
// Generated from the Figma original and checked against it. Fonts: Geist. Icons: Ingot Icons.
import type { SVGProps } from "react";

// Ingot Icons used here, inlined so this file needs no icon package.
function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const Dots = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /><path d=\"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /><path d=\"M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /></g>");

export function KPIs() {
  return (
    <div style={{ width: "1155px", height: "132px", display: "flex", flexDirection: "row", gap: "14px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
      <div style={{ width: "278px", height: "132px", flexShrink: 0, borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: "16px", top: "103px", width: "244.32px", height: "13px", display: "flex", flexDirection: "row", gap: "1.15px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#1b8ce8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#228fe9", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#2b93ea", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f1f1f3", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f1f1f3", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f1f1f3", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
        </div>
        <svg style={{ position: "absolute", left: "17px", top: "115px", width: "88px", height: "0px", transform: "rotate(-90deg)", transformOrigin: "top left", display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="88" height="1" viewBox="0 0 88 1" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 0 0)" d="M85.3333 0 C85.3333 1.47276 86.5272 2.66667 88 2.66667 C89.4728 2.66667 90.6667 1.47276 90.6667 0 C90.6667 -1.47276 89.4728 -2.66667 88 -2.66667 C86.5272 -2.66667 85.3333 -1.47276 85.3333 0 Z M0 0 L0 0.5 L88 0.5 L88 0 L88 -0.5 L0 -0.5 L0 0 Z" fill="#1b8ce8"/></svg>
        <div style={{ position: "absolute", left: "25px", top: "17px", width: "233px", height: "76px", display: "flex", flexDirection: "column", gap: "10px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
          <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "50px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "150px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
              <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#697386", lineHeight: "20px" }}>Ready to review</p>
              <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>128</p>
                <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "2px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                  <svg style={{ width: "12px", height: "12px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 3 3)" d="M-0.424264 5.57574 C-0.658579 5.81005 -0.658579 6.18995 -0.424264 6.42426 C-0.189949 6.65858 0.189949 6.65858 0.424264 6.42426 L0 6 L-0.424264 5.57574 Z M6.42426 0.424264 C6.65858 0.189949 6.65858 -0.189949 6.42426 -0.424264 C6.18995 -0.658579 5.81005 -0.658579 5.57574 -0.424264 L6 0 L6.42426 0.424264 Z M0 6 L0.424264 6.42426 L6.42426 0.424264 L6 0 L5.57574 -0.424264 L-0.424264 5.57574 L0 6 Z" fill="#17a673"/><path transform="matrix(1 0 0 1 4.125 3)" d="M0 -0.6 C-0.331371 -0.6 -0.6 -0.331371 -0.6 0 C-0.6 0.331371 -0.331371 0.6 0 0.6 L0 0 L0 -0.6 Z M4.875 0 L5.475 0 C5.475 -0.331371 5.20637 -0.6 4.875 -0.6 L4.875 0 Z M4.275 4.875 C4.275 5.20637 4.54363 5.475 4.875 5.475 C5.20637 5.475 5.475 5.20637 5.475 4.875 L4.875 4.875 L4.275 4.875 Z M0 0 L0 0.6 L4.875 0.6 L4.875 0 L4.875 -0.6 L0 -0.6 L0 0 Z M4.875 0 L4.275 0 L4.275 4.875 L4.875 4.875 L5.475 4.875 L5.475 0 L4.875 0 Z" fill="#17a673"/></svg>
                  <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#17a673", lineHeight: "20px" }}>Example</p>
                </div>
              </div>
            </div>
            <div style={{ width: "33px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 0.6px #e8e8e8", overflow: "hidden", display: "flex", flexDirection: "row", padding: "7px 8px 7px 8px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <Dots size={18} style={{ width: "18px", height: "18px", flexShrink: 0, transform: "rotate(90deg)", transformOrigin: "center", color: "#c4c4c4", display: "block" }} />
            </div>
          </div>
          <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#697386", lineHeight: "20px" }}>This cycle</p>
        </div>
      </div>
      <div style={{ width: "278px", height: "132px", flexShrink: 0, borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: "16px", top: "103px", width: "244.32px", height: "13px", display: "flex", flexDirection: "row", gap: "1.15px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ff5601", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e1e2e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
        </div>
        <svg style={{ position: "absolute", left: "17px", top: "115px", width: "88px", height: "0px", transform: "rotate(-90deg)", transformOrigin: "top left", display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="88" height="1" viewBox="0 0 88 1" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 0 0)" d="M85.3333 0 C85.3333 1.47276 86.5272 2.66667 88 2.66667 C89.4728 2.66667 90.6667 1.47276 90.6667 0 C90.6667 -1.47276 89.4728 -2.66667 88 -2.66667 C86.5272 -2.66667 85.3333 -1.47276 85.3333 0 Z M0 0 L0 0.5 L88 0.5 L88 0 L88 -0.5 L0 -0.5 L0 0 Z" fill="#ff5601"/></svg>
        <div style={{ position: "absolute", left: "25px", top: "17px", width: "233px", height: "76px", display: "flex", flexDirection: "column", gap: "10px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
          <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "50px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "150px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
              <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#697386", lineHeight: "20px" }}>Exceptions</p>
              <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>14</p>
                <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "2px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                  <svg style={{ width: "12px", height: "12px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 3 3)" d="M-0.424264 5.57574 C-0.658579 5.81005 -0.658579 6.18995 -0.424264 6.42426 C-0.189949 6.65858 0.189949 6.65858 0.424264 6.42426 L0 6 L-0.424264 5.57574 Z M6.42426 0.424264 C6.65858 0.189949 6.65858 -0.189949 6.42426 -0.424264 C6.18995 -0.658579 5.81005 -0.658579 5.57574 -0.424264 L6 0 L6.42426 0.424264 Z M0 6 L0.424264 6.42426 L6.42426 0.424264 L6 0 L5.57574 -0.424264 L-0.424264 5.57574 L0 6 Z" fill="#17a673"/><path transform="matrix(1 0 0 1 4.125 3)" d="M0 -0.6 C-0.331371 -0.6 -0.6 -0.331371 -0.6 0 C-0.6 0.331371 -0.331371 0.6 0 0.6 L0 0 L0 -0.6 Z M4.875 0 L5.475 0 C5.475 -0.331371 5.20637 -0.6 4.875 -0.6 L4.875 0 Z M4.275 4.875 C4.275 5.20637 4.54363 5.475 4.875 5.475 C5.20637 5.475 5.475 5.20637 5.475 4.875 L4.875 4.875 L4.275 4.875 Z M0 0 L0 0.6 L4.875 0.6 L4.875 0 L4.875 -0.6 L0 -0.6 L0 0 Z M4.875 0 L4.275 0 L4.275 4.875 L4.875 4.875 L5.475 4.875 L5.475 0 L4.875 0 Z" fill="#17a673"/></svg>
                  <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#17a673", lineHeight: "20px" }}>Held</p>
                </div>
              </div>
            </div>
            <div style={{ width: "33px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 0.6px #e8e8e8", overflow: "hidden", display: "flex", flexDirection: "row", padding: "7px 8px 7px 8px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <Dots size={18} style={{ width: "18px", height: "18px", flexShrink: 0, transform: "rotate(90deg)", transformOrigin: "center", color: "#c4c4c4", display: "block" }} />
            </div>
          </div>
          <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#697386", lineHeight: "20px" }}>Need a person</p>
        </div>
      </div>
      <div style={{ width: "278px", height: "132px", flexShrink: 0, borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: "16px", top: "103px", width: "244.32px", height: "13px", display: "flex", flexDirection: "row", gap: "1.15px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#ef0c78", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f01d82", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
        </div>
        <svg style={{ position: "absolute", left: "17px", top: "115px", width: "88px", height: "0px", transform: "rotate(-90deg)", transformOrigin: "top left", display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="88" height="1" viewBox="0 0 88 1" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 0 0)" d="M85.3333 0 C85.3333 1.47276 86.5272 2.66667 88 2.66667 C89.4728 2.66667 90.6667 1.47276 90.6667 0 C90.6667 -1.47276 89.4728 -2.66667 88 -2.66667 C86.5272 -2.66667 85.3333 -1.47276 85.3333 0 Z M0 0 L0 0.5 L88 0.5 L88 0 L88 -0.5 L0 -0.5 L0 0 Z" fill="#ef0c78"/></svg>
        <div style={{ position: "absolute", left: "25px", top: "17px", width: "233px", height: "76px", display: "flex", flexDirection: "column", gap: "10px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
          <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "50px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "150px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
              <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#697386", lineHeight: "20px" }}>Document issues</p>
              <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>6</p>
                <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "2px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                  <svg style={{ width: "12px", height: "12px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 3 3)" d="M-0.424264 5.57574 C-0.658579 5.81005 -0.658579 6.18995 -0.424264 6.42426 C-0.189949 6.65858 0.189949 6.65858 0.424264 6.42426 L0 6 L-0.424264 5.57574 Z M6.42426 0.424264 C6.65858 0.189949 6.65858 -0.189949 6.42426 -0.424264 C6.18995 -0.658579 5.81005 -0.658579 5.57574 -0.424264 L6 0 L6.42426 0.424264 Z M0 6 L0.424264 6.42426 L6.42426 0.424264 L6 0 L5.57574 -0.424264 L-0.424264 5.57574 L0 6 Z" fill="#17a673"/><path transform="matrix(1 0 0 1 4.125 3)" d="M0 -0.6 C-0.331371 -0.6 -0.6 -0.331371 -0.6 0 C-0.6 0.331371 -0.331371 0.6 0 0.6 L0 0 L0 -0.6 Z M4.875 0 L5.475 0 C5.475 -0.331371 5.20637 -0.6 4.875 -0.6 L4.875 0 Z M4.275 4.875 C4.275 5.20637 4.54363 5.475 4.875 5.475 C5.20637 5.475 5.475 5.20637 5.475 4.875 L4.875 4.875 L4.275 4.875 Z M0 0 L0 0.6 L4.875 0.6 L4.875 0 L4.875 -0.6 L0 -0.6 L0 0 Z M4.875 0 L4.275 0 L4.275 4.875 L4.875 4.875 L5.475 4.875 L5.475 0 L4.875 0 Z" fill="#17a673"/></svg>
                  <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#17a673", lineHeight: "20px" }}>Open</p>
                </div>
              </div>
            </div>
            <div style={{ width: "33px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 0.6px #e8e8e8", overflow: "hidden", display: "flex", flexDirection: "row", padding: "7px 8px 7px 8px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <Dots size={18} style={{ width: "18px", height: "18px", flexShrink: 0, transform: "rotate(90deg)", transformOrigin: "center", color: "#c4c4c4", display: "block" }} />
            </div>
          </div>
          <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#697386", lineHeight: "20px" }}>Missing files</p>
        </div>
      </div>
      <div style={{ width: "278px", height: "132px", flexShrink: 0, borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed", overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: "16px", top: "103px", width: "244.32px", height: "13px", display: "flex", flexDirection: "row", gap: "1.15px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#f96cd8", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#e0e1e6", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
          <div style={{ width: "2px", height: "13px", flexShrink: 0, borderRadius: "1px", background: "#dfe0e5", boxShadow: "inset 0px 1.53px 1.53px 0px rgba(255, 255, 255, 0.25)" }} />
        </div>
        <svg style={{ position: "absolute", left: "17px", top: "115px", width: "88px", height: "0px", transform: "rotate(-90deg)", transformOrigin: "top left", display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="88" height="1" viewBox="0 0 88 1" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 0 0)" d="M85.3333 0 C85.3333 1.47276 86.5272 2.66667 88 2.66667 C89.4728 2.66667 90.6667 1.47276 90.6667 0 C90.6667 -1.47276 89.4728 -2.66667 88 -2.66667 C86.5272 -2.66667 85.3333 -1.47276 85.3333 0 Z M0 0 L0 0.5 L88 0.5 L88 0 L88 -0.5 L0 -0.5 L0 0 Z" fill="#f96cd8"/></svg>
        <div style={{ position: "absolute", left: "25px", top: "17px", width: "233px", height: "76px", display: "flex", flexDirection: "column", gap: "10px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
          <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "50px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "150px", flexShrink: 0, display: "flex", flexDirection: "column", gap: "6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
              <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 500, color: "#697386", lineHeight: "20px" }}>Equivalencies</p>
              <div style={{ alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>3</p>
                <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "2px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
                  <svg style={{ width: "12px", height: "12px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 3 3)" d="M-0.424264 5.57574 C-0.658579 5.81005 -0.658579 6.18995 -0.424264 6.42426 C-0.189949 6.65858 0.189949 6.65858 0.424264 6.42426 L0 6 L-0.424264 5.57574 Z M6.42426 0.424264 C6.65858 0.189949 6.65858 -0.189949 6.42426 -0.424264 C6.18995 -0.658579 5.81005 -0.658579 5.57574 -0.424264 L6 0 L6.42426 0.424264 Z M0 6 L0.424264 6.42426 L6.42426 0.424264 L6 0 L5.57574 -0.424264 L-0.424264 5.57574 L0 6 Z" fill="#17a673"/><path transform="matrix(1 0 0 1 4.125 3)" d="M0 -0.6 C-0.331371 -0.6 -0.6 -0.331371 -0.6 0 C-0.6 0.331371 -0.331371 0.6 0 0.6 L0 0 L0 -0.6 Z M4.875 0 L5.475 0 C5.475 -0.331371 5.20637 -0.6 4.875 -0.6 L4.875 0 Z M4.275 4.875 C4.275 5.20637 4.54363 5.475 4.875 5.475 C5.20637 5.475 5.475 5.20637 5.475 4.875 L4.875 4.875 L4.275 4.875 Z M0 0 L0 0.6 L4.875 0.6 L4.875 0 L4.875 -0.6 L0 -0.6 L0 0 Z M4.875 0 L4.275 0 L4.275 4.875 L4.875 4.875 L5.475 4.875 L5.475 0 L4.875 0 Z" fill="#17a673"/></svg>
                  <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#17a673", lineHeight: "20px" }}>Waiting</p>
                </div>
              </div>
            </div>
            <div style={{ width: "33px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 0.6px #e8e8e8", overflow: "hidden", display: "flex", flexDirection: "row", padding: "7px 8px 7px 8px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <Dots size={18} style={{ width: "18px", height: "18px", flexShrink: 0, transform: "rotate(90deg)", transformOrigin: "center", color: "#c4c4c4", display: "block" }} />
            </div>
          </div>
          <p style={{ alignSelf: "stretch", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#697386", lineHeight: "20px" }}>Course review</p>
        </div>
      </div>
    </div>
  );
}
