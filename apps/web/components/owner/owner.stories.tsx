import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OWNER_COMPLETE_FIXTURE, OWNER_FIXTURE } from "../../../../fixtures/owner";
import { OwnerDashboard } from "./owner-dashboard";

const meta = {
  title: "Owner/Dashboard",
  parameters: { layout: "fullscreen" },
  component: OwnerDashboard,
} satisfies Meta<typeof OwnerDashboard>;

export default meta;
type Story = StoryObj<typeof OwnerDashboard>;

export const Loading: Story = { args: { state: "loading" } };
export const Empty: Story = { args: { state: "empty" } };
export const Success: Story = { args: { state: "success", snapshot: OWNER_COMPLETE_FIXTURE } };
export const ErrorState: Story = { args: { state: "error", message: "The synthetic console returned an error." } };
export const IncompleteCost: Story = { args: { state: "incomplete", snapshot: OWNER_FIXTURE } };
export const PermissionDenied: Story = { args: { state: "permission-denied" } };
export const Narrow: Story = {
  args: { state: "success", snapshot: OWNER_FIXTURE },
  parameters: { viewport: { defaultViewport: "mobile1" } },
};
