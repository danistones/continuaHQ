/** Synthetic certification fixtures. No real programs, people, or sources. */
export const CERTIFICATION_FIXTURES = {
  harbor: {
    name: "Harbor College",
    slug: "harbor-college",
    programSlug: "harbor-adn",
    programTitle: "Harbor College ADN",
    synthetic: true,
  },
  cedar: {
    name: "Cedar Ridge College",
    slug: "cedar-ridge-college",
    programSlug: "cedar-ridge-vn",
    programTitle: "Cedar Ridge VN",
    synthetic: true,
  },
  retrievedAt: Date.UTC(2026, 11, 9),
  questions: [
    "The page or track wording matches the published source wording.",
    "Citations, locators, and retrieval dates are accurate for this version.",
    "The track scope is correct for this page or track.",
    "Cycle dates, requirements, and program information are accurate for this version.",
    "I am authorized program staff confirming this published version. Student input does not certify it.",
  ],
} as const;

export const EXTERNAL_EFFECTS_OFF = {
  email: false,
  sms: false,
  model: false,
  extraction: false,
  webFetch: false,
} as const;
