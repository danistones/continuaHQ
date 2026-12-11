import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StackedBlocks } from "@ingot/stacked-blocks";
import { Donut } from "@ingot/donut";
import { LineHighlight } from "@ingot/line-highlight";
import { RankedList } from "@ingot/ranked-list";
import { HatchTrackList } from "@ingot/hatch-track-list";
import { KpiCard } from "@ingot/kpi-card";
import { KPICard } from "@ingot/axon/KPICard";
import { RangeMenu } from "@ingot/axon/RangeMenu";
import { SegmentedControl } from "@ingot/segmented-control";
import { Frame } from "./frame";

const meta = { title: "Charts and analytics/Charts", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

function ChartFilters() {
  const [range, setRange] = useState("Current cycle");
  const [view, setView] = useState("Applications");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-4">
        <RangeMenu onChange={setRange} />
        <SegmentedControl options={["Applications", "Advising"]} onChange={setView} />
      </div>
      <p className="text-sm text-fu-muted">{view}, {range}</p>
      <StackedBlocks />
    </div>
  );
}

export const Demand: Story = { render: () => <Frame><ChartFilters /></Frame> };
export const ProgramShare: Story = { render: () => <Frame><Donut /></Frame> };
export const EmptyShare: Story = { name: "Empty", render: () => <Frame><Donut data={[]} caption="No applications" /></Frame> };
export const Caseload: Story = { render: () => <Frame><LineHighlight /></Frame> };
export const RankedPrograms: Story = {
  render: () => (
    <Frame>
      <RankedList
        title="Applications by program"
        rows={[
          { label: "Nursing", value: 482 },
          { label: "Business", value: 314 },
          { label: "Education", value: 176 },
        ]}
      />
    </Frame>
  ),
};
export const CompletionShare: Story = {
  render: () => (
    <Frame>
      <HatchTrackList
        rows={[
          { label: "Application started", value: 100, meta: "640" },
          { label: "Documents received", value: 72, meta: "461" },
          { label: "Ready for review", value: 41, meta: "262" },
        ]}
      />
    </Frame>
  ),
};
export const Metrics: Story = {
  render: () => (
    <Frame>
      <div className="flex flex-wrap gap-3">
        <KpiCard label="Applications" value="1,284" delta={6.4} />
        <KpiCard label="Needs review" value="46" delta={-2.1} />
      </div>
    </Frame>
  ),
};
export const AxonKpi: Story = { render: () => <Frame><KPICard /></Frame> };
