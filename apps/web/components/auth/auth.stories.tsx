import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AUTH_FIXTURES } from "../../../../fixtures/auth";
import { SignInForm } from "./sign-in-form";
import { SignUpForm } from "./sign-up-form";
import { InviteForm } from "./invite-form";
import { AccountPanel } from "./account-panel";
import { InvitationsPanel } from "./invitations-panel";
import { AuthShell } from "./auth-shell";

const meta = {
  title: "Auth/Screens",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <AuthShell title="Authentication" description="Synthetic fixture. External side effects are off.">
      {children}
    </AuthShell>
  );
}

export const SignInLoading: Story = {
  render: () => (
    <Frame>
      <SignInForm state="loading" />
    </Frame>
  ),
};
export const SignInEmpty: Story = {
  render: () => (
    <Frame>
      <SignInForm state="empty" />
    </Frame>
  ),
};
export const SignInSuccess: Story = {
  render: () => (
    <Frame>
      <SignInForm state="success" />
    </Frame>
  ),
};
export const SignInError: Story = {
  render: () => (
    <Frame>
      <SignInForm state="error" message={`No match for ${AUTH_FIXTURES.student.email}.`} />
    </Frame>
  ),
};
export const SignInIncomplete: Story = {
  render: () => (
    <Frame>
      <SignInForm state="incomplete" />
    </Frame>
  ),
};
export const SignInPermissionDenied: Story = {
  render: () => (
    <Frame>
      <SignInForm state="permission-denied" audience="staff" />
    </Frame>
  ),
};

export const SignUpLoading: Story = { render: () => <Frame><SignUpForm state="loading" /></Frame> };
export const SignUpEmpty: Story = { render: () => <Frame><SignUpForm state="empty" /></Frame> };
export const SignUpSuccess: Story = { render: () => <Frame><SignUpForm state="success" /></Frame> };
export const SignUpError: Story = {
  render: () => (
    <Frame>
      <SignUpForm state="error" message="An account already uses this email." />
    </Frame>
  ),
};
export const SignUpIncomplete: Story = { render: () => <Frame><SignUpForm state="incomplete" /></Frame> };
export const SignUpPermissionDenied: Story = {
  render: () => (
    <Frame>
      <SignUpForm state="permission-denied" />
    </Frame>
  ),
};

export const InviteLoading: Story = { render: () => <Frame><InviteForm state="loading" /></Frame> };
export const InviteEmpty: Story = { render: () => <Frame><InviteForm state="empty" /></Frame> };
export const InviteSuccess: Story = { render: () => <Frame><InviteForm state="success" /></Frame> };
export const InviteError: Story = {
  render: () => (
    <Frame>
      <InviteForm state="error" message="This invitation has expired." />
    </Frame>
  ),
};
export const InviteIncomplete: Story = { render: () => <Frame><InviteForm state="incomplete" /></Frame> };
export const InvitePermissionDenied: Story = {
  render: () => (
    <Frame>
      <InviteForm state="permission-denied" />
    </Frame>
  ),
};

export const AccountLoading: Story = { render: () => <Frame><AccountPanel state="loading" /></Frame> };
export const AccountEmpty: Story = { render: () => <Frame><AccountPanel state="empty" /></Frame> };
export const AccountSuccess: Story = {
  render: () => (
    <Frame>
      <AccountPanel
        state="ready"
        displayName={AUTH_FIXTURES.student.name}
        email={AUTH_FIXTURES.student.email}
        roleLabel="Student"
        permissions={["account.readOwn", "account.manageOwn"]}
      />
    </Frame>
  ),
};
export const AccountError: Story = { render: () => <Frame><AccountPanel state="error" /></Frame> };
export const AccountIncomplete: Story = {
  render: () => (
    <Frame>
      <AccountPanel state="incomplete" email={AUTH_FIXTURES.student.email} />
    </Frame>
  ),
};
export const AccountPermissionDenied: Story = {
  render: () => (
    <Frame>
      <AccountPanel state="permission-denied" />
    </Frame>
  ),
};

export const InvitationsLoading: Story = { render: () => <Frame><InvitationsPanel state="loading" /></Frame> };
export const InvitationsEmpty: Story = {
  render: () => (
    <Frame>
      <InvitationsPanel state="empty" institutions={[{ id: "harbor", name: AUTH_FIXTURES.institution.name }]} />
    </Frame>
  ),
};
export const InvitationsSuccess: Story = {
  render: () => (
    <Frame>
      <InvitationsPanel
        state="success"
        createdToken={AUTH_FIXTURES.invitationToken}
        invitations={[
          {
            id: "inv-1",
            email: AUTH_FIXTURES.counselor.email,
            roleKey: AUTH_FIXTURES.counselor.role,
            status: "pending",
          },
        ]}
        institutions={[{ id: "harbor", name: AUTH_FIXTURES.institution.name }]}
      />
    </Frame>
  ),
};
export const InvitationsError: Story = {
  render: () => (
    <Frame>
      <InvitationsPanel state="error" message="Enter a valid email address." />
    </Frame>
  ),
};
export const InvitationsIncomplete: Story = {
  render: () => (
    <Frame>
      <InvitationsPanel state="incomplete" />
    </Frame>
  ),
};
export const InvitationsPermissionDenied: Story = {
  render: () => (
    <Frame>
      <InvitationsPanel state="permission-denied" />
    </Frame>
  ),
};
