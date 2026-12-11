// Exceptions table (axon, Tables and lists) from Ingot UI (ingotui.com).
// Generated from the Figma original and checked against it. Fonts: Geist, Geist Mono. Icons: Ingot Icons.
import type { SVGProps } from "react";

// Ingot Icons used here, inlined so this file needs no icon package.
function icon(body: string) {
  return function Icon({ size = 24, strokeWidth = 1.5, ...p }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html = strokeWidth == 1.5 ? body : body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`);
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden {...p} dangerouslySetInnerHTML={{ __html: html }} />;
  };
}
const AlertCircle = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\" /><path d=\"M12 8v4\" /><path d=\"M12 16h.01\" /></g>");
const Clock = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\" /><path d=\"M12 7v5l3 3\" /></g>");
const Dots = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /><path d=\"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /><path d=\"M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\" /></g>");
const Loader = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 6l0 -3\" /><path d=\"M16.25 7.75l2.15 -2.15\" /><path d=\"M18 12l3 0\" /><path d=\"M16.25 16.25l2.15 2.15\" /><path d=\"M12 18l0 3\" /><path d=\"M7.75 16.25l-2.15 2.15\" /><path d=\"M6 12l-3 0\" /><path d=\"M7.75 7.75l-2.15 -2.15\" /></g>");
const UserPlus = icon("<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0\" /><path d=\"M16 19h6\" /><path d=\"M19 16v6\" /><path d=\"M6 21v-2a4 4 0 0 1 4 -4h4\" /></g>");

const ROWS = [
  ["Science GPA below example floor", "GPA_BELOW_FLOOR"],
  ["TEAS score is not on file", "TEAS_MISSING"],
  ["Combined A&P held for review", "COMBINED_AP"],
  ["Session attendance missing", "SESSION_MISSING"],
  ["Document name does not match", "FILENAME_RULE"],
  ["Equivalency waiting on staff", "EQUIV_WAITING"],
] as const;

export function ExceptionsTable({ rows = ROWS }: { rows?: readonly (readonly [string, string])[] }) {
  return (
    <div style={{ width: "1155px", height: "398px", borderRadius: "12px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed", overflow: "hidden", display: "flex", flexDirection: "column", padding: "1px 1px 1px 1px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
      <div style={{ alignSelf: "stretch", height: "36px", flexShrink: 0, background: "#f9f9f9", boxShadow: "inset 0 1px 0 0 #e9e9e9, inset 0 -1px 0 0 #e9e9e9", display: "flex", flexDirection: "row", padding: "1px 6px 1px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "64px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Issue</p>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "53px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Level</p>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "33px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Files</p>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "68px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Rule</p>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "59px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Reviewer</p>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "63px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Updated</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "42px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>Status</p>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, height: "20px", margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "0px" }}></p>
        </div>
      </div>
      <div style={{ alignSelf: "stretch", height: "60px", flexShrink: 0, boxShadow: "inset 0 -1px 0 0 #e9e9e9", display: "flex", flexDirection: "row", padding: "0px 6px 1px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "160px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{rows[0][0]}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "125px", fontFamily: "'Geist Mono'", fontSize: "13px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{rows[0][1]}</p>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "7px", background: "#e5484d", boxShadow: "inset 0 0 0 1px #ffffff", display: "flex", flexDirection: "row", padding: "5px 9px 5px 9px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "46px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#ffffff", lineHeight: "20px" }}>Critical</p>
          </div>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ width: "28px", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>64</p>
            <svg style={{ width: "56px", height: "20px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="56" height="20" viewBox="0 0 56 20" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 1 1.822)" d="M-0.193247 10.8531 C-0.593475 10.9598 -0.831404 11.3708 -0.724676 11.771 C-0.617949 12.1713 -0.206981 12.4092 0.193247 12.3025 L0 11.5778 L-0.193247 10.8531 Z M9 9.27778 L8.97501 8.5282 C8.96671 8.52847 8.9584 8.52889 8.95011 8.52944 L9 9.27778 Z M36 2.47778 L36.2155 3.19615 C36.2228 3.19397 36.23 3.19169 36.2372 3.18929 L36 2.47778 Z M54 0.927778 C54.4142 0.927778 54.75 0.591991 54.75 0.177778 C54.75 -0.236436 54.4142 -0.572222 54 -0.572222 L54 0.177778 L54 0.927778 Z M0 11.5778 L0.193247 12.3025 C0.591421 12.1963 1.1767 12.0074 1.84696 11.7917 C2.52723 11.5728 3.31631 11.3191 4.15057 11.0719 C5.83375 10.5732 7.6397 10.1201 9.04989 10.0261 L9 9.27778 L8.95011 8.52944 C7.3603 8.63543 5.41625 9.1324 3.72443 9.63368 C2.87119 9.88649 2.06652 10.1453 1.38742 10.3638 C0.6983 10.5856 0.158579 10.7593 -0.193247 10.8531 L0 11.5778 Z M9 9.27778 L9.02499 10.0274 C10.3897 9.98187 11.7605 10.3905 13.3124 10.7914 C14.8086 11.178 16.4609 11.5505 18.1471 11.2132 L18 10.4778 L17.8529 9.74234 C16.5391 10.0051 15.1914 9.72759 13.6876 9.33912 C12.2395 8.96502 10.6103 8.47368 8.97501 8.5282 L9 9.27778 Z M18 10.4778 L18.1471 11.2132 C19.7906 10.8845 21.3916 9.99241 22.8898 9.08103 C24.4311 8.14342 25.8607 7.18887 27.2982 6.56594 L27 5.87778 L26.7018 5.18961 C25.1393 5.86668 23.5689 6.91214 22.1102 7.79953 C20.6084 8.71315 19.2094 9.47104 17.8529 9.74234 L18 10.4778 Z M27 5.87778 L27.2982 6.56594 C30.2878 5.27045 33.2568 4.08376 36.2155 3.19615 L36 2.47778 L35.7845 1.75941 C32.7432 2.6718 29.7122 3.88511 26.7018 5.18961 L27 5.87778 Z M36 2.47778 L36.2372 3.18929 C39.2298 2.19176 42.1735 1.31129 45.0991 0.921199 L45 0.177778 L44.9009 -0.565643 C41.8265 -0.15573 38.7702 0.763794 35.7628 1.76627 L36 2.47778 Z M45 0.177778 L45.0991 0.921199 C46.5347 0.72979 48.3579 0.727601 50.0403 0.777449 C51.6714 0.825777 53.2442 0.927778 54 0.927778 L54 0.177778 L54 -0.572222 C53.2558 -0.572222 51.8286 -0.670221 50.0847 -0.721893 C48.3921 -0.772045 46.4653 -0.774235 44.9009 -0.565643 L45 0.177778 Z" fill="#e5484d"/></svg>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "-6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "5px", background: "#1a3d6e", position: "relative" }}>
                <p style={{ position: "absolute", left: "4px", top: "4px", margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "13px", lineHeight: "12px", fontFamily: "'Geist'", fontSize: "9px", fontWeight: 600, color: "#ffffff" }}>HC</p>
              </div>
            </div>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box", marginLeft: "-6px" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "4px", background: "#1b8ce8" }} />
            </div>
          </div>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "12px", background: "#1a3d6e", boxShadow: "0 0 0 1.5px #ffffff", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}><p style={{ margin: 0, fontFamily: "'Geist'", fontSize: "9px", fontWeight: 600, color: "#ffffff", lineHeight: "12px" }}>MC</p></div>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "65px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#384152", lineHeight: "20px" }}>Maya Chen</p>
          </div>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "64px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>2 min ago</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "4.58px", background: "#fff1f1", display: "flex", flexDirection: "row", padding: "2px 8px 2px 8px", gap: "3px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <AlertCircle size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#e5484d", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "35px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#e5484d", lineHeight: "20px" }}>Open</p>
          </div>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "7px", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
            <Dots size={16} strokeWidth={2.25} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#6c6c6c", display: "block" }} />
          </div>
        </div>
      </div>
      <div style={{ alignSelf: "stretch", height: "60px", flexShrink: 0, boxShadow: "inset 0 -1px 0 0 #e9e9e9", display: "flex", flexDirection: "row", padding: "0px 6px 1px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "170px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{rows[1][0]}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "71px", fontFamily: "'Geist Mono'", fontSize: "13px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{rows[1][1]}</p>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "7px", background: "#1b8ce8", boxShadow: "inset 0 0 0 1px #ffffff", display: "flex", flexDirection: "row", padding: "5px 9px 5px 9px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "30px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#ffffff", lineHeight: "20px" }}>High</p>
          </div>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ width: "28px", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>96</p>
            <svg style={{ width: "56px", height: "20px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="56" height="20" viewBox="0 0 56 20" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 1 1.998)" d="M0.547153 4.78918 C0.263855 4.487 -0.210772 4.47169 -0.512956 4.75498 C-0.81514 5.03828 -0.830451 5.51291 -0.547153 5.81509 L0 5.30214 L0.547153 4.78918 Z M27 13.9021 L26.9501 14.6505 C26.9584 14.651 26.9667 14.6514 26.975 14.6517 L27 13.9021 Z M54.2372 11.9137 C54.6301 11.7827 54.8425 11.3579 54.7115 10.965 C54.5805 10.572 54.1558 10.3596 53.7628 10.4906 L54 11.2021 L54.2372 11.9137 Z M0 5.30214 L-0.547153 5.81509 C-0.229739 6.15367 0.288247 6.93572 0.988419 8.01254 C1.66506 9.05316 2.47361 10.3059 3.33166 11.4817 C4.18479 12.6508 5.11773 13.7877 6.05498 14.5797 C6.9511 15.3369 8.07093 15.9639 9.21551 15.6205 L9 14.9021 L8.78449 14.1838 C8.42907 14.2904 7.8614 14.1423 7.02315 13.434 C6.22602 12.7604 5.37771 11.7409 4.54334 10.5975 C3.71389 9.46088 2.92869 8.24486 2.24596 7.19486 C1.58675 6.18105 0.979739 5.25061 0.547153 4.78918 L0 5.30214 Z M9 14.9021 L9.21551 15.6205 C9.80881 15.4425 10.3022 14.9855 10.7082 14.4832 C11.1274 13.9648 11.5286 13.3026 11.9135 12.5721 C12.6828 11.1121 13.4473 9.25982 14.192 7.47895 C14.9462 5.67509 15.6793 3.94603 16.404 2.65523 C16.7668 2.00906 17.1069 1.51063 17.421 1.17704 C17.7477 0.83009 17.9562 0.756726 18.0499 0.750477 L18 0.00213768 L17.9501 -0.746201 C17.2938 -0.70245 16.7523 -0.300815 16.329 0.148723 C15.8931 0.611615 15.4832 1.23116 15.096 1.92092 C14.3207 3.302 13.5538 5.11669 12.808 6.90032 C12.0527 8.70696 11.3172 10.4859 10.5865 11.8728 C10.2214 12.5657 9.87263 13.1309 9.54175 13.5402 C9.19783 13.9656 8.94119 14.1368 8.78449 14.1838 L9 14.9021 Z M18 0.00213768 L18.0499 0.750477 C18.1164 0.746045 18.2932 0.773847 18.6046 1.07386 C18.9072 1.36539 19.2415 1.82473 19.6031 2.44109 C20.3249 3.67113 21.056 5.34933 21.8114 7.09937 C22.5554 8.82283 23.3228 10.6156 24.0969 11.9866 C24.4838 12.6716 24.8934 13.2901 25.3286 13.753 C25.7507 14.2019 26.2925 14.6066 26.9501 14.6505 L27 13.9021 L27.0499 13.1538 C26.9575 13.1476 26.7493 13.0743 26.4214 12.7255 C26.1066 12.3907 25.7662 11.892 25.4031 11.249 C24.6772 9.96364 23.9446 8.25645 23.1886 6.50491 C22.444 4.77994 21.6751 3.00815 20.8969 1.68194 C20.5085 1.02017 20.0928 0.424824 19.6454 -0.00630566 C19.2068 -0.428947 18.6336 -0.79177 17.9501 -0.746201 L18 0.00213768 Z M27 13.9021 L26.975 14.6517 C27.6337 14.6737 28.1932 14.3339 28.6334 13.9282 C29.0804 13.5161 29.497 12.9518 29.8865 12.327 C30.6659 11.0766 31.4365 9.4171 32.18 7.81844 C32.9365 6.1921 33.6659 4.6266 34.3865 3.47077 C34.747 2.89246 35.0804 2.45827 35.3834 2.17896 C35.6932 1.89329 35.8837 1.84868 35.975 1.85172 L36 1.10214 L36.025 0.352554 C35.3663 0.330596 34.8068 0.670358 34.3666 1.0761 C33.9196 1.4882 33.503 2.05244 33.1135 2.67726 C32.3341 3.92768 31.5635 5.58718 30.82 7.18584 C30.0635 8.81218 29.3341 10.3777 28.6135 11.5335 C28.253 12.1118 27.9196 12.546 27.6166 12.8253 C27.3068 13.111 27.1163 13.1556 27.025 13.1526 L27 13.9021 Z M36 1.10214 L35.975 1.85172 C36.1082 1.85616 36.323 1.92807 36.6318 2.19762 C36.9364 2.46351 37.2691 2.86706 37.627 3.40102 C38.3432 4.46932 39.0718 5.92236 39.8249 7.47881 C40.5673 9.01313 41.3322 10.645 42.0981 11.9917 C42.4823 12.6674 42.8781 13.2918 43.2852 13.81 C43.6865 14.3208 44.1328 14.7728 44.6302 15.0547 L45 14.4021 L45.3698 13.7496 C45.1172 13.6065 44.8135 13.3272 44.4648 12.8833 C44.1219 12.4469 43.7677 11.8932 43.4019 11.2501 C42.6678 9.95932 41.9327 8.39114 41.1751 6.82547 C40.4282 5.28191 39.6568 3.73496 38.873 2.56576 C38.4809 1.98096 38.0636 1.45639 37.6182 1.06759 C37.177 0.682453 36.6418 0.373114 36.025 0.352554 L36 1.10214 Z M45 14.4021 L44.6302 15.0547 C45.5862 15.5964 46.6302 15.6295 47.6144 15.4238 C48.5903 15.2198 49.5582 14.7717 50.4304 14.2807 C51.3053 13.7881 52.1292 13.2257 52.8008 12.7749 C53.142 12.5458 53.4387 12.349 53.6939 12.1946 C53.9584 12.0346 54.1333 11.9483 54.2372 11.9137 L54 11.2021 L53.7628 10.4906 C53.4917 10.581 53.1979 10.7416 52.9174 10.9112 C52.6277 11.0865 52.3033 11.3022 51.9648 11.5294 C51.277 11.9911 50.5072 12.5161 49.6946 12.9736 C48.8793 13.4325 48.0659 13.797 47.3075 13.9555 C46.5573 14.1123 45.9138 14.0579 45.3698 13.7496 L45 14.4021 Z" fill="#1b8ce8"/></svg>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "-6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "4px", background: "#1b8ce8" }} />
            </div>
          </div>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "12px", background: "#eff8ff", boxShadow: "0 0 0 1.5px #ffffff", display: "flex", flexDirection: "row", padding: "1.5px 1.5px 1.5px 1.5px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "19px", fontFamily: "'Geist'", fontSize: "10px", fontWeight: 500, color: "#1b8ce8", lineHeight: "12px" }}>LO</p>
            </div>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "88px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#384152", lineHeight: "20px" }}>Luis Ortega</p>
          </div>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "64px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>9 min ago</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "4.58px", background: "#fff1f1", display: "flex", flexDirection: "row", padding: "2px 8px 2px 8px", gap: "3px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <AlertCircle size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#e5484d", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "35px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#e5484d", lineHeight: "20px" }}>Open</p>
          </div>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "7px", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
            <Dots size={16} strokeWidth={2.25} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#6c6c6c", display: "block" }} />
          </div>
        </div>
      </div>
      <div style={{ alignSelf: "stretch", height: "60px", flexShrink: 0, boxShadow: "inset 0 -1px 0 0 #e9e9e9", display: "flex", flexDirection: "row", padding: "0px 6px 1px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "128px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{rows[2][0]}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "102px", fontFamily: "'Geist Mono'", fontSize: "13px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{rows[2][1]}</p>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "7px", background: "#e5484d", boxShadow: "inset 0 0 0 1px #ffffff", display: "flex", flexDirection: "row", padding: "5px 9px 5px 9px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "46px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#ffffff", lineHeight: "20px" }}>Critical</p>
          </div>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ width: "28px", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>23</p>
            <svg style={{ width: "56px", height: "20px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="56" height="20" viewBox="0 0 56 20" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 1 1.893)" d="M0 15.3572 C-0.414214 15.3572 -0.75 15.693 -0.75 16.1072 C-0.75 16.5214 -0.414214 16.8572 0 16.8572 L0 16.1072 L0 15.3572 Z M36 5.40723 L35.5087 4.84037 L35.4983 4.84976 L36 5.40723 Z M53.8529 2.64267 C54.2591 2.7239 54.6542 2.46049 54.7354 2.05432 C54.8167 1.64815 54.5533 1.25303 54.1471 1.1718 L54 1.90723 L53.8529 2.64267 Z M0 16.1072 L0 16.8572 L9 16.8572 L9 16.1072 L9 15.3572 L0 15.3572 L0 16.1072 Z M9 16.1072 L9 16.8572 L18 16.8572 L18 16.1072 L18 15.3572 L9 15.3572 L9 16.1072 Z M18 16.1072 L18 16.8572 C18.6793 16.8572 19.3748 16.9593 20.1118 17.0975 C20.8239 17.231 21.6229 17.4091 22.3887 17.5239 C23.9627 17.76 25.6693 17.7803 27.3859 16.7504 L27 16.1072 L26.6141 15.4641 C25.3307 16.2342 24.0373 16.2544 22.6113 16.0405 C21.8771 15.9304 21.1761 15.7709 20.3882 15.6232 C19.6252 15.4801 18.8207 15.3572 18 15.3572 L18 16.1072 Z M27 16.1072 L27.3859 16.7504 C28.2389 16.2386 29.0511 15.4418 29.8199 14.5433 C30.5938 13.6387 31.3608 12.5862 32.1115 11.529 C33.6419 9.37371 35.0807 7.24364 36.5017 5.96471 L36 5.40723 L35.4983 4.84976 C33.9193 6.27083 32.3581 8.59076 30.8885 10.6605 C30.1392 11.7157 29.4062 12.7195 28.6801 13.5681 C27.9489 14.4226 27.2611 15.0759 26.6141 15.4641 L27 16.1072 Z M36 5.40723 L36.4912 5.974 C39.4825 3.38157 42.3545 1.40118 45.1471 0.84267 L45 0.107234 L44.8529 -0.628201 C41.6455 0.0132904 38.5175 2.2329 35.5088 4.84047 L36 5.40723 Z M45 0.107234 L45.1471 0.84267 C46.4537 0.581346 48.1738 0.904783 49.8543 1.39027 C50.679 1.6285 51.4594 1.89465 52.1427 2.12557 C52.8021 2.3484 53.4191 2.55591 53.8529 2.64267 L54 1.90723 L54.1471 1.1718 C53.8309 1.10856 53.3229 0.941069 52.6229 0.70452 C51.9469 0.476067 51.1335 0.198465 50.2707 -0.0508014 C48.5762 -0.540315 46.5463 -0.966878 44.8529 -0.628201 L45 0.107234 Z" fill="#e5484d"/></svg>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "-6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "4px", background: "#1b8ce8" }} />
            </div>
          </div>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "12px", outline: "1px dashed #dfe0e5", outlineOffset: "-1px", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <UserPlus size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#929292", display: "block" }} />
            </div>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "44px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#4996fe", lineHeight: "20px" }}>Assign</p>
          </div>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "69px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>14 min ago</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "4.58px", background: "#fff1f1", display: "flex", flexDirection: "row", padding: "2px 8px 2px 8px", gap: "3px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <AlertCircle size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#e5484d", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "109px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#e5484d", lineHeight: "20px" }}>Needs review</p>
          </div>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "7px", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
            <Dots size={16} strokeWidth={2.25} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#6c6c6c", display: "block" }} />
          </div>
        </div>
      </div>
      <div style={{ alignSelf: "stretch", height: "60px", flexShrink: 0, boxShadow: "inset 0 -1px 0 0 #e9e9e9", display: "flex", flexDirection: "row", padding: "0px 6px 1px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "193px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{rows[3][0]}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "164px", fontFamily: "'Geist Mono'", fontSize: "13px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{rows[3][1]}</p>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "7px", background: "#ff5601", boxShadow: "inset 0 0 0 1px #ffffff", display: "flex", flexDirection: "row", padding: "5px 9px 5px 9px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "52px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#ffffff", lineHeight: "20px" }}>Medium</p>
          </div>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ width: "28px", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>41</p>
            <svg style={{ width: "56px", height: "20px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="56" height="20" viewBox="0 0 56 20" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 1 1.953)" d="M-0.193247 1.62184 C-0.593475 1.72857 -0.831404 2.13954 -0.724676 2.53976 C-0.617949 2.93999 -0.206981 3.17792 0.193247 3.07119 L0 2.34652 L-0.193247 1.62184 Z M54.1932 3.07119 C54.5935 2.96447 54.8314 2.5535 54.7247 2.15327 C54.618 1.75304 54.207 1.51511 53.8068 1.62184 L54 2.34652 L54.1932 3.07119 Z M0 2.34652 L0.193247 3.07119 C0.61909 2.95764 1.22947 2.7189 1.89018 2.46069 C2.57221 2.19415 3.35386 1.88773 4.1794 1.60644 C5.86255 1.03292 7.59005 0.615162 8.90088 0.789938 L9 0.0465173 L9.09912 -0.696904 C7.40995 -0.922127 5.38745 -0.389882 3.6956 0.186598 C2.83364 0.480302 2.02154 0.798882 1.34419 1.06359 C0.645532 1.33663 0.13091 1.5354 -0.193247 1.62184 L0 2.34652 Z M9 0.0465173 L8.90088 0.789938 C9.5185 0.872288 10.1739 1.13595 10.8844 1.53261 C11.5951 1.92941 12.3132 2.43124 13.0699 2.96094 C13.8132 3.48124 14.5951 4.02941 15.3844 4.47011 C16.1739 4.91095 17.0185 5.27229 17.9009 5.38994 L18 4.64652 L18.0991 3.9031 C17.4815 3.82075 16.8261 3.55709 16.1156 3.16042 C15.4049 2.76363 14.6868 2.2618 13.9301 1.73209 C13.1868 1.2118 12.4049 0.663627 11.6156 0.222923 C10.8261 -0.217914 9.9815 -0.579253 9.09912 -0.696904 L9 0.0465173 Z M18 4.64652 L17.9009 5.38994 C19.6075 5.61749 21.2673 5.07225 22.7685 4.49683 C24.3326 3.89723 25.7126 3.27481 27.0991 3.08994 L27 2.34652 L26.9009 1.6031 C25.2874 1.81822 23.6674 2.5458 22.2315 3.09621 C20.7327 3.67078 19.3925 4.07555 18.0991 3.9031 L18 4.64652 Z M27 2.34652 L27.0991 3.08994 C30.0333 2.69871 32.9667 2.69871 35.9009 3.08994 L36 2.34652 L36.0991 1.6031 C33.0333 1.19432 29.9667 1.19432 26.9009 1.6031 L27 2.34652 Z M36 2.34652 L35.9009 3.08994 C37.3049 3.27715 38.7141 3.81608 40.2522 4.35441 C41.7474 4.87773 43.3577 5.39652 45 5.39652 L45 4.64652 L45 3.89652 C43.6423 3.89652 42.2526 3.46531 40.7478 2.93862 C39.2859 2.42696 37.6951 1.81589 36.0991 1.6031 L36 2.34652 Z M45 4.64652 L45 5.39652 C46.6234 5.39652 48.5932 4.88908 50.2853 4.36266 C51.1415 4.09627 51.9488 3.81764 52.6273 3.58367 C53.3196 3.34495 53.8508 3.16253 54.1932 3.07119 L54 2.34652 L53.8068 1.62184 C53.3992 1.73051 52.8054 1.93559 52.1383 2.16561 C51.4575 2.40039 50.671 2.67176 49.8397 2.93037 C48.1568 3.45396 46.3766 3.89652 45 3.89652 L45 4.64652 Z" fill="#ff5601"/></svg>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "-6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "4px", background: "#1b8ce8" }} />
            </div>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box", marginLeft: "-6px" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "5px", background: "#1a3d6e", position: "relative" }}>
                <p style={{ position: "absolute", left: "4px", top: "4px", margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "13px", lineHeight: "12px", fontFamily: "'Geist'", fontSize: "9px", fontWeight: 600, color: "#ffffff" }}>HC</p>
              </div>
            </div>
          </div>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "12px", background: "#f4fcf7", boxShadow: "0 0 0 1.5px #ffffff", display: "flex", flexDirection: "row", padding: "1.5px 1.5px 1.5px 1.5px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "14px", fontFamily: "'Geist'", fontSize: "10px", fontWeight: 500, color: "#17a673", lineHeight: "12px" }}>PN</p>
            </div>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "63px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#384152", lineHeight: "20px" }}>Priya Shah</p>
          </div>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "72px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>22 min ago</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "4.58px", background: "#fffbf0", display: "flex", flexDirection: "row", padding: "2px 8px 2px 8px", gap: "3px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <Clock size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#d99a00", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "109px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#d99a00", lineHeight: "20px" }}>In review</p>
          </div>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "7px", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
            <Dots size={16} strokeWidth={2.25} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#6c6c6c", display: "block" }} />
          </div>
        </div>
      </div>
      <div style={{ alignSelf: "stretch", height: "60px", flexShrink: 0, boxShadow: "inset 0 -1px 0 0 #e9e9e9", display: "flex", flexDirection: "row", padding: "0px 6px 1px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "171px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{rows[4][0]}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "110px", fontFamily: "'Geist Mono'", fontSize: "13px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{rows[4][1]}</p>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "7px", background: "#ef0c78", boxShadow: "inset 0 0 0 1px #ffffff", display: "flex", flexDirection: "row", padding: "5px 9px 5px 9px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "27px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#ffffff", lineHeight: "20px" }}>Low</p>
          </div>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ width: "28px", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>22</p>
            <svg style={{ width: "56px", height: "20px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="56" height="20" viewBox="0 0 56 20" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 1 2)" d="M-0.317164 7.32036 C-0.692517 7.49553 -0.854802 7.94181 -0.679637 8.31716 C-0.504472 8.69252 -0.0581893 8.8548 0.317164 8.67964 L0 8 L-0.317164 7.32036 Z M53.6828 4.67964 C54.0582 4.8548 54.5045 4.69252 54.6796 4.31716 C54.8548 3.94181 54.6925 3.49553 54.3172 3.32036 L54 4 L53.6828 4.67964 Z M0 8 L0.317164 8.67964 C1.80744 7.98417 6.29971 5.98751 9.29821 4.68817 L9 4 L8.70179 3.31183 C5.70029 4.61249 1.19256 6.61583 -0.317164 7.32036 L0 8 Z M9 4 L9.29821 4.68817 C10.8415 4.0194 12.4423 2.96206 13.8656 2.16734 C15.3551 1.33573 16.7081 0.75 18 0.75 L18 0 L18 -0.75 C16.2919 -0.75 14.6449 0.0142667 13.1344 0.857656 C11.5577 1.73794 10.1585 2.6806 8.70179 3.31183 L9 4 Z M18 0 L18 0.75 C19.2589 0.75 20.5855 1.4507 22.1102 2.37825 C23.5502 3.25427 25.1811 4.34574 26.8296 4.73038 L27 4 L27.1704 3.26962 C25.8189 2.95426 24.4498 2.04573 22.8898 1.09675 C21.4145 0.199304 19.7411 -0.75 18 -0.75 L18 0 Z M27 4 L26.8296 4.73038 C29.9417 5.45654 33.0583 5.45654 36.1704 4.73038 L36 4 L35.8296 3.26962 C32.9417 3.94346 30.0583 3.94346 27.1704 3.26962 L27 4 Z M36 4 L36.1704 4.73038 C37.8189 4.34574 39.4498 3.25427 40.8898 2.37825 C42.4145 1.4507 43.7411 0.75 45 0.75 L45 0 L45 -0.75 C43.2589 -0.75 41.5855 0.199304 40.1102 1.09675 C38.5502 2.04573 37.1811 2.95426 35.8296 3.26962 L36 4 Z M45 0 L45 0.75 C46.2892 0.75 48.0117 1.4812 49.7058 2.39722 C50.5326 2.84434 51.3157 3.31409 51.9969 3.72281 C52.6589 4.11999 53.2633 4.48386 53.6828 4.67964 L54 4 L54.3172 3.32036 C53.9867 3.16614 53.4661 2.85501 52.7687 2.43657 C52.0905 2.02966 51.2799 1.54316 50.4192 1.07778 C48.7383 0.1688 46.7108 -0.75 45 -0.75 L45 0 Z" fill="#ff5601"/></svg>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "-6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "4px", background: "#1b8ce8" }} />
            </div>
          </div>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "12px", background: "#f4fcf7", boxShadow: "0 0 0 1.5px #ffffff", display: "flex", flexDirection: "row", padding: "1.5px 1.5px 1.5px 1.5px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "14px", fontFamily: "'Geist'", fontSize: "10px", fontWeight: 500, color: "#17a673", lineHeight: "12px" }}>PN</p>
            </div>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "63px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#384152", lineHeight: "20px" }}>Priya Shah</p>
          </div>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "45px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>1 h ago</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "4.58px", background: "#eff8ff", display: "flex", flexDirection: "row", padding: "2px 8px 2px 8px", gap: "3px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <Loader size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#1b8ce8", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "91px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#1b8ce8", lineHeight: "20px" }}>No action</p>
          </div>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "7px", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
            <Dots size={16} strokeWidth={2.25} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#6c6c6c", display: "block" }} />
          </div>
        </div>
      </div>
      <div style={{ alignSelf: "stretch", height: "60px", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 6px 0px 6px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
        <div style={{ width: "44px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "16px", height: "16px", flexShrink: 0, borderRadius: "4px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #dfe0e5, 0px 1px 2px 0px rgba(79, 79, 79, 0.12)", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }} />
        </div>
        <div style={{ flex: "1 1 0", minWidth: 0, alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "132px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>{rows[5][0]}</p>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "63px", fontFamily: "'Geist Mono'", fontSize: "13px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>{rows[5][1]}</p>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "7px", background: "#ff5601", boxShadow: "inset 0 0 0 1px #ffffff", display: "flex", flexDirection: "row", padding: "5px 9px 5px 9px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "52px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#ffffff", lineHeight: "20px" }}>Medium</p>
          </div>
        </div>
        <div style={{ width: "120px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <p style={{ width: "28px", flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre-wrap", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#15171c", lineHeight: "20px" }}>12</p>
            <svg style={{ width: "56px", height: "20px", flexShrink: 0, display: "block", lineHeight: 0, overflow: "visible" }} xmlns="http://www.w3.org/2000/svg" width="56" height="20" viewBox="0 0 56 20" fill="none" overflow="visible"><path transform="matrix(1 0 0 1 1 1.965)" d="M0 15.285 C-0.414214 15.285 -0.75 15.6208 -0.75 16.035 C-0.75 16.4492 -0.414214 16.785 0 16.785 L0 16.035 L0 15.285 Z M54 14.785 C54.4142 14.785 54.75 14.4492 54.75 14.035 C54.75 13.6208 54.4142 13.285 54 13.285 L54 14.035 L54 14.785 Z M0 16.035 L0 16.785 C0.0920394 16.785 0.253376 16.8082 0.51133 16.8731 C0.760912 16.9359 1.05242 17.0247 1.39489 17.131 C2.06566 17.3392 2.90133 17.6051 3.79041 17.7829 C5.55932 18.1367 7.7363 18.1814 9.50172 16.5925 L9 16.035 L8.49828 15.4775 C7.2637 16.5887 5.69068 16.6333 4.08459 16.3121 C3.28617 16.1524 2.52809 15.9121 1.83949 15.6984 C1.50227 15.5937 1.17268 15.4927 0.877342 15.4184 C0.590374 15.3462 0.282961 15.285 0 15.285 L0 16.035 Z M9 16.035 L9.50172 16.5925 C10.376 15.8056 11.1805 14.3818 11.9269 12.8174 C12.687 11.2242 13.4475 9.34861 14.1916 7.57518 C14.9433 5.78351 15.6775 4.09825 16.4023 2.82074 C16.7647 2.18197 17.109 1.67403 17.4325 1.31437 C17.766 0.943787 18.0142 0.801847 18.1704 0.765384 L18 0.0350033 L17.8296 -0.695378 C17.2358 -0.55684 16.734 -0.151905 16.3175 0.311101 C15.891 0.78504 15.4853 1.39741 15.0977 2.08052 C14.3225 3.44676 13.5567 5.2115 12.8084 6.99483 C12.0525 8.7964 11.313 10.6208 10.5731 12.1714 C9.81954 13.7508 9.12395 14.9144 8.49828 15.4775 L9 16.035 Z M18 0.0350033 L18.1704 0.765384 C18.4609 0.697609 18.9394 0.852257 19.6788 1.72109 C20.3733 2.53706 21.0912 3.74345 21.8416 5.11914 C22.5735 6.46098 23.3468 7.98482 24.0996 9.29595 C24.8502 10.6033 25.6507 11.8296 26.4983 12.5925 L27 12.035 L27.5017 11.4775 C26.8493 10.8904 26.1498 9.8542 25.4004 8.54906 C24.6532 7.24769 23.9265 5.80903 23.1584 4.40086 C22.4088 3.02656 21.6267 1.69545 20.8212 0.748914 C20.0606 -0.14475 19.0391 -0.977602 17.8296 -0.695378 L18 0.0350033 Z M27 12.035 L26.4983 12.5925 C29.6332 15.4139 32.7897 16.4677 35.9254 16.7813 L36 16.035 L36.0746 15.2887 C33.2103 15.0023 30.3668 14.0561 27.5017 11.4775 L27 12.035 Z M36 16.035 L35.9254 16.7813 C37.6006 16.9488 39.2374 16.4714 40.7372 15.9715 C42.2893 15.4541 43.6814 14.9206 45.0746 14.7813 L45 14.035 L44.9254 13.2887 C43.3186 13.4494 41.7107 14.0659 40.2628 14.5485 C38.7626 15.0486 37.3994 15.4212 36.0746 15.2887 L36 16.035 Z M45 14.035 L45.0746 14.7813 C48.0299 14.4858 52.4008 14.785 54 14.785 L54 14.035 L54 13.285 C52.5992 13.285 47.9701 12.9843 44.9254 13.2887 L45 14.035 Z" fill="#ff5601"/></svg>
          </div>
        </div>
        <div style={{ width: "100px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "-6px", justifyContent: "flex-start", alignItems: "flex-start", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "7px", background: "#ffffff", boxShadow: "inset 0 0 0 1px #ededed, 0px 0px 0px 2px #ffffff", display: "flex", flexDirection: "row", padding: "1px 1px 1px 1px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <div style={{ width: "13px", height: "13px", flexShrink: 0, borderRadius: "4px", background: "#1b8ce8" }} />
            </div>
          </div>
        </div>
        <div style={{ width: "160px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "row", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <div style={{ width: "24px", height: "24px", flexShrink: 0, borderRadius: "12px", background: "#fffbf0", boxShadow: "0 0 0 1.5px #ffffff", display: "flex", flexDirection: "row", padding: "1.5px 1.5px 1.5px 1.5px", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
              <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "15px", fontFamily: "'Geist'", fontSize: "10px", fontWeight: 500, color: "#d99a00", lineHeight: "12px" }}>EC</p>
            </div>
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "76px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#384152", lineHeight: "20px" }}>Elena Cho</p>
          </div>
        </div>
        <div style={{ width: "110px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "48px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#747474", lineHeight: "20px" }}>3 h ago</p>
        </div>
        <div style={{ width: "166px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ flexShrink: 0, borderRadius: "4.58px", background: "#eff8ff", display: "flex", flexDirection: "row", padding: "2px 8px 2px 8px", gap: "3px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
            <Loader size={12} strokeWidth={3} style={{ width: "12px", height: "12px", flexShrink: 0, color: "#1b8ce8", display: "block" }} />
            <p style={{ flexShrink: 0, margin: 0, textAlign: "left", whiteSpace: "pre", minWidth: "55px", fontFamily: "'Geist'", fontSize: "14px", fontWeight: 400, color: "#1b8ce8", lineHeight: "20px" }}>Waiting</p>
          </div>
        </div>
        <div style={{ width: "54px", alignSelf: "stretch", flexShrink: 0, display: "flex", flexDirection: "row", padding: "0px 12px 0px 12px", gap: "8px", justifyContent: "flex-start", alignItems: "center", boxSizing: "border-box" }}>
          <div style={{ width: "28px", height: "28px", flexShrink: 0, borderRadius: "7px", display: "flex", flexDirection: "row", justifyContent: "center", alignItems: "center", boxSizing: "border-box" }}>
            <Dots size={16} strokeWidth={2.25} style={{ width: "16px", height: "16px", flexShrink: 0, color: "#6c6c6c", display: "block" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
