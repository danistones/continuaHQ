import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { TranscriptExceptionQueue } from "./TranscriptExceptionQueue";
import { TranscriptDeliveryTracker } from "./TranscriptDeliveryTracker";
import type { IntakeItem } from "./contract";
import { IntakeShell } from "./IntakeShell";

const meta = {
  title: "Admissions/Transcript intake",
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "responsive" },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const matched: IntakeItem = {
  id: "msg-matched",
  messageKey: "sim-official-avery-1",
  fromAddress: "registrar@records.example.test",
  subject: "Official transcript for Avery Chen",
  claimedStudentEmail: "avery.chen@example.test",
  claimedStudentName: "Avery Chen",
  claimedStudentIdentifier: "HC-1001",
  institutionName: "Harbor College",
  claimedKind: "official",
  deliveryProof: "simulated-channel-token",
  attachmentName: "avery-chen-official.pdf",
  status: "matched",
  documentKind: "official",
  officialProven: true,
  quarantineReason: null,
};

const quarantined: IntakeItem = {
  ...matched,
  id: "msg-quarantine",
  messageKey: "sim-unmatched-1",
  subject: "Transcript for an unknown student",
  claimedStudentEmail: "nobody@example.test",
  claimedStudentName: "No Such Student",
  status: "quarantined",
  documentKind: "unconfirmed",
  officialProven: false,
  quarantineReason: "No student matches the claimed identity. Sender address is not used as proof.",
};

const incomplete: IntakeItem = {
  ...matched,
  id: "msg-incomplete",
  subject: "Official transcript with a name mismatch",
  claimedStudentName: "Avery C.",
  status: "incomplete-identity",
  documentKind: "unconfirmed",
  officialProven: false,
  quarantineReason: "The claimed identity matches a student only in part. Staff must confirm the match.",
};

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <IntakeShell title="Transcript intake" description="Synthetic fixture. External side effects are off.">
      {children}
    </IntakeShell>
  );
}

export const QueueLoading: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="loading" />
    </Frame>
  ),
};

export const QueueEmpty: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="empty" items={[]} />
    </Frame>
  ),
};

export const QueueMatchedSuccess: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue
        state="success"
        items={[matched]}
        history={[
          {
            id: "h1",
            action: "transcript.attached",
            detail: "Identity matched and simulated official delivery was proven.",
          },
        ]}
        notifications={[{ id: "n1", title: "Official transcript attached", body: "An in-app notice was recorded." }]}
      />
    </Frame>
  ),
};

export const QueueUnmatchedQuarantine: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="quarantine" items={[quarantined]} />
    </Frame>
  ),
};

export const QueueError: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="error" message="The simulated message had no transcript attachment." />
    </Frame>
  ),
};

export const QueueIncompleteIdentity: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="incomplete" items={[incomplete]} />
    </Frame>
  ),
};

export const QueuePermissionDenied: Story = {
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="permission-denied" />
    </Frame>
  ),
};

export const QueueNarrow: Story = {
  parameters: { viewport: { defaultViewport: "mobile1" } },
  render: () => (
    <Frame>
      <TranscriptExceptionQueue state="ready" items={[matched, quarantined, incomplete]} />
    </Frame>
  ),
};

export const DeliveryLoading: Story = {
  render: () => (
    <Frame>
      <TranscriptDeliveryTracker state="loading" />
    </Frame>
  ),
};

export const DeliveryEmpty: Story = {
  render: () => (
    <Frame>
      <TranscriptDeliveryTracker state="empty" deliveries={[]} />
    </Frame>
  ),
};

export const DeliveryMatchedSuccess: Story = {
  render: () => (
    <Frame>
      <TranscriptDeliveryTracker
        state="success"
        deliveries={[
          {
            id: "d1",
            subject: "Official transcript for Avery Chen",
            institutionName: "Harbor College",
            status: "matched",
            documentKind: "official",
            officialProven: true,
            attachmentName: "avery-chen-official.pdf",
          },
        ]}
        history={[{ id: "h1", action: "transcript.attached", detail: "Official intake attached to this student." }]}
        notifications={[{ id: "n1", title: "Official transcript attached", body: "An official transcript was matched to your record." }]}
      />
    </Frame>
  ),
};

export const DeliveryPermissionDenied: Story = {
  render: () => (
    <Frame>
      <TranscriptDeliveryTracker state="permission-denied" />
    </Frame>
  ),
};
