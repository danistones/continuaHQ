import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { KpiCard } from "@ingot/kpi-card";
import { Insight } from "@ingot/axon/Insight";
import { Donut } from "@ingot/donut";
import { Frame } from "./frame";

const meta = { title: "Institutional intelligence/Overview", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Overview: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-3">
        <KpiCard label="Applications" value="1,284" delta={4.8} />
        <KpiCard label="Programs" value="18" delta={1.2} />
      </div>
      <div className="mt-4"><Insight /></div>
      <div className="mt-4"><Donut /></div>
    </Frame>
  ),
};
