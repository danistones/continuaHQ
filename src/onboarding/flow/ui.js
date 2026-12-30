import { j as e, r as p } from "./BrandMark.js";
function s(t) {
  return function ({ size: l = 24, strokeWidth: o = 1.5, ...i }) {
    const a =
      o == 1.5
        ? t
        : t.replace(
            /stroke-width="([\d.]+)"/g,
            (d, c) => `stroke-width="${(Number(c) * Number(o)) / 1.5}"`,
          );
    return e.jsx("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      width: l,
      height: l,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": true,
      ...i,
      dangerouslySetInnerHTML: { __html: a },
    });
  };
}
const y = s(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l18 0" /><path d="M3 10l18 0" /><path d="M5 6l7 -3l7 3" /><path d="M4 10l0 11" /><path d="M20 10l0 11" /><path d="M8 14l0 3" /><path d="M12 14l0 3" /><path d="M16 14l0 3" /></g>',
);
const b = s(
  '<path d="M5 13A2 2 0 0 1 7 11H17A2 2 0 0 1 19 13V19A2 2 0 0 1 17 21H7A2 2 0 0 1 5 19V13" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 16A1 1 0 1 0 13 16 1 1 0 0 0 11 16"/></g><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11V7A4 4 0 1 1 16 7V11"/></g>',
);
const C = s(
  '<path d="M9 5A2 2 0 0 1 11 3H13A2 2 0 0 1 15 5 2 2 0 0 1 13 7H11A2 2 0 0 1 9 5" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" /><path d="M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2" /></g>',
);
const v = s(
  '<path d="M17 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3H14L19 8V19A2 2 0 0 1 17 21" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3V7A1 1 0 0 0 15 8H19"/><path d="M12 11V17"/><path d="M9.5 13.5L12 11 14.5 13.5"/></g>',
);
const w = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6l6 6" /></g>',
);
const A = s(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 21h-5.5a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v6" /><path d="M16 3v4" /><path d="M8 3v4" /><path d="M4 11h16" /><path d="M15 19l2 2l4 -4" /></g>',
);
const L = s(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19l16 0" /><path d="M4 15l4 -6l4 2l4 -5l4 4" /></g>',
);
const H = s(
  '<path d="M11 15V21H12A2 2 0 0 0 14 19V17A2 2 0 0 0 12 15H11" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6" /><path d="M17 18h2" /><path d="M20 15h-3v6" /><path d="M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1" /></g>',
);
const B = s(
  '<path d="M17.657 16.657L13.414 20.9A2 2 0 0 1 10.587 20.9L6.343 16.656999999999996A8 8 0 1 1 17.657 16.656999999999996" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11A3 3 0 1 0 15 11 3 3 0 0 0 9 11"/></g>',
);
const V = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" /><path d="M13.5 6.5l4 4" /></g>',
);
const F = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7l16 0" /><path d="M10 11l0 6" /><path d="M14 11l0 6" /><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" /><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" /></g>',
);
const N = s(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 0 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7V12L15 15"/></g>',
);
const S = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14l11 -11" /><path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5" /></g>',
);
const Q = s(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 0 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V12"/><path d="M12 16H12.01"/></g>',
);
const P = s(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 1 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12L11 14 15 10"/></g>',
);
const U = s(
  '<path d="M10.325 4.317C10.751 2.561 13.248999999999999 2.561 13.674999999999999 4.317A1.724 1.724 0 0 0 16.247999999999998 5.383C17.790999999999997 4.443 19.557999999999996 6.209 18.618 7.753A1.724 1.724 0 0 0 19.683 10.325C21.439 10.751 21.439 13.248999999999999 19.683 13.674999999999999A1.724 1.724 0 0 0 18.617 16.247999999999998C19.557000000000002 17.790999999999997 17.791 19.557999999999996 16.247 18.618A1.724 1.724 0 0 0 13.675 19.683C13.249 21.439 10.751000000000001 21.439 10.325000000000001 19.683A1.724 1.724 0 0 0 7.752000000000001 18.617C6.2090000000000005 19.557000000000002 4.442 17.791 5.382000000000001 16.247A1.724 1.724 0 0 0 4.317 13.675C2.561 13.249 2.561 10.751000000000001 4.317 10.325000000000001A1.724 1.724 0 0 0 5.383 7.752000000000001C4.443 6.2090000000000005 6.209 4.442 7.753 5.382000000000001 8.753 5.99 10.049 5.452000000000001 10.325 4.317" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12A3 3 0 1 0 15 12 3 3 0 0 0 9 12"/></g>',
);
const T = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /><path d="M12 9h.01" /><path d="M11 12h1v4h1" /></g>',
);
const I = s(
  '<path d="M3 19A9 9 0 0 1 12 19A9 9 0 0 1 21 19L21 6A9 9 0 0 0 12 6A9 9 0 0 0 3 6L3 19Z" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6L12 19"/></g>',
);
const _ = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6" /></g>',
);
const D = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1" /><path d="M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415" /><path d="M16 5l3 3" /></g>',
);
const Z = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.615 20h-2.615a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8" /><path d="M14 19l2 2l4 -4" /><path d="M9 8h4" /><path d="M9 12h2" /></g>',
);
const E = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" /><path d="M9 12l2 2l4 -4" /></g>',
);
const R = s(
  '<path d="M8 7A4 4 0 1 0 16 7 4 4 0 0 0 8 7" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V19A4 4 0 0 1 10 15H14"/><path d="M15 19L17 21 21 17"/></g>',
);
const z = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l-8 4l8 4l8 -4l-8 -4" /><path d="M4 12l8 4l8 -4" /><path d="M4 16l8 4l8 -4" /></g>',
);
const $ = s(
  '<path d="M10.363 3.591L2.2569999999999997 17.125A1.914 1.914 0 0 0 3.893 19.996H20.107A1.914 1.914 0 0 0 21.743 17.125999999999998L13.636999999999999 3.589999999999998A1.914 1.914 0 0 0 10.363 3.589999999999998" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9V13"/><path d="M12 16H12.01"/></g>',
);
const q = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /><path d="M21 21v-2a4 4 0 0 0 -3 -3.85" /></g>',
);
const O = s(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" /></g>',
);
const G = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3 8l4 -16l3 8h4" /></g>',
);
const W = s(
  '<path d="M17 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3H14L19 8V19A2 2 0 0 1 17 21" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3V7A1 1 0 0 0 15 8H19"/></g>',
);
const J = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M12 21h-5a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v4.5" /><path d="M14 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0" /><path d="M18.5 19.5l2.5 2.5" /></g>',
);
const K = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" /><path d="M12 11v6" /><path d="M9.5 13.5l2.5 -2.5l2.5 2.5" /></g>',
);
const X = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6 -6l6 6" /></g>',
);
const Y = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" /><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" /></g>',
);
const e1 = s(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6l0 -3" /><path d="M16.25 7.75l2.15 -2.15" /><path d="M18 12l3 0" /><path d="M16.25 16.25l2.15 2.15" /><path d="M12 18l0 3" /><path d="M7.75 16.25l-2.15 2.15" /><path d="M6 12l-3 0" /><path d="M7.75 7.75l-2.15 -2.15" /></g>',
);
const t1 = s(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 0 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V16.01"/><path d="M12 13A2 2 0 0 0 12.914 9.218 1.98 1.98 0 0 0 10.5 9.701"/></g>',
);
const r1 = s(
  '<path d="M4 5A1 1 0 0 1 5 4H9A1 1 0 0 1 10 5V9A1 1 0 0 1 9 10H5A1 1 0 0 1 4 9L4 5" fill="currentColor" fill-opacity="0.4"/><path d="M14 5A1 1 0 0 1 15 4H19A1 1 0 0 1 20 5V9A1 1 0 0 1 19 10H15A1 1 0 0 1 14 9L14 5" fill="currentColor" fill-opacity="0.4"/><path d="M4 15A1 1 0 0 1 5 14H9A1 1 0 0 1 10 15V19A1 1 0 0 1 9 20H5A1 1 0 0 1 4 19L4 15" fill="currentColor" fill-opacity="0.4"/><path d="M14 15A1 1 0 0 1 15 14H19A1 1 0 0 1 20 15V19A1 1 0 0 1 19 20H15A1 1 0 0 1 14 19L14 15" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /></g>',
);
const n1 = s(
  '<path d="M19.5027 9.96958C20.7073 10.4588 20.6154 12.1941 19.3658 12.5533L13.0605 14.3658 10.1807 20.2606C9.60996 21.4288 7.88499 21.218 7.6124 19.9468L4.67677 6.25646C4.44638 5.18204 5.5121 4.2878 6.53019 4.70126L19.5027 9.96958Z" fill="currentColor" fill-opacity="0.4"/>',
);
const o1 = s(
  '<path d="M12 3A12 12 0 0 0 20.5 6 12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3" fill="currentColor" fill-opacity="0.4"/>',
);
const s1 = s(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l11 0" /><path d="M9 12l11 0" /><path d="M9 18l11 0" /><path d="M5 6l0 .01" /><path d="M5 12l0 .01" /><path d="M5 18l0 .01" /></g>',
);
const r = (t) => e.jsx("path", { d: t });
const g = {
  Phone: {
    body: r(
      "M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2",
    ),
  },
  Pause: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", { x: "14", y: "3", width: "5", height: "18", rx: "1" }),
        e.jsx("rect", { x: "5", y: "3", width: "5", height: "18", rx: "1" }),
      ],
    }),
  },
  Play: {
    body: r(
      "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",
    ),
  },
  CursorPointerBulk: { body: e.jsx(n1, {}) },
  ListBulk: { body: e.jsx(s1, {}) },
  ShieldBulk: { body: e.jsx(o1, {}) },
  LayoutGridBulk: { body: e.jsx(r1, {}) },
  ClipboardBulk: { body: e.jsx(C, {}) },
  BookBulk: { body: e.jsx(I, {}) },
  BuildingBankBulk: { body: e.jsx(y, {}) },
  HelpCircleBulk: { body: e.jsx(t1, {}) },
  Activity: { body: e.jsx(G, {}) },
  ChartLineBulk: { body: e.jsx(L, {}) },
  Checklist: { body: e.jsx(Z, {}) },
  FileUpload: { body: e.jsx(K, {}) },
  FileTypePdfBulk: { body: e.jsx(H, {}) },
  CircleCheck: { body: e.jsx(E, {}) },
  CircleCheckBulk: { body: e.jsx(P, {}) },
  FileBulk: { body: e.jsx(W, {}) },
  FileSearch: { body: e.jsx(J, {}) },
  Edit: { body: e.jsx(D, {}) },
  Pencil: { body: e.jsx(V, {}) },
  AlertCircleBulk: { body: e.jsx(Q, {}) },
  InfoCircle: { body: e.jsx(T, {}) },
  ClockBulk: { body: e.jsx(N, {}) },
  Refresh: { body: e.jsx(Y, {}) },
  Users: { body: e.jsx(q, {}) },
  SettingsBulk: { body: e.jsx(U, {}) },
  Loader: { body: e.jsx(e1, {}) },
  Trash: { body: e.jsx(F, {}) },
  Send: { body: e.jsx(S, {}) },
  ChevronUp: { body: e.jsx(X, {}) },
  ChevronLeft: { body: e.jsx(w, {}) },
  ArrowUpDownBulk: { body: e.jsx(O, {}) },
  Stack2: { body: e.jsx(z, {}) },
  LockBulk: { body: e.jsx(b, {}) },
  Eye: { body: e.jsx(_, {}) },
  FileUploadBulk: { body: e.jsx(v, {}) },
  MapPinBulk: { body: e.jsx(B, {}) },
  CalendarCheckBulk: { body: e.jsx(A, {}) },
  UserCheckBulk: { body: e.jsx(R, {}) },
  AlertTriangleBulk: { body: e.jsx($, {}) },
  home: {
    body: e.jsxs(e.Fragment, {
      children: [
        r(
          "M3.75 10.25 L12 3.75 L20.25 10.25 V18.25 Q20.25 20.25 18.25 20.25 H5.75 Q3.75 20.25 3.75 18.25 Z",
        ),
        r(
          "M9.75 20.25 V15.75 Q9.75 13.75 12 13.75 Q14.25 13.75 14.25 15.75 V20.25",
        ),
      ],
    }),
  },
  search: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("circle", { cx: "11", cy: "11", r: "6.25" }),
        r("M15.75 15.75 L20.25 20.25"),
      ],
    }),
  },
  bell: {
    body: e.jsxs(e.Fragment, {
      children: [
        r(
          "M6.25 16.5 V11 A5.75 5.75 0 0 1 17.75 11 V16.5 L19.25 18.25 H4.75 Z",
        ),
        r("M10 20.75 H14"),
        r("M12 3.75 V5.25"),
      ],
    }),
  },
  "chart-capsule": {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "4.75",
          y: "13.25",
          width: "3.5",
          height: "7",
          rx: "1.75",
        }),
        e.jsx("rect", {
          x: "10.25",
          y: "8.75",
          width: "3.5",
          height: "11.5",
          rx: "1.75",
        }),
        e.jsx("rect", {
          x: "15.75",
          y: "3.75",
          width: "3.5",
          height: "16.5",
          rx: "1.75",
        }),
      ],
    }),
  },
  invoice: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "4.75",
          y: "2.75",
          width: "14.5",
          height: "18.5",
          rx: "2",
        }),
        r("M8.5 7.75 H15.5"),
        r("M8.5 11.75 H15.5"),
        r("M8.5 15.75 H12.5"),
      ],
    }),
  },
  "invoice-add": {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "4.75",
          y: "2.75",
          width: "14.5",
          height: "18.5",
          rx: "2",
        }),
        r("M8.5 7.75 H15.5"),
        r("M8.5 11.75 H13"),
      ],
    }),
    badge: "plus",
  },
  user: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("circle", { cx: "12", cy: "8", r: "3.75" }),
        r("M4.75 20.25 Q4.75 14.25 12 14.25 Q19.25 14.25 19.25 20.25 Z"),
      ],
    }),
  },
  "user-check": {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("circle", { cx: "11", cy: "8", r: "3.75" }),
        r("M3.75 20.25 Q3.75 14.25 11 14.25 Q18.25 14.25 18.25 20.25 Z"),
      ],
    }),
    badge: "check",
  },
  sliders: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("circle", { cx: "8", cy: "7", r: "2.25" }),
        e.jsx("circle", { cx: "16", cy: "17", r: "2.25" }),
        r("M3.75 7 H5.75"),
        r("M10.25 7 H20.25"),
        r("M3.75 17 H13.75"),
        r("M18.25 17 H20.25"),
      ],
    }),
  },
  calendar: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "3.75",
          y: "4.75",
          width: "16.5",
          height: "15.5",
          rx: "2",
        }),
        r("M3.75 9.75 H20.25"),
        r("M8 2.75 V6.25"),
        r("M16 2.75 V6.25"),
      ],
    }),
  },
  "calendar-check": {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "3.75",
          y: "4.75",
          width: "16.5",
          height: "15.5",
          rx: "2",
        }),
        r("M3.75 9.75 H20.25"),
        r("M8 2.75 V6.25"),
        r("M16 2.75 V6.25"),
      ],
    }),
    badge: "check",
  },
  wallet: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "3.75",
          y: "5.75",
          width: "16.5",
          height: "13.5",
          rx: "2",
        }),
        r(
          "M14.5 10.75 H20.25 V14.25 H14.5 Q12.75 14.25 12.75 12.5 Q12.75 10.75 14.5 10.75 Z",
        ),
      ],
    }),
  },
  "credit-card": {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "2.75",
          y: "5.25",
          width: "18.5",
          height: "13.5",
          rx: "2",
        }),
        r("M2.75 9.75 H21.25"),
        r("M6.25 15 H9.25"),
      ],
    }),
  },
  mail: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "2.75",
          y: "4.75",
          width: "18.5",
          height: "14.5",
          rx: "2",
        }),
        r("M6.25 8.75 L12 12.75 L17.75 8.75"),
      ],
    }),
  },
  chat: {
    body: e.jsxs(e.Fragment, {
      children: [
        r(
          "M4.75 5.75 Q4.75 3.75 6.75 3.75 H17.25 Q19.25 3.75 19.25 5.75 V14.25 Q19.25 16.25 17.25 16.25 H10.25 L6.25 19.75 V16.25 Q4.75 16.25 4.75 14.25 Z",
        ),
        r("M8.5 8.25 H15.5"),
        r("M8.5 11.75 H13"),
      ],
    }),
  },
  folder: {
    body: e.jsxs(e.Fragment, {
      children: [
        r(
          "M2.75 7 Q2.75 4.75 5 4.75 H9.25 L11.25 6.75 H19 Q21.25 6.75 21.25 9 V17 Q21.25 19.25 19 19.25 H5 Q2.75 19.25 2.75 17 Z",
        ),
        r("M2.75 10.25 H21.25"),
      ],
    }),
  },
  layers: {
    body: e.jsxs(e.Fragment, {
      children: [
        r("M12 3.75 L20.25 8 L12 12.25 L3.75 8 Z"),
        r("M3.75 12 L12 16.25 L20.25 12"),
        r("M3.75 16 L12 20.25 L20.25 16"),
      ],
    }),
  },
  lock: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "4.75",
          y: "10.25",
          width: "14.5",
          height: "10",
          rx: "2",
        }),
        r("M12 14.25 V16.25"),
        r("M8 10.25 V7.75 A4 4 0 0 1 16 7.75 V10.25"),
      ],
    }),
  },
  download: {
    body: e.jsxs(e.Fragment, {
      children: [
        r("M12 3.75 V14.75"),
        r("M8.25 11 L12 14.75 L15.75 11"),
        r(
          "M3.75 15.5 V18.25 Q3.75 20.25 5.75 20.25 H18.25 Q20.25 20.25 20.25 18.25 V15.5",
        ),
      ],
    }),
  },
  sparkle: {
    body: e.jsxs(e.Fragment, {
      children: [
        r(
          "M11 4.75 C11.6 9.6 13.4 11.4 18.25 12 C13.4 12.6 11.6 14.4 11 19.25 C10.4 14.4 8.6 12.6 3.75 12 C8.6 11.4 10.4 9.6 11 4.75 Z",
        ),
        r("M18.5 3.75 V7.25"),
        r("M16.75 5.5 H20.25"),
      ],
    }),
  },
  reload: {
    body: e.jsxs(e.Fragment, {
      children: [
        r(
          "M19.933 13.041a8 8 0 1 1 -9.925 -8.788c3.899 -1 7.935 1.007 9.425 4.747",
        ),
        r("M20 4v5h-5"),
      ],
    }),
  },
  "chevron-left": { body: r("M14 7.75 L9.75 12 L14 16.25") },
  "chevron-down": { body: r("M7.75 10 L12 14.25 L16.25 10") },
  "chevron-right": { body: r("M10 7.75 L14.25 12 L10 16.25") },
  plus: {
    body: e.jsxs(e.Fragment, {
      children: [r("M12 5.75 V18.25"), r("M5.75 12 H18.25")],
    }),
  },
  check: { body: r("M5.75 12.5 L10 16.5 L18.25 7.75") },
  x: {
    body: e.jsxs(e.Fragment, {
      children: [r("M7 7 L17 17"), r("M17 7 L7 17")],
    }),
  },
  link: {
    body: r(
      "M9 15l6 -6 M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464 M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463",
    ),
  },
  "arrow-up-right": {
    body: e.jsxs(e.Fragment, {
      children: [r("M7.75 16.25 L16.25 7.75"), r("M9.25 7.75 H16.25 V14.75")],
    }),
  },
  "more-horizontal": {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("circle", { cx: "6", cy: "12", r: "0.75" }),
        e.jsx("circle", { cx: "12", cy: "12", r: "0.75" }),
        e.jsx("circle", { cx: "18", cy: "12", r: "0.75" }),
      ],
    }),
  },
  copy: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "8.75",
          y: "8.75",
          width: "11.5",
          height: "11.5",
          rx: "2",
        }),
        r(
          "M15.25 8.75 V5.75 Q15.25 3.75 13.25 3.75 H5.75 Q3.75 3.75 3.75 5.75 V13.25 Q3.75 15.25 5.75 15.25 H8.75",
        ),
      ],
    }),
  },
  code: {
    body: e.jsxs(e.Fragment, {
      children: [
        r("M8.25 7.75 L3.75 12 L8.25 16.25"),
        r("M15.75 7.75 L20.25 12 L15.75 16.25"),
        r("M13.25 4.75 L10.75 19.25"),
      ],
    }),
  },
  image: {
    body: e.jsxs(e.Fragment, {
      children: [
        e.jsx("rect", {
          x: "3.75",
          y: "4.75",
          width: "16.5",
          height: "14.5",
          rx: "2",
        }),
        e.jsx("circle", { cx: "9", cy: "10", r: "1.75" }),
        r("M3.75 16.5 L8.75 13.25 L12.25 15.75 L15.75 12.25 L20.25 16"),
      ],
    }),
  },
};
const M1 = Object.keys(g);
function h({ name: t, size: n = 20, strokeWidth: l = 1.5, ...o }) {
  const i = g[t],
    a = p.useId();
  return e.jsx("svg", {
    width: n,
    height: n,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: l,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    ...o,
    children: i.badge
      ? e.jsxs(e.Fragment, {
          children: [
            e.jsxs("mask", {
              id: a,
              children: [
                e.jsx("rect", { width: "24", height: "24", fill: "#fff" }),
                e.jsx("circle", { cx: "18", cy: "18", r: "5", fill: "#000" }),
              ],
            }),
            e.jsx("g", { mask: `url(#${a})`, children: i.body }),
            i.badge === "plus"
              ? e.jsxs(e.Fragment, {
                  children: [r("M18 15.5 V20.5"), r("M15.5 18 H20.5")],
                })
              : r("M15.75 18.25 L17.25 19.75 L20.25 16.5"),
          ],
        })
      : i.body,
  });
}
function f(...t) {
  return t.filter(Boolean).join(" ");
}
const l1 = {
  neutral: "bg-fu-hover text-fu-body border-fu-line",
  accent:
    "bg-fu-accent-soft text-fu-accent-text border-[color-mix(in_srgb,var(--fu-accent)_18%,transparent)]",
  positive:
    "bg-fu-positive-soft text-fu-positive-text border-[color-mix(in_srgb,var(--fu-positive)_18%,transparent)]",
  negative:
    "bg-fu-negative-soft text-fu-negative-text border-[color-mix(in_srgb,var(--fu-negative)_18%,transparent)]",
  warning:
    "bg-fu-warning-soft text-fu-warning-text border-[color-mix(in_srgb,var(--fu-warning)_20%,transparent)]",
};
function j({ tone: t = "neutral", className: n, ...l }) {
  return e.jsx("span", {
    className: f(
      "inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-xs font-medium",
      l1[t],
      n,
    ),
    ...l,
  });
}
const i1 =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-fu-sm font-medium tracking-[-0.01em] transition-[background,box-shadow,transform,color] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fu-accent";
const a1 = {
  primary:
    "text-white shadow-fu-button [background:var(--fu-primary-grad)] hover:brightness-110",
  accent:
    "text-fu-accent-ink shadow-fu-button [background:var(--fu-accent-grad)] hover:brightness-105",
  secondary:
    "border border-fu-line-strong bg-fu-surface text-fu-ink hover:bg-fu-hover",
  ghost: "text-fu-body hover:bg-fu-hover",
  danger: "bg-fu-negative text-white hover:brightness-105",
};
const d1 = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-[15px]",
};
function x({
  variant: t = "primary",
  size: n = "md",
  leading: l,
  trailing: o,
  className: i,
  children: a,
  ...d
}) {
  return e.jsxs("button", {
    "data-fu-button": t,
    className: f(i1, a1[t], d1[n], i),
    ...d,
    children: [l, a, o],
  });
}
function c1({ icon: t = "folder", title: n, description: l, action: o }) {
  return e.jsxs("div", {
    className:
      "flex w-full flex-col items-center rounded-fu-lg border border-dashed border-fu-line-strong bg-fu-sunken px-6 py-10 text-center",
    children: [
      e.jsx("span", {
        className:
          "relative mb-4 flex size-12 items-center justify-center rounded-fu-md border border-fu-line bg-fu-surface text-fu-ink shadow-fu-card",
        children: e.jsx(h, { name: t, size: 22 }),
      }),
      e.jsx("h3", {
        className: "text-[15px] font-medium tracking-[-0.01em] text-fu-ink",
        children: n,
      }),
      e.jsx("p", {
        className: "mt-1 max-w-72 text-[13px] leading-relaxed text-fu-muted",
        children: l,
      }),
      o && e.jsx("div", { className: "mt-5", children: o }),
    ],
  });
}
function k(t, n, l = "#ffffff") {
  const o = (d) => [1, 3, 5].map((c) => parseInt(d.slice(c, c + 2), 16)),
    i = o(t),
    a = o(l);
  return (
    "#" +
    i
      .map((d, c) =>
        Math.round(d + (a[c] - d) * n)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function h1(t, n) {
  return (
    "color-mix(in srgb, " +
    t +
    ", var(--fu-mix, #ffffff) " +
    Math.round(n * 1e3) / 10 +
    "%)"
  );
}
function u1({
  value: t,
  max: n = 100,
  pills: l = 24,
  color: o = "#fd4b23",
  label: i = "Execution capacity",
}) {
  const a = Math.round((t / n) * l);
  return e.jsxs("div", {
    className: "w-full",
    children: [
      e.jsxs("div", {
        className: "sr-only mb-2 flex items-baseline justify-between",
        children: [
          e.jsx("span", {
            className: "text-[13px] text-fu-muted",
            children: i,
          }),
          e.jsxs("span", {
            className: "text-sm font-medium tabular-nums text-fu-ink",
            children: [
              t,
              e.jsxs("span", {
                className: "text-fu-faint",
                children: [" / ", n],
              }),
            ],
          }),
        ],
      }),
      e.jsx("div", {
        className: "flex h-[7px] gap-[5px]",
        role: "meter",
        "aria-valuenow": t,
        "aria-valuemin": 0,
        "aria-valuemax": n,
        "aria-label": i,
        children: Array.from({ length: l }, (d, c) =>
          e.jsx(
            "span",
            {
              className: "flex-1 rounded-full",
              style:
                c < a
                  ? {
                      background:
                        "linear-gradient(" + k(o, 0.13) + "," + o + ")",
                      boxShadow:
                        "inset 0 0 0 1px " +
                        k(o, 0.22, "#000000") +
                        "55, inset 0 1px 0 #ffffff4d",
                    }
                  : { background: h1(o, 0.89) },
            },
            c,
          ),
        ),
      }),
    ],
  });
}
const p1 = p.createContext({ save: async () => false, notify: () => {} });
const m1 = () => p.useContext(p1);
const x1 = (t) => {
  location.hash = "/" + t;
};
const y1 = (t) => t.map((n) => ({ label: n, value: n }));
const u = (t, n = true) =>
  new Date(typeof t == "string" ? t + "T12:00:00" : t).toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: n ? "numeric" : void 0 },
  );
const k1 = (t) =>
  u(t, false) +
  " \xB7 " +
  new Date(t).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
const g1 = "#574ce6";
function M({ title: t, action: n, children: l, cls: o = "" }) {
  return e.jsxs("section", {
    "data-ingot-surface": "",
    className: "panel " + o,
    children: [
      t &&
        e.jsxs("div", {
          className: "between panel-head",
          children: [e.jsx("h2", { children: t }), n],
        }),
      l,
    ],
  });
}
function m({ icon: t, tone: n = "" }) {
  return e.jsx("span", {
    className: "tile " + n,
    children: e.jsx(h, { name: t, size: 21, strokeWidth: 1.65 }),
  });
}
function f1({ label: t }) {
  const n = [
    "Complete",
    "Approved",
    "Admitted",
    "Attached",
    "Open",
    "Done",
  ].includes(t)
    ? "positive"
    : [
          "Missing",
          "Changes requested",
          "Replace",
          "Not admitted",
          "Paused",
        ].includes(t)
      ? "negative"
      : ["In progress", "Pending review", "Waitlisted", "Incomplete"].includes(
            t,
          )
        ? "warning"
        : ["Under review", "Submitted", "Ready", "Current"].includes(t)
          ? "accent"
          : "neutral";
  return e.jsx(j, { className: "state", tone: n, children: t });
}
function b1({ onClick: t, children: n, disabled: l = false }) {
  return e.jsx("div", {
    className: "actions",
    children: e.jsx(x, { disabled: l, onClick: t, children: n }),
  });
}
function C1({ rows: t = 3 }) {
  return e.jsx("div", {
    "aria-label": "Loading",
    role: "status",
    className: "skeleton",
    children: Array.from({ length: t }, (n, l) =>
      e.jsxs(
        "div",
        {
          className: "item",
          children: [
            e.jsx("span", {}),
            e.jsxs("div", { children: [e.jsx("i", {}), e.jsx("i", {})] }),
          ],
        },
        l,
      ),
    ),
  });
}
function v1({
  retry: t,
  detail: n = "There was a problem loading this section.",
}) {
  return e.jsx("div", {
    role: "alert",
    className: "retry",
    children: e.jsx(c1, {
      icon: "AlertCircleBulk",
      title: "Something went wrong",
      description: n,
      action: e.jsx(x, {
        onClick: t,
        leading: e.jsx(h, { name: "Refresh", size: 17 }),
        children: "Try again",
      }),
    }),
  });
}
function w1({ rows: t, label: n = "Application checklist" }) {
  const l = t.filter((o) => o.status === "Complete").length;
  return e.jsxs(M, {
    title: n,
    cls: "checklist",
    action: e.jsxs("span", {
      className: "small",
      children: [l, " of ", t.length, " complete"],
    }),
    children: [
      e.jsx(u1, {
        value: l,
        max: t.length,
        label: n,
        pills: t.length,
        color: g1,
      }),
      e.jsx("div", {
        className: "rows",
        children: t.map((o, i) =>
          e.jsxs(
            "button",
            {
              className: "item hit",
              onClick: o.action,
              children: [
                e.jsx(m, {
                  icon: o.icon,
                  tone: ["violet", "blue", "orange", "cyan", "slate"][i % 5],
                }),
                e.jsxs("span", {
                  className: "grow",
                  children: [
                    e.jsx("strong", { children: o.label }),
                    o.detail && e.jsx("small", { children: o.detail }),
                  ],
                }),
                e.jsx(f1, { label: o.status }),
                e.jsx(h, { name: "chevron-right", className: "chev" }),
              ],
            },
            o.label,
          ),
        ),
      }),
    ],
  });
}
function A1({ events: t }) {
  return e.jsx("div", {
    className: "rows",
    children: t.map((n) =>
      e.jsxs(
        "div",
        {
          className: "item",
          children: [
            e.jsx(m, {
              tone: "violet",
              icon: n.title.includes("approved") ? "CircleCheck" : "Activity",
            }),
            e.jsxs("div", {
              className: "grow",
              children: [
                e.jsx("strong", { children: n.title }),
                e.jsx("small", { children: n.detail }),
              ],
            }),
            e.jsx("small", { children: k1(n.at) }),
          ],
        },
        n.at,
      ),
    ),
  });
}
function L1({ record: t }) {
  const n = ["Submitted", "Changes requested", "Under review"].includes(
    t.status,
  )
    ? t.status === "Submitted"
      ? 1
      : 2
    : t.status === "In progress"
      ? 0
      : 3;
  return e.jsx("div", {
    className: "timeline",
    children: [
      "In progress",
      "Submitted",
      t.status === "Changes requested" ? t.status : "Under review",
      "Decision",
    ].map((l, o) =>
      e.jsxs(
        "div",
        {
          className: o < n || n === 3 ? "done" : o === n ? "active" : "",
          children: [
            e.jsx("span", {
              children:
                o < n || n === 3
                  ? e.jsx(h, { name: "check", size: 16, strokeWidth: 2.5 })
                  : null,
            }),
            e.jsx("strong", { children: n === 3 && o === 3 ? t.status : l }),
          ],
        },
        l,
      ),
    ),
  });
}
function H1({ p: t, full: n = false }) {
  const l = [
    [t.deadline, "Application deadline", "Submit by 11:59 PM PT"],
    [t.review, "Application review begins", "Document and course checks"],
    [t.decision, "Decisions released", "Check your application status"],
  ];
  return e.jsx(M, {
    title: n ? "Fall 2027 admissions" : "Upcoming dates",
    cls: "dates",
    action: n
      ? e.jsx(j, { children: "Simulated dates" })
      : e.jsx(x, {
          variant: "ghost",
          className: "link",
          onClick: () => x1("student/dates"),
          children: "View all",
        }),
    children: l.map(([o, i, a], d) =>
      e.jsxs(
        "div",
        {
          className: "item",
          children: [
            e.jsxs("span", {
              className: "date-tile",
              children: [
                e.jsx("b", { children: u(o, false).split(" ")[0] }),
                Number(o.slice(-2)),
              ],
            }),
            e.jsxs("div", {
              children: [
                e.jsx("strong", { children: i }),
                e.jsx("small", {
                  children: n
                    ? u(o) + " \xB7 " + a
                    : d === 0
                      ? "11:59 PM PT"
                      : a,
                }),
              ],
            }),
          ],
        },
        o,
      ),
    ),
  });
}
export {
  A1 as A,
  j as B,
  w1 as C,
  H1 as D,
  c1 as E,
  h as I,
  M as P,
  v1 as R,
  C1 as S,
  m as T,
  x as a,
  u1 as b,
  f as c,
  L1 as d,
  f1 as e,
  u as f,
  x1 as g,
  b1 as h,
  p1 as i,
  g1 as j,
  M1 as k,
  k as m,
  y1 as o,
  k1 as t,
  m1 as u,
};
