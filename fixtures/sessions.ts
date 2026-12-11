/** Synthetic info-session fixtures. No real people, emails, or attendance records. */
export const SESSION_FIXTURES = {
  institution: {
    name: "Harbor College",
    slug: "harbor-college",
    synthetic: true,
  },
  upcoming: {
    title: "Harbor ADN information session",
    programLabel: "ADN",
    location: "Harbor Hall, room 12",
    format: "in_person" as const,
  },
  ended: {
    title: "Harbor ADN evening information session",
    programLabel: "ADN",
    location: "Online",
    format: "online" as const,
  },
  guest: {
    name: "Sam Rivera",
    email: "sam.rivera@example.test",
  },
  secondGuest: {
    name: "Priya Shah",
    email: "priya.shah@example.test",
  },
  claimToken: "fixture-claim-token",
  checkInToken: "fixture-check-in-token",
  correctionNote: "Marked present after the scanner missed the code.",
} as const;
