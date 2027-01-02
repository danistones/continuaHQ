import { useId, type CSSProperties } from "react";
import { BrandMark } from "../BrandMark";
import { Badge, Icon, Select, SidebarNav, Tooltip } from "../ui";
import { useSidebarWidth } from "../patterns/useSidebarWidth";
import { adminPages, type PortalPage } from "./adminRoute";

type Props = {
  owner: boolean;
  pages?: readonly PortalPage[];
  staff?: { name: string; role: string };
  tab: string;
  go: (label: string) => void;
  preview?: boolean;
};

export function PortalSidebar({
  owner,
  pages = adminPages,
  staff,
  tab,
  go,
  preview,
}: Props) {
  const id = useId();
  const portal = owner ? "Admin" : "Staff";
  const { width, collapsed, dragging, toggle, handle } = useSidebarWidth(
    "continua.sidebar." + (preview ? "preview." : "") + portal,
  );
  const action = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const groups = [...new Set(pages.map((page) => page.group))].map((group) => ({
    group,
    items: pages.filter((page) => page.group === group),
  }));
  return (
    <aside
      className="sw-side"
      aria-label={portal}
      id={id}
      data-compact={collapsed || undefined}
      data-narrow={(!collapsed && width < 208) || undefined}
      data-resizing={dragging || undefined}
      style={{ "--sidebar-width": width + "px" } as CSSProperties}
    >
      <div className="sw-brand">
        <BrandMark size={27} />
        <strong>Continua</strong>
        <Badge tone="accent">{portal}</Badge>
      </div>
      <SidebarNav groups={groups} current={tab} onNavigate={go} />
      <Select
        className="admin-mobile-nav"
        ariaLabel={portal + " section"}
        value={tab}
        onValueChange={go}
        options={pages.map(({ label, group }) => ({
          value: label,
          label,
          group: owner ? group : undefined,
        }))}
      />
      <div className="sw-sidebar-footer">
        {staff && (
          <div className="sw-staff-identity">
            <strong>{staff.name}</strong>
            <span>{staff.role}</span>
          </div>
        )}
        <Tooltip side="right" content={action}>
          <button
            type="button"
            aria-label={action}
            aria-expanded={!collapsed}
            aria-controls={id}
            onClick={toggle}
          >
            <Icon name="panel-left" size={19} />
            <span>{action}</span>
          </button>
        </Tooltip>
      </div>
      <div className="sw-resize" aria-controls={id} {...handle} />
    </aside>
  );
}
