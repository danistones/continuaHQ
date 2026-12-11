import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MESSAGE_FIXTURES } from "../../../../../fixtures/messages";
import { ProgramMessenger, type ProgramMessengerProps } from "./ProgramMessenger";

const colleges = [
  {
    id: MESSAGE_FIXTURES.harbor.id,
    name: MESSAGE_FIXTURES.harbor.name,
    tracks: [...MESSAGE_FIXTURES.harbor.tracks],
  },
  {
    id: MESSAGE_FIXTURES.cedar.id,
    name: MESSAGE_FIXTURES.cedar.name,
    tracks: [...MESSAGE_FIXTURES.cedar.tracks],
  },
];

const successProps: ProgramMessengerProps = {
  state: "success",
  audience: "student",
  colleges,
  selectedCollegeId: MESSAGE_FIXTURES.harbor.id,
  threads: MESSAGE_FIXTURES.threads.map((thread) => ({ ...thread })),
  selectedThreadId: "thread-adn",
  messages: MESSAGE_FIXTURES.messages
    .filter((message) => message.status === "sent")
    .map((message) => ({ ...message })),
  emailAliasesEnabled: false,
};

const meta = {
  title: "Communications/Program messenger",
  component: ProgramMessenger,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ProgramMessenger>;

export default meta;
type Story = StoryObj<typeof ProgramMessenger>;

function Frame({ children, width }: { children: React.ReactNode; width?: number }) {
  return (
    <main
      className="mx-auto min-h-full w-full bg-fu-page px-4 py-8 sm:px-6"
      style={width ? { maxWidth: width } : { maxWidth: 1120 }}
    >
      {children}
    </main>
  );
}

export const Loading: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger state="loading" />
    </Frame>
  ),
};

export const EmptyInbox: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger state="empty" audience="student" colleges={colleges} threads={[]} messages={[]} />
    </Frame>
  ),
};

export const Success: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger {...successProps} />
    </Frame>
  ),
};

export const ErrorState: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger state="error" errorMessage="The program inbox could not be read." onRetry={() => undefined} />
    </Frame>
  ),
};

export const MissingTrackLabel: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger
        {...successProps}
        state="missing-track"
        threads={[
          {
            ...MESSAGE_FIXTURES.threads[0],
            trackKey: "",
            trackMissing: true,
            subject: "Question without a track label",
          },
        ]}
        messages={[{ ...MESSAGE_FIXTURES.missingTrackMessage }]}
      />
    </Frame>
  ),
};

export const PermissionDenied: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger state="permission-denied" />
    </Frame>
  ),
};

export const StaffInbox: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger
        {...successProps}
        audience="staff"
        messages={MESSAGE_FIXTURES.messages.map((message) => ({ ...message }))}
      />
    </Frame>
  ),
};

export const CounselorHandoff: Story = {
  render: () => (
    <Frame>
      <ProgramMessenger
        {...successProps}
        audience="counselor"
        selectedThreadId="thread-lvn"
        messages={MESSAGE_FIXTURES.messages
          .filter((message) => message.status === "sent")
          .map((message) => ({ ...message, threadId: "thread-lvn", trackKey: "LVN-ADN" }))}
      />
    </Frame>
  ),
};

export const NarrowLayout: Story = {
  render: () => (
    <Frame width={390}>
      <ProgramMessenger {...successProps} />
    </Frame>
  ),
};

export const MediumLayout: Story = {
  render: () => (
    <Frame width={768}>
      <ProgramMessenger {...successProps} />
    </Frame>
  ),
};

export const WideLayout: Story = {
  render: () => (
    <Frame width={1440}>
      <ProgramMessenger {...successProps} audience="staff" />
    </Frame>
  ),
};
