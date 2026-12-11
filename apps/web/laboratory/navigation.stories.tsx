import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SidebarNav } from "@ingot/sidebar-nav";
import { Tabs } from "@ingot/tabs";
import { Tabs as AxonTabs, type DemoRole } from "@ingot/axon/Tabs";
import { SettingsNav } from "@ingot/axon/SettingsNav";
import { SegmentedControl } from "@ingot/segmented-control";
import { Pagination } from "@ingot/loopo/Pagination";
import { Search } from "@ingot/axon/Search";
import { TopBar } from "@ingot/axon/TopBar";
import { Sidebar } from "@ingot/axon/Sidebar";
import { Frame } from "./frame";
import { NAV_GROUPS } from "./fixtures";

const meta = { title: "Navigation/Chrome", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const SidebarNavigation: Story = {
  render: () => (
    <Frame>
      <SidebarNav groups={NAV_GROUPS} brand="Continua" />
    </Frame>
  ),
};

export const SidebarCollapsedWidth: Story = {
  name: "Collapsed",
  render: () => (
    <Frame width={280}>
      <SidebarNav groups={NAV_GROUPS} brand="Continua" />
    </Frame>
  ),
};

export const AxonSidebar: Story = {
  render: () => (
    <Frame>
      <Sidebar />
    </Frame>
  ),
};

export const AxonTopBar: Story = {
  render: () => (
    <Frame>
      <TopBar />
    </Frame>
  ),
};

export const AxonSearch: Story = {
  render: () => (
    <Frame>
      <Search />
    </Frame>
  ),
};

function RoleTabs() {
  const [role, setRole] = useState<DemoRole>("admissions");
  return (
    <div className="flex flex-col gap-3">
      <AxonTabs value={role} onChange={setRole} />
      <p className="text-sm text-fu-body">Selected role view: {role}</p>
    </div>
  );
}

export const AxonRoleTabs: Story = { render: () => <Frame><RoleTabs /></Frame> };

export const ContentTabs: Story = {
  render: () => (
    <Frame>
      <Tabs
        items={[
          { value: "overview", label: "Overview", content: "Program overview for Harbor College." },
          { value: "requirements", label: "Requirements", content: "Science transcript and advising meeting." },
          { value: "deadlines", label: "Deadlines", content: "Priority review closes March 1." },
        ]}
      />
    </Frame>
  ),
};

export const SettingsNavigation: Story = {
  render: () => (
    <Frame>
      <SettingsNav />
    </Frame>
  ),
};

export const Segments: Story = {
  render: () => (
    <Frame>
      <SegmentedControl options={["All", "In review", "Admitted"]} />
    </Frame>
  ),
};

export const Pages: Story = {
  render: () => (
    <Frame>
      <Pagination />
    </Frame>
  ),
};

export const MobileNavigation: Story = {
  name: "Mobile",
  parameters: { viewport: { defaultViewport: "mobile1" } },
  render: () => (
    <Frame width={390}>
      <SidebarNav groups={NAV_GROUPS} brand="Continua" />
    </Frame>
  ),
};

export const DesktopNavigation: Story = {
  name: "Desktop",
  render: () => (
    <Frame>
      <div className="flex gap-6">
        <SidebarNav groups={NAV_GROUPS} brand="Continua" />
        <RoleTabs />
      </div>
    </Frame>
  ),
};
