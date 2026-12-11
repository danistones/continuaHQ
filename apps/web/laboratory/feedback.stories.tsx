import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@ingot/button";
import { Dialog } from "@ingot/dialog";
import { DropdownMenu } from "@ingot/dropdown-menu";
import { Tooltip } from "@ingot/tooltip";
import { EmptyState } from "@ingot/empty-state";
import { Toast } from "@ingot/axon/Toast";
import { Alert } from "@ingot/axon/Alert";
import { ApprovalDenied } from "@ingot/auton/ApprovalDenied";
import { EmptyState as AutonEmptyState } from "@ingot/auton/EmptyState";
import { NotificationsPopover } from "@ingot/loopo/NotificationsPopover";
import { CreateWorkflowModal } from "@ingot/axon/CreateWorkflowModal";
import { Frame } from "./frame";

const meta = { title: "Feedback and states/Notices", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const SuccessToast: Story = { name: "Success", render: () => <Frame><Toast /></Frame> };
export const WarningToast: Story = { name: "Warning", render: () => <Frame><Toast tone="warning" title="Review needed" detail="Two course titles need a staff check" /></Frame> };
export const ErrorToast: Story = { name: "Error", render: () => <Frame><Toast tone="error" title="Upload failed" detail="The transcript file could not be read" /></Frame> };

export const AxonAlert: Story = { render: () => <Frame><div className="overflow-auto"><Alert /></div></Frame> };

export const DialogDemo: Story = {
  render: () => (
    <Frame>
      <Dialog
        trigger={<Button variant="accent">Review application</Button>}
        title="Review application"
        description="This demonstration does not change a record."
        footer={<Button variant="secondary">Close</Button>}
      >
        Maya Chen, Nursing, submitted Nov 6
      </Dialog>
    </Frame>
  ),
};

export const MenuDemo: Story = {
  render: () => (
    <Frame>
      <DropdownMenu
        trigger={<Button variant="secondary">Application actions</Button>}
        items={[
          { label: "Open record", icon: "user" },
          { label: "Download summary", icon: "download" },
          "separator",
          { label: "Remove from queue", icon: "x", danger: true },
        ]}
      />
    </Frame>
  ),
};

export const TooltipDemo: Story = {
  render: () => (
    <Frame>
      <Tooltip content="Priority review closes March 1">
        <Button variant="ghost">Deadline</Button>
      </Tooltip>
    </Frame>
  ),
};

export const Empty: Story = {
  render: () => (
    <Frame>
      <EmptyState title="No applications yet" description="New applications appear here after students submit." action={<Button variant="accent">Refresh</Button>} />
    </Frame>
  ),
};

export const AutonEmpty: Story = { render: () => <Frame><AutonEmptyState /></Frame> };
export const PermissionDenied: Story = {
  name: "Permission denied",
  render: () => (
    <Frame>
      <EmptyState icon="lock" title="You do not have access" description="Staff invitations are limited to program admins." />
      <div className="mt-4"><ApprovalDenied /></div>
    </Frame>
  ),
};

export const Notifications: Story = { render: () => <Frame><NotificationsPopover /></Frame> };
export const WorkflowModal: Story = { render: () => <Frame><div className="overflow-auto"><CreateWorkflowModal /></div></Frame> };

function NoticeQueue() {
  const [shown, setShown] = useState(true);
  return shown ? <Toast onDismiss={() => setShown(false)} /> : <Button onClick={() => setShown(true)}>Show notification</Button>;
}

export const NotificationDismiss: Story = { render: () => <Frame><NoticeQueue /></Frame> };
