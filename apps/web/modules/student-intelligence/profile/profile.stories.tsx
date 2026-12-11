import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PROFILE_FIXTURES } from "../../../../../fixtures/profile";
import { ProfileWorkspace } from "./ProfileWorkspace";

const meta = {
  title: "Student intelligence/Profile",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Frame({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">{children}</main>;
}

export const Loading: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="loading" />
    </Frame>
  ),
};

export const EmptyProfile: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="empty" profile={PROFILE_FIXTURES.empty} />
    </Frame>
  ),
};

export const Success: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="success" profile={PROFILE_FIXTURES.populated} />
    </Frame>
  ),
};

export const ErrorState: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="error" message="The profile request failed." actions={{ onRetry: () => undefined }} />
    </Frame>
  ),
};

export const Incomplete: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="incomplete" />
    </Frame>
  ),
};

export const PermissionDenied: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="permission-denied" />
    </Frame>
  ),
};

export const EmptyTasks: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="empty" profile={PROFILE_FIXTURES.empty} initialSection="tasks" />
    </Frame>
  ),
};

export const EmptyPrograms: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="empty" profile={PROFILE_FIXTURES.empty} initialSection="programs" />
    </Frame>
  ),
};

export const EmptyCourses: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="empty" profile={PROFILE_FIXTURES.empty} initialSection="courses" />
    </Frame>
  ),
};

export const ReducedMotion: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="empty" profile={PROFILE_FIXTURES.reducedMotion} initialSection="privacy" />
    </Frame>
  ),
};

export const ReadinessUnknown: Story = {
  render: () => (
    <Frame>
      <ProfileWorkspace state="success" profile={PROFILE_FIXTURES.populated} initialSection="readiness" />
    </Frame>
  ),
};

export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobile1" } },
  render: () => (
    <Frame>
      <ProfileWorkspace state="success" profile={PROFILE_FIXTURES.populated} />
    </Frame>
  ),
};
