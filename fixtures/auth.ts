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

export const EXTERNAL_EFFECTS = {
  email: false,
  sms: false,
  model: false,
  extraction: false,
  webFetch: false,
} as const;
