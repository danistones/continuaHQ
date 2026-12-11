import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Inbox } from "@ingot/axon/Inbox";
import { SupportChat } from "@ingot/mailpulse/SupportChat";
import { Frame } from "./frame";

const meta = { title: "Communications/Inbox", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const InboxDirection: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-4">
        <Inbox />
        <SupportChat title="Program messages" />
      </div>
    </Frame>
  ),
};
