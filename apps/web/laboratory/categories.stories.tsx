import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@ingot/button";
import { KpiCard } from "@ingot/kpi-card";
import { Insight } from "@ingot/axon/Insight";
import { Timeline } from "@ingot/axon/Timeline";
import { QueueList } from "@ingot/axon/QueueList";
import { Inbox } from "@ingot/axon/Inbox";
import { MembersTable } from "@ingot/axon/MembersTable";
import { DataTable } from "@ingot/data-table";
import { SupportChat } from "@ingot/mailpulse/SupportChat";
import { UploadEvidence } from "@ingot/abotix/UploadEvidence";
import { StepsPalette } from "@ingot/axon/StepsPalette";
import { Frame } from "./frame";
import { APPLICATIONS } from "./fixtures";

type Story = StoryObj;

const marketing: Meta = { title: "Marketing/Landing direction", parameters: { layout: "fullscreen" } };
export default marketing;

export const Walkthrough: Story = {
  render: () => (
    <Frame>
      <div className="max-w-2xl rounded-fu-lg p-8 text-white" style={{ background: "var(--fu-brand)" }}>
        <p className="text-sm">Continua</p>
        <h1 className="mt-2 text-3xl font-medium">See program demand before the workflow is set</h1>
        <p className="mt-3 text-white/80">A marketing direction using Axon color and Ingot buttons.</p>
        <div className="mt-5"><Button variant="accent">Request a walkthrough</Button></div>
      </div>
    </Frame>
  ),
};
