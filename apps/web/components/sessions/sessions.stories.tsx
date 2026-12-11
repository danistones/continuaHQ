import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SESSION_FIXTURES } from "../../../../fixtures/sessions";
import { SessionShell } from "./session-shell";
import { SessionCalendar } from "./session-calendar";
import { ClaimForm } from "./claim-form";
import { CheckInForm } from "./check-in-form";
import { StaffSessions } from "./staff-sessions";
import type { SessionCard, StaffSessionCard } from "./session-state";

const meta = {
  title: "Sessions/Info sessions",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const startsAt = Date.UTC(2026, 11, 18, 18, 0);
const session: SessionCard = {
  id: "session-upcoming",
  title: SESSION_FIXTURES.upcoming.title,
  programLabel: SESSION_FIXTURES.upcoming.programLabel,
  startsAt,
  endsAt: startsAt + 60 * 60 * 1000,
  location: SESSION_FIXTURES.upcoming.location,
  format: SESSION_FIXTURES.upcoming.format,
  institutionName: SESSION_FIXTURES.institution.name,
  checkInOpen: false,
};

const staffSession: StaffSessionCard = {
  ...session,
  status: "published",
  registered: 2,
  present: 1,
};

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <SessionShell title={title} description="Synthetic fixture. External side effects are off. Registration email is not sent.">
      {children}
    </SessionShell>
  );
}

export const Loading: Story = {
  render: () => (
    <Frame title="Information sessions">
      <SessionCalendar state="loading" sessions={[]} />
    </Frame>
  ),
};

export const EmptyCalendar: Story = {
  render: () => (
    <Frame title="Information sessions">
      <SessionCalendar state="empty" sessions={[]} />
    </Frame>
  ),
};

export const CalendarReady: Story = {
  render: () => (
    <Frame title="Information sessions">
      <SessionCalendar state="ready" sessions={[session]} />
    </Frame>
  ),
};

export const Success: Story = {
  render: () => (
    <Frame title="Information sessions">
      <SessionCalendar
        state="success"
        message="Registration saved. Registration email was not sent."
        sessions={[session]}
        claimToken={SESSION_FIXTURES.claimToken}
        registrations={[
          {
            id: "registration-1",
            title: session.title,
            attendance: "unknown",
            claimStatus: "unclaimed",
            displayName: SESSION_FIXTURES.guest.name,
          },
        ]}
      />
    </Frame>
  ),
};

export const ErrorState: Story = {
  render: () => (
    <Frame title="Information sessions">
      <SessionCalendar state="error" message="That information session is not open for registration." sessions={[session]} />
    </Frame>
  ),
};

export const ExpiredToken: Story = {
  render: () => (
    <Frame title="Claim registration">
      <ClaimForm state="expired" message="That claim token has expired." defaultToken={SESSION_FIXTURES.claimToken} />
    </Frame>
  ),
};

export const ReusedToken: Story = {
  render: () => (
    <Frame title="Check in">
      <CheckInForm state="reused" message="Attendance is already marked for this check-in code." defaultCode={SESSION_FIXTURES.checkInToken} />
    </Frame>
  ),
};

export const PermissionDenied: Story = {
  render: () => (
    <Frame title="Session dashboard">
      <StaffSessions state="permission-denied" message="You do not have access to manage sessions." sessions={[]} />
    </Frame>
  ),
};

export const StaffDashboard: Story = {
  render: () => (
    <Frame title="Session dashboard">
      <StaffSessions
        state="ready"
        sessions={[staffSession]}
        selectedId={staffSession.id}
        qrPayload={`continua-session:${SESSION_FIXTURES.checkInToken}`}
        roster={[
          {
            id: "registration-1",
            displayName: SESSION_FIXTURES.guest.name,
            email: SESSION_FIXTURES.guest.email,
            attendance: "unknown",
            claimStatus: "unclaimed",
          },
          {
            id: "registration-2",
            displayName: SESSION_FIXTURES.secondGuest.name,
            email: SESSION_FIXTURES.secondGuest.email,
            attendance: "present",
            claimStatus: "claimed",
          },
        ]}
      />
    </Frame>
  ),
};

export const MobileCalendar: Story = {
  parameters: { viewport: { defaultViewport: "mobile1" } },
  render: () => (
    <div style={{ width: "100%", maxWidth: 390 }}>
      <Frame title="Information sessions">
        <SessionCalendar state="ready" sessions={[session]} />
      </Frame>
    </div>
  ),
};

export const TabletCalendar: Story = {
  render: () => (
    <div style={{ width: "100%", maxWidth: 768 }}>
      <Frame title="Information sessions">
        <SessionCalendar state="ready" sessions={[session]} />
      </Frame>
    </div>
  ),
};

export const DesktopCalendar: Story = {
  render: () => (
    <div style={{ width: "100%", maxWidth: 1440 }}>
      <Frame title="Information sessions">
        <SessionCalendar state="ready" sessions={[session, { ...session, id: "session-evening", title: SESSION_FIXTURES.ended.title }]} />
      </Frame>
    </div>
  ),
};

export const ReducedMotion: Story = {
  render: () => (
    <div className="session-motion">
      <Frame title="Information sessions">
        <SessionCalendar state="success" message="Registration saved." sessions={[session]} />
      </Frame>
    </div>
  ),
};
