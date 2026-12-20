// Original Ingot Icons from Loopo MIT blocks.
import type { SVGProps } from "react";

// Ingot Icons used here, inlined so this file needs no icon package.
function icon(body: string) {
  return function Icon({
    size = 24,
    strokeWidth = 1.5,
    ...p
  }: { size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
    const html =
      strokeWidth == 1.5
        ? body
        : body.replace(
            /stroke-width="([\d.]+)"/g,
            (_, w) =>
              `stroke-width="${(Number(w) * Number(strokeWidth)) / 1.5}"`,
          );
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden
        {...p}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  };
}
// blocks/wallet-card.tsx
export const BuildingBankBulk = icon(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l18 0" /><path d="M3 10l18 0" /><path d="M5 6l7 -3l7 3" /><path d="M4 10l0 11" /><path d="M20 10l0 11" /><path d="M8 14l0 3" /><path d="M12 14l0 3" /><path d="M16 14l0 3" /></g>',
);
// blocks/save-view-modal.tsx
export const LockBulk = icon(
  '<path d="M5 13A2 2 0 0 1 7 11H17A2 2 0 0 1 19 13V19A2 2 0 0 1 17 21H7A2 2 0 0 1 5 19V13" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 16A1 1 0 1 0 13 16 1 1 0 0 0 11 16"/></g><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11V7A4 4 0 1 1 16 7V11"/></g>',
);
// blocks/add-contacts-modal.tsx
export const ClipboardBulk = icon(
  '<path d="M9 5A2 2 0 0 1 11 3H13A2 2 0 0 1 15 5 2 2 0 0 1 13 7H11A2 2 0 0 1 9 5" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2" /><path d="M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2" /></g>',
);
// blocks/search-row.tsx
export const FileUploadBulk = icon(
  '<path d="M17 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3H14L19 8V19A2 2 0 0 1 17 21" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3V7A1 1 0 0 0 15 8H19"/><path d="M12 11V17"/><path d="M9.5 13.5L12 11 14.5 13.5"/></g>',
);
// blocks/reschedule-popover.tsx
export const ChevronLeft = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6l6 6" /></g>',
);
// blocks/flows-table.tsx
export const CalendarCheckBulk = icon(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 21h-5.5a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v6" /><path d="M16 3v4" /><path d="M8 3v4" /><path d="M4 11h16" /><path d="M15 19l2 2l4 -4" /></g>',
);
// blocks/template-campaign-performance.tsx
export const ChartLineBulk = icon(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19l16 0" /><path d="M4 15l4 -6l4 2l4 -5l4 4" /></g>',
);
// blocks/share-card.tsx
export const FileTypePdfBulk = icon(
  '<path d="M11 15V21H12A2 2 0 0 0 14 19V17A2 2 0 0 0 12 15H11" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" /><path d="M5 18h1.5a1.5 1.5 0 0 0 0 -3h-1.5v6" /><path d="M17 18h2" /><path d="M20 15h-3v6" /><path d="M11 15v6h1a2 2 0 0 0 2 -2v-2a2 2 0 0 0 -2 -2h-1" /></g>',
);
// blocks/segments-table.tsx
export const MapPinBulk = icon(
  '<path d="M17.657 16.657L13.414 20.9A2 2 0 0 1 10.587 20.9L6.343 16.656999999999996A8 8 0 1 1 17.657 16.656999999999996" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11A3 3 0 1 0 15 11 3 3 0 0 0 9 11"/></g>',
);
// blocks/annotation-popover.tsx
export const Pencil = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4" /><path d="M13.5 6.5l4 4" /></g>',
);
// blocks/general-card.tsx
export const Trash = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7l16 0" /><path d="M10 11l0 6" /><path d="M14 11l0 6" /><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" /><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" /></g>',
);
// blocks/time-row.tsx
export const ClockBulk = icon(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 0 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7V12L15 15"/></g>',
);
// blocks/step-settings-card.tsx
export const Send = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14l11 -11" /><path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5" /></g>',
);
// blocks/email-settings-card.tsx
export const AlertCircleBulk = icon(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 0 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V12"/><path d="M12 16H12.01"/></g>',
);
// blocks/toast.tsx
export const CircleCheckBulk = icon(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 1 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12L11 14 15 10"/></g>',
);
// blocks/workspaces-popover.tsx
export const SettingsBulk = icon(
  '<path d="M10.325 4.317C10.751 2.561 13.248999999999999 2.561 13.674999999999999 4.317A1.724 1.724 0 0 0 16.247999999999998 5.383C17.790999999999997 4.443 19.557999999999996 6.209 18.618 7.753A1.724 1.724 0 0 0 19.683 10.325C21.439 10.751 21.439 13.248999999999999 19.683 13.674999999999999A1.724 1.724 0 0 0 18.617 16.247999999999998C19.557000000000002 17.790999999999997 17.791 19.557999999999996 16.247 18.618A1.724 1.724 0 0 0 13.675 19.683C13.249 21.439 10.751000000000001 21.439 10.325000000000001 19.683A1.724 1.724 0 0 0 7.752000000000001 18.617C6.2090000000000005 19.557000000000002 4.442 17.791 5.382000000000001 16.247A1.724 1.724 0 0 0 4.317 13.675C2.561 13.249 2.561 10.751000000000001 4.317 10.325000000000001A1.724 1.724 0 0 0 5.383 7.752000000000001C4.443 6.2090000000000005 6.209 4.442 7.753 5.382000000000001 8.753 5.99 10.049 5.452000000000001 10.325 4.317" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12A3 3 0 1 0 15 12 3 3 0 0 0 9 12"/></g>',
);
// blocks/form-settings-card.tsx
export const InfoCircle = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0" /><path d="M12 9h.01" /><path d="M11 12h1v4h1" /></g>',
);
// blocks/search-row.tsx
export const BookBulk = icon(
  '<path d="M3 19A9 9 0 0 1 12 19A9 9 0 0 1 21 19L21 6A9 9 0 0 0 12 6A9 9 0 0 0 3 6L3 19Z" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6L12 19"/></g>',
);
// blocks/editor-bar.tsx
export const Eye = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6" /></g>',
);
// blocks/template-picker-modal.tsx
export const Edit = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h-1a2 2 0 0 0 -2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2 -2v-1" /><path d="M20.385 6.585a2.1 2.1 0 0 0 -2.97 -2.97l-8.415 8.385v3h3l8.385 -8.415" /><path d="M16 5l3 3" /></g>',
);
// blocks/import-contacts-modal.tsx
export const Checklist = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.615 20h-2.615a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8" /><path d="M14 19l2 2l4 -4" /><path d="M9 8h4" /><path d="M9 12h2" /></g>',
);
// blocks/segment-builder-modal.tsx
export const CircleCheck = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" /><path d="M9 12l2 2l4 -4" /></g>',
);
// blocks/form-settings-card.tsx
export const UserCheckBulk = icon(
  '<path d="M8 7A4 4 0 1 0 16 7 4 4 0 0 0 8 7" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V19A4 4 0 0 1 10 15H14"/><path d="M15 19L17 21 21 17"/></g>',
);
// blocks/plan-card.tsx
export const Stack2 = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l-8 4l8 4l8 -4l-8 -4" /><path d="M4 12l8 4l8 -4" /><path d="M4 16l8 4l8 -4" /></g>',
);
// blocks/suggestions.tsx
export const AlertTriangleBulk = icon(
  '<path d="M10.363 3.591L2.2569999999999997 17.125A1.914 1.914 0 0 0 3.893 19.996H20.107A1.914 1.914 0 0 0 21.743 17.125999999999998L13.636999999999999 3.589999999999998A1.914 1.914 0 0 0 10.363 3.589999999999998" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9V13"/><path d="M12 16H12.01"/></g>',
);
// blocks/kpi-strip-total-audience.tsx
export const Users = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" /><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /><path d="M21 21v-2a4 4 0 0 0 -3 -3.85" /></g>',
);
// blocks/kpi-card-menu.tsx
export const ArrowUpDownBulk = icon(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" /></g>',
);
// blocks/kpi-strip-total-audience.tsx
export const Activity = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3 8l4 -16l3 8h4" /></g>',
);
// blocks/sidebar.tsx
export const FileBulk = icon(
  '<path d="M17 21H7A2 2 0 0 1 5 19V5A2 2 0 0 1 7 3H14L19 8V19A2 2 0 0 1 17 21" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3V7A1 1 0 0 0 15 8H19"/></g>',
);
// blocks/shopify-settings-drawer.tsx
export const FileSearch = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M12 21h-5a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v4.5" /><path d="M14 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0" /><path d="M18.5 19.5l2.5 2.5" /></g>',
);
// blocks/page-header.tsx
export const FileUpload = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4" /><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2" /><path d="M12 11v6" /><path d="M9.5 13.5l2.5 -2.5l2.5 2.5" /></g>',
);
// blocks/segment-builder-modal-new-segment.tsx
export const ChevronUp = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6 -6l6 6" /></g>',
);
// blocks/shopify-settings-drawer.tsx
export const Refresh = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" /><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" /></g>',
);
// blocks/sidebar.tsx
export const Loader = icon(
  '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6l0 -3" /><path d="M16.25 7.75l2.15 -2.15" /><path d="M18 12l3 0" /><path d="M16.25 16.25l2.15 2.15" /><path d="M12 18l0 3" /><path d="M7.75 16.25l-2.15 2.15" /><path d="M6 12l-3 0" /><path d="M7.75 7.75l-2.15 -2.15" /></g>',
);
// blocks/sidebar.tsx
export const HelpCircleBulk = icon(
  '<path d="M3 12A9 9 0 1 0 21 12 9 9 0 0 0 3 12" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V16.01"/><path d="M12 13A2 2 0 0 0 12.914 9.218 1.98 1.98 0 0 0 10.5 9.701"/></g>',
);
// blocks/tools.tsx
export const LayoutGridBulk = icon(
  '<path d="M4 5A1 1 0 0 1 5 4H9A1 1 0 0 1 10 5V9A1 1 0 0 1 9 10H5A1 1 0 0 1 4 9L4 5" fill="currentColor" fill-opacity="0.4"/><path d="M14 5A1 1 0 0 1 15 4H19A1 1 0 0 1 20 5V9A1 1 0 0 1 19 10H15A1 1 0 0 1 14 9L14 5" fill="currentColor" fill-opacity="0.4"/><path d="M4 15A1 1 0 0 1 5 14H9A1 1 0 0 1 10 15V19A1 1 0 0 1 9 20H5A1 1 0 0 1 4 19L4 15" fill="currentColor" fill-opacity="0.4"/><path d="M14 15A1 1 0 0 1 15 14H19A1 1 0 0 1 20 15V19A1 1 0 0 1 19 20H15A1 1 0 0 1 14 19L14 15" fill="currentColor" fill-opacity="0.4"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /><path d="M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4" /></g>',
);
// blocks/olivia-bennett-drawer.tsx
export const CursorPointerBulk = icon(
  '<path d="M19.5027 9.96958C20.7073 10.4588 20.6154 12.1941 19.3658 12.5533L13.0605 14.3658 10.1807 20.2606C9.60996 21.4288 7.88499 21.218 7.6124 19.9468L4.67677 6.25646C4.44638 5.18204 5.5121 4.2878 6.53019 4.70126L19.5027 9.96958Z" fill="currentColor" fill-opacity="0.4"/>',
);
// blocks/connect-paypal-modal.tsx
export const ShieldBulk = icon(
  '<path d="M12 3A12 12 0 0 0 20.5 6 12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3" fill="currentColor" fill-opacity="0.4"/>',
);
// blocks/tools.tsx
export const ListBulk = icon(
  '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l11 0" /><path d="M9 12l11 0" /><path d="M9 18l11 0" /><path d="M5 6l0 .01" /><path d="M5 12l0 .01" /><path d="M5 18l0 .01" /></g>',
);
