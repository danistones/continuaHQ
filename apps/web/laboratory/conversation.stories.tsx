import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SupportChat } from "@ingot/mailpulse/SupportChat";
import { Copilot } from "@ingot/axon/Copilot";
import { TriggerCopilot } from "@ingot/axon/TriggerCopilot";
import { ChatPanelSupport } from "@ingot/loopo/ChatPanelSupport";
import { Frame } from "./frame";

const meta = { title: "AI and conversational interfaces/Conversation", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const PopulatedChat: Story = { name: "Populated", render: () => <Frame><SupportChat /></Frame> };
export const EmptyChat: Story = { name: "Empty", render: () => <Frame><SupportChat initial={[]} /></Frame> };

function CopilotDemo() {
  const [result, setResult] = useState("Ask which applications need attention.");
  return (
    <div className="flex flex-col gap-3">
      <TriggerCopilot />
      <Copilot onApply={() => setResult("14 applications have an exception. Staff still decide.")} onDiscard={() => setResult("Prompt cleared.")} />
      <p className="text-sm text-fu-body">{result}</p>
    </div>
  );
}

export const CopilotPanel: Story = { render: () => <Frame><CopilotDemo /></Frame> };
export const LoopoChat: Story = { render: () => <Frame><div className="overflow-auto"><ChatPanelSupport /></div></Frame> };
