import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@ingot/button";
import { SegmentedControl } from "@ingot/segmented-control";
import { Dialog } from "@ingot/dialog";
import { Frame } from "./frame";

const meta = { title: "Animations and interactions/Motion", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

function MotionDemo() {
  const [plays, setPlays] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <Button variant="accent" onClick={() => setPlays((value) => value + 1)}>Play transition</Button>
      <div key={plays} className="transition-transform duration-200">
        <SegmentedControl options={["Week", "Cycle", "Year"]} />
      </div>
      <Dialog trigger={<Button variant="secondary">Play dialog</Button>} title="Dialog motion" description="The dialog uses the Ingot open and close transition.">
        Transition count: {plays}
      </Dialog>
    </div>
  );
}

export const Playable: Story = { render: () => <Frame><MotionDemo /></Frame> };
export const ReducedMotion: Story = {
  name: "Reduced motion",
  render: () => (
    <Frame>
      <p className="mb-3 text-sm text-fu-muted">Transitions follow the reduced-motion setting.</p>
      <MotionDemo />
    </Frame>
  ),
};
