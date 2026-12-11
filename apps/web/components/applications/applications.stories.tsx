import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ApplicationsWorkspace } from "./applications-workspace";
import { APPLICATION_FIXTURES } from "../../../../fixtures/applications";

const meta = {
  title: "Admissions/Applications",
  component: ApplicationsWorkspace,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ApplicationsWorkspace>;

export default meta;
type Story = StoryObj<typeof ApplicationsWorkspace>;

function Frame({ children, width }: { children: React.ReactNode; width?: number }) {
  return (
    <main className="mx-auto w-full min-w-0 max-w-full overflow-x-hidden px-4 py-8" style={width ? { maxWidth: width } : { maxWidth: 1120 }}>
      {children}
    </main>
  );
}

export const Loading: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="loading" />
    </Frame>
  ),
};

export const EmptyChecklist: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="empty" />
    </Frame>
  ),
};

export const Success: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="success" view={APPLICATION_FIXTURES.success} message="Application saved." />
    </Frame>
  ),
};

export const ErrorState: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="error" message="Upload a PDF, PNG, JPEG, or plain text file." />
    </Frame>
  ),
};

export const IncompleteApplication: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="incomplete" view={APPLICATION_FIXTURES.incomplete} />
    </Frame>
  ),
};

export const FrozenSubmittedSnapshot: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="frozen" view={APPLICATION_FIXTURES.frozen} />
    </Frame>
  ),
};

export const PermissionDenied: Story = {
  render: () => (
    <Frame>
      <ApplicationsWorkspace state="permission-denied" />
    </Frame>
  ),
};

export const Narrow: Story = {
  render: () => (
    <Frame width={390}>
      <ApplicationsWorkspace state="ready" view={APPLICATION_FIXTURES.incomplete} />
    </Frame>
  ),
};

export const Medium: Story = {
  render: () => (
    <Frame width={768}>
      <ApplicationsWorkspace state="ready" view={APPLICATION_FIXTURES.success} />
    </Frame>
  ),
};

export const Wide: Story = {
  render: () => (
    <Frame width={1440}>
      <ApplicationsWorkspace state="ready" view={APPLICATION_FIXTURES.success} />
    </Frame>
  ),
};

export const ReducedMotion: Story = {
  parameters: { chromatic: { prefersReducedMotion: "reduce" } },
  render: () => (
    <Frame>
      <div data-reduced-motion="true">
        <ApplicationsWorkspace state="success" view={APPLICATION_FIXTURES.success} />
      </div>
    </Frame>
  ),
};
