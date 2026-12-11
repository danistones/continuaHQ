/** Synthetic auth fixtures. No real people, emails, or credentials. */
export const AUTH_FIXTURES = {
  student: {
    name: "Avery Chen",
    email: "avery.chen@example.test",
    role: "student",
  },
  counselor: {
    name: "Jordan Hale",
    email: "jordan.hale@example.test",
    role: "counselor",
  },
  director: {
    name: "Morgan Ellis",
    email: "morgan.ellis@example.test",
    role: "program_director",
  },
  coordinator: {
    name: "Riley Shah",
    email: "riley.shah@example.test",
    role: "program_coordinator",
  },
  admin: {
    name: "Casey Nguyen",
    email: "casey.nguyen@example.test",
    role: "program_admin",
  },
  founder: {
    name: "Platform Owner",
    email: "owner@example.test",
    role: "founder",
  },
  institution: {
    name: "Harbor College",
    slug: "harbor-college",
    synthetic: true,
  },
  invitationToken: "fixture-invitation-token",
} as const;

/** Staff permission records used by role display stories. Every staff role currently holds each staff grant. */
export const STAFF_ROLE_PERMISSIONS = [
  { key: "account.readOwn", label: "Read own account", area: "account", granted: true },
  { key: "account.manageOwn", label: "Manage own account", area: "account", granted: true },
  { key: "staff.access", label: "Open staff features", area: "staff", granted: true },
  { key: "memberships.manage", label: "Manage memberships", area: "memberships", granted: true },
  { key: "invitations.manage", label: "Manage invitations", area: "invitations", granted: true },
  { key: "programs.read", label: "Read programs", area: "programs", granted: true },
  { key: "programs.write", label: "Edit programs", area: "programs", granted: true },
  { key: "policies.read", label: "Read policies", area: "policies", granted: true },
  { key: "policies.write", label: "Edit policies", area: "policies", granted: true },
  { key: "policies.certify", label: "Certify policies", area: "policies", granted: true },
  { key: "sessions.manage", label: "Manage info sessions", area: "sessions", granted: true },
  { key: "messages.read", label: "Read program messages", area: "messages", granted: true },
  { key: "messages.write", label: "Write program messages", area: "messages", granted: true },
  { key: "caseload.read", label: "Read consented caseload", area: "caseload", granted: true },
  { key: "transcripts.review", label: "Review transcripts", area: "transcripts", granted: true },
  { key: "owner.dashboard", label: "Open the owner dashboard", area: "owner", granted: false },
  { key: "owner.usage", label: "Read usage and cost", area: "owner", granted: false },
] as const;

export const MEMBERSHIP_FIXTURES = [
  {
    id: "membership-counselor",
    displayName: "Jordan Hale",
    email: "jordan.hale@example.test",
    roleKey: "counselor",
    roleLabel: "Counselor",
    institutionName: "Harbor College",
    status: "active" as const,
    isSelf: false,
  },
  {
    id: "membership-director",
    displayName: "Morgan Ellis",
    email: "morgan.ellis@example.test",
    roleKey: "program_director",
    roleLabel: "Program director",
    institutionName: "Harbor College",
    status: "active" as const,
    isSelf: true,
  },
  {
    id: "membership-coordinator",
    displayName: "Riley Shah",
    email: "riley.shah@example.test",
    roleKey: "program_coordinator",
    roleLabel: "Program coordinator",
    institutionName: "Harbor College",
    status: "active" as const,
    isSelf: false,
  },
  {
    id: "membership-admin",
    displayName: "Casey Nguyen",
    email: "casey.nguyen@example.test",
    roleKey: "program_admin",
    roleLabel: "Program admin",
    institutionName: "Harbor College",
    status: "revoked" as const,
    isSelf: false,
  },
];

export const INVITATION_FIXTURES = [
  {
    id: "inv-counselor",
    email: "jordan.hale@example.test",
    roleKey: "counselor",
    roleLabel: "Counselor",
    status: "pending",
    expiresAt: Date.UTC(2026, 11, 24),
    institutionName: "Harbor College",
  },
  {
    id: "inv-director",
    email: "morgan.ellis@example.test",
    roleKey: "program_director",
    roleLabel: "Program director",
    status: "expired",
    expiresAt: Date.UTC(2026, 10, 1),
    institutionName: "Harbor College",
  },
  {
    id: "inv-coordinator",
    email: "riley.shah@example.test",
    roleKey: "program_coordinator",
    roleLabel: "Program coordinator",
    status: "accepted",
    expiresAt: Date.UTC(2026, 11, 20),
    institutionName: "Harbor College",
  },
  {
    id: "inv-admin",
    email: "casey.nguyen@example.test",
    roleKey: "program_admin",
    roleLabel: "Program admin",
    status: "pending",
    expiresAt: Date.UTC(2026, 11, 28),
    institutionName: "Harbor College",
  },
];

export const EXTERNAL_EFFECTS = {
  email: false,
  sms: false,
  model: false,
  extraction: false,
  webFetch: false,
} as const;
