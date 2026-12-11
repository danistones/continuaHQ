import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { QueueList } from "@ingot/axon/QueueList";
import { SupportChat } from "@ingot/mailpulse/SupportChat";
import { Frame } from "./frame";

const meta = { title: "Counseling/Caseload", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Caseload: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-4">
        <QueueList />
        <SupportChat title="Counseling" />
      </div>
    </Frame>
  ),
};
