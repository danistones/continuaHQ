import { AUTH_FIXTURES } from "./auth";

export const PROGRAM_CHAT_FIXTURES = {
  student: AUTH_FIXTURES.student,
  counselor: AUTH_FIXTURES.counselor,
  programs: [
    {
      id: "harbor-adn",
      slug: "harbor-adn",
      name: "Harbor College ADN",
      track: "ADN",
      versionLabel: "harbor-adn-2026.1",
      institutionName: "Harbor College",
    },
    {
      id: "harbor-lvn-adn",
      slug: "harbor-lvn-adn",
      name: "Harbor College LVN to ADN",
      track: "LVN-ADN",
      versionLabel: "harbor-lvn-adn-2026.1",
      institutionName: "Harbor College",
    },
    {
      id: "cedar-ridge-adn",
      slug: "cedar-ridge-adn",
      name: "Cedar Ridge College ADN",
      track: "ADN",
      versionLabel: "cedar-ridge-adn-2026.2",
      institutionName: "Cedar Ridge College",
    },
  ],
  threads: [
    { id: "thread-harbor", title: "Harbor College ADN", programId: "harbor-adn", updatedAt: 1 },
  ],
  successMessages: [
    {
      id: "m1",
      role: "user" as const,
      body: "What are the ADN prerequisites?",
      citationState: "none" as const,
      citations: [],
      offerAskProgram: false,
      createdAt: 1,
    },
    {
      id: "m2",
      role: "assistant" as const,
      body: "Harbor College ADN requires Anatomy, Physiology, and Microbiology before the application review. Each science course must include a campus lab. Cited from policy version harbor-adn-2026.1.",
      citationState: "complete" as const,
      policyVersionLabel: "harbor-adn-2026.1",
      citations: [
        {
          versionLabel: "harbor-adn-2026.1",
          locator: "ADN handbook, section 2.1",
          excerpt:
            "Harbor College ADN requires Anatomy, Physiology, and Microbiology before the application review.",
          heading: "ADN prerequisites",
        },
      ],
      offerAskProgram: false,
      createdAt: 2,
    },
  ],
  unknownMessages: [
    {
      id: "u1",
      role: "user" as const,
      body: "When is the application deadline?",
      citationState: "none" as const,
      citations: [],
      offerAskProgram: false,
      createdAt: 1,
    },
    {
      id: "u2",
      role: "assistant" as const,
      body: "That is not in the published data. You can ask the program. Nothing is sent until you confirm.",
      citationState: "unknown" as const,
      policyVersionLabel: "harbor-adn-2026.1",
      citations: [],
      offerAskProgram: true,
      createdAt: 2,
    },
  ],
  incompleteMessages: [
    {
      id: "i1",
      role: "assistant" as const,
      body: "Harbor College ADN lists campus labs for required science courses. The citation for policy version harbor-adn-2026.1 is incomplete.",
      citationState: "incomplete" as const,
      policyVersionLabel: "harbor-adn-2026.1",
      citations: [
        {
          versionLabel: "harbor-adn-2026.1",
          locator: "",
          excerpt: "Harbor College ADN lists campus labs for required science courses.",
          heading: "Lab modality note",
        },
      ],
      offerAskProgram: true,
      createdAt: 1,
    },
  ],
  savedCitations: [
    {
      id: "c1",
      versionLabel: "harbor-adn-2026.1",
      locator: "ADN handbook, section 2.1",
      excerpt: "Harbor College ADN requires Anatomy, Physiology, and Microbiology before the application review.",
      heading: "ADN prerequisites",
      programName: "Harbor College ADN",
    },
  ],
} as const;
