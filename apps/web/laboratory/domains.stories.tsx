import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@ingot/button";
import { KpiCard } from "@ingot/kpi-card";
import { Insight } from "@ingot/axon/Insight";
import { Timeline } from "@ingot/axon/Timeline";
import { PageHeaderAnalytics } from "@ingot/axon/PageHeaderAnalytics";
import { Inbox } from "@ingot/axon/Inbox";
import { QueueList } from "@ingot/axon/QueueList";
import { MembersTable } from "@ingot/axon/MembersTable";
import { PermissionsMatrix } from "@ingot/loopo/PermissionsMatrix";
import { StepsPalette } from "@ingot/axon/StepsPalette";
import { ProfileMenu } from "@ingot/axon/ProfileMenu";
import { FilterPopover } from "@ingot/axon/FilterPopover";
import { CommandPalette } from "@ingot/axon/CommandPalette";
import { DataTable } from "@ingot/data-table";
import { SupportChat } from "@ingot/mailpulse/SupportChat";
import { UploadEvidence } from "@ingot/abotix/UploadEvidence";
import { SidebarNav } from "@ingot/sidebar-nav";
import { EmptyState } from "@ingot/empty-state";
import { Frame } from "./frame";
import { APPLICATIONS, NAV_GROUPS } from "./fixtures";

export default { title: "Proposed screen compositions/Directions", parameters: { layout: "fullscreen" } } satisfies Meta;
type Story = StoryObj;

export const Marketing: Story = {
  render: () => (
    <Frame>
      <div className="max-w-2xl rounded-fu-lg border border-fu-line bg-fu-surface p-8">
        <p className="text-sm font-medium text-fu-accent">Continua</p>
        <h1 className="mt-2 text-3xl font-medium text-fu-ink">Institutional intelligence for program teams</h1>
        <p className="mt-3 text-fu-body">Explore application demand, advising load, and document review before a workflow is chosen.</p>
        <div className="mt-5 flex gap-2">
          <Button variant="accent">Request a walkthrough</Button>
          <Button variant="secondary">See components</Button>
        </div>
      </div>
    </Frame>
  ),
};

export const InstitutionalIntelligence: Story = {
  name: "Institutional intelligence",
  render: () => (
    <Frame>
      <PageHeaderAnalytics />
      <div className="mt-4 flex flex-wrap gap-3">
        <KpiCard label="Open applications" value="1,284" delta={4.8} />
        <KpiCard label="Programs" value="18" delta={1.2} />
      </div>
      <div className="mt-4"><Insight /></div>
    </Frame>
  ),
};

export const StudentIntelligence: Story = {
  name: "Student intelligence",
  render: () => (
    <Frame>
      <Timeline />
      <div className="mt-4"><DataTable rows={APPLICATIONS} /></div>
    </Frame>
  ),
};

export const Counseling: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-4">
        <QueueList />
        <SupportChat title="Counseling notes" />
      </div>
    </Frame>
  ),
};

export const Admissions: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-4">
        <UploadEvidence state="review" />
        <DataTable rows={APPLICATIONS} />
      </div>
    </Frame>
  ),
};

export const Communications: Story = {
  render: () => (
    <Frame>
      <Inbox />
    </Frame>
  ),
};

export const FounderAdministration: Story = {
  name: "Founder administration",
  render: () => (
    <Frame>
      <div className="overflow-auto"><MembersTable /></div>
      <div className="mt-4 overflow-auto"><PermissionsMatrix /></div>
    </Frame>
  ),
};

export const ScreenDirections: Story = {
  name: "Alternative layouts",
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-6">
        <SidebarNav groups={NAV_GROUPS} />
        <div className="min-w-72 flex-1">
          <StepsPalette />
          <div className="mt-4 flex gap-3">
            <ProfileMenu />
            <FilterPopover />
          </div>
          <div className="mt-4"><CommandPalette /></div>
          <div className="mt-4">
            <EmptyState title="Compare this layout" description="This composition is a visual direction, not a finalized workflow." />
          </div>
        </div>
      </div>
    </Frame>
  ),
};
