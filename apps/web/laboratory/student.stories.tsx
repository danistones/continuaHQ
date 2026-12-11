import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Timeline } from "@ingot/axon/Timeline";
import { DataTable } from "@ingot/data-table";
import { Frame } from "./frame";
import { APPLICATIONS } from "./fixtures";

const meta = { title: "Student intelligence/Record", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Record: Story = {
  render: () => (
    <Frame>
      <Timeline />
      <div className="mt-4"><DataTable rows={APPLICATIONS} /></div>
    </Frame>
  ),
};
