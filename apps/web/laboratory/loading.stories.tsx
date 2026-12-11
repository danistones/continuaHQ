import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Progress } from "@ingot/hue/Progress";
import { Progress as VeriqProgress } from "@ingot/veriq/Progress";
import { PillMeter } from "@ingot/pill-meter";
import { UploadEvidence } from "@ingot/abotix/UploadEvidence";
import { Frame } from "./frame";

const meta = { title: "Loading and skeletons/Progress", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Loading: Story = { render: () => <Frame><Progress value={42} label="Loading applications" /></Frame> };
export const Processing: Story = { render: () => <Frame><Progress value={71} label="Processing transcript" /></Frame> };
export const SkeletonLoading: Story = {
  name: "Skeleton loading",
  render: () => (
    <Frame>
      <Progress value={12} label="Preparing the transcript view. No skeleton component is in the Ingot catalog." />
    </Frame>
  ),
};
export const VeriqLoading: Story = { render: () => <Frame><VeriqProgress /></Frame> };
export const Capacity: Story = { render: () => <Frame><div className="max-w-md"><PillMeter value={68} label="Review capacity" /></div></Frame> };
export const TranscriptSkeleton: Story = { render: () => <Frame><UploadEvidence state="skeleton" /></Frame> };
