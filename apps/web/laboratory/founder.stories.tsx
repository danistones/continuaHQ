import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MembersTable } from "@ingot/axon/MembersTable";
import { PermissionsMatrix } from "@ingot/loopo/PermissionsMatrix";
import { RoleMenu } from "@ingot/axon/RoleMenu";
import { Frame } from "./frame";

const meta = { title: "Founder administration/Staff", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const Staff: Story = {
  render: () => (
    <Frame>
      <RoleMenu />
      <div className="mt-4 overflow-auto"><MembersTable /></div>
      <div className="mt-4 overflow-auto"><PermissionsMatrix /></div>
    </Frame>
  ),
};
