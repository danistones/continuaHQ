import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UploadEvidence } from "@ingot/abotix/UploadEvidence";
import { DataTable } from "@ingot/data-table";
import { Frame } from "./frame";
import { APPLICATIONS } from "./fixtures";

const meta = { title: "Admissions/Intake", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Intake: Story = {
  render: () => (
    <Frame>
      <UploadEvidence state="empty" />
      <div className="mt-4"><DataTable rows={APPLICATIONS} /></div>
    </Frame>
  ),
};
