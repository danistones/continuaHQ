import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  AUTH_FIXTURES,
  MEMBERSHIP_FIXTURES,
  STAFF_ROLE_PERMISSIONS,
} from "../../../../fixtures/auth";
import { AuthShell } from "./auth-shell";
import { MembershipAdmin } from "./membership-admin";
import { RoleDisplay } from "./role-display";

const meta = {
  title: "Auth/Memberships",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Frame({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <AuthShell wide title={title} description="Synthetic fixture. External side effects are off.">
      {children}
    </AuthShell>
  );
}

const staffPermissions = STAFF_ROLE_PERMISSIONS.map((permission) => ({ ...permission }));

export const MembershipsLoading: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin state="loading" />
    </Frame>
  ),
};
export const MembershipsEmpty: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin state="empty" />
    </Frame>
  ),
};
export const MembershipsSuccess: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin
        state="success"
        message="The staff role is saved. Permission records follow the new role."
        members={[...MEMBERSHIP_FIXTURES]}
      />
    </Frame>
  ),
};
export const MembershipsReady: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin
        state="ready"
        members={[...MEMBERSHIP_FIXTURES]}
        onChangeRole={() => undefined}
        onRevoke={() => undefined}
        onRestore={() => undefined}
      />
    </Frame>
  ),
};
export const MembershipsError: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin
        state="error"
        members={[...MEMBERSHIP_FIXTURES]}
        message="You cannot revoke your own membership."
      />
    </Frame>
  ),
};
export const MembershipsIncomplete: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin state="incomplete" />
    </Frame>
  ),
};
export const MembershipsPermissionDenied: Story = {
  render: () => (
    <Frame title="Memberships">
      <MembershipAdmin state="permission-denied" />
    </Frame>
  ),
};

function roleStory(roleLabel: string): Story {
  return {
    render: () => (
      <Frame title="Role">
        <RoleDisplay
          state="ready"
          roleLabel={roleLabel}
          institutionName={AUTH_FIXTURES.institution.name}
          membershipStatus="active"
          permissions={staffPermissions}
        />
      </Frame>
    ),
  };
}

export const RoleCounselor = roleStory("Counselor");
export const RoleProgramDirector = roleStory("Program director");
export const RoleProgramCoordinator = roleStory("Program coordinator");
export const RoleProgramAdmin = roleStory("Program admin");

export const RoleLoading: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay state="loading" />
    </Frame>
  ),
};
export const RoleEmpty: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay state="empty" />
    </Frame>
  ),
};
export const RoleSuccess: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay
        state="success"
        roleLabel="Counselor"
        institutionName={AUTH_FIXTURES.institution.name}
        membershipStatus="active"
        permissions={staffPermissions}
      />
    </Frame>
  ),
};
export const RoleError: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay state="error" message="The role could not be loaded." />
    </Frame>
  ),
};
export const RoleIncomplete: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay state="incomplete" />
    </Frame>
  ),
};
export const RolePermissionDenied: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay state="permission-denied" />
    </Frame>
  ),
};
export const RoleLimitedGrants: Story = {
  render: () => (
    <Frame title="Role">
      <RoleDisplay
        state="ready"
        roleLabel="Counselor"
        institutionName={AUTH_FIXTURES.institution.name}
        membershipStatus="active"
        permissions={staffPermissions.map((permission) =>
          permission.key === "policies.certify" ? { ...permission, granted: false } : permission,
        )}
      />
    </Frame>
  ),
};
