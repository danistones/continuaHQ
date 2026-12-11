/** Synthetic published program knowledge. Drafts stay out of answers. */

export type KnowledgeFact = {
  topicKey: string;
  heading: string;
  body: string;
  sourceLocator: string;
  keywords: string[];
  citationComplete: boolean;
};

export type ProgramSeed = {
  institutionSlug: string;
  institutionName: string;
  slug: string;
  name: string;
  track: string;
  publishedVersion: string;
  sourceTitle: string;
  facts: KnowledgeFact[];
  draftFacts: KnowledgeFact[];
};

export const PROGRAM_SEEDS: ProgramSeed[] = [
  {
    institutionSlug: "harbor-college",
    institutionName: "Harbor College",
    slug: "harbor-adn",
    name: "Harbor College ADN",
    track: "ADN",
    publishedVersion: "harbor-adn-2026.1",
    sourceTitle: "Harbor College ADN published policy",
    facts: [
      {
        topicKey: "prerequisites",
        heading: "ADN prerequisites",
        body: "Harbor College ADN requires Anatomy, Physiology, and Microbiology before the application review. Each science course must include a campus lab.",
        sourceLocator: "ADN handbook, section 2.1",
        keywords: ["prerequisite", "prerequisites", "anatomy", "physiology", "microbiology", "science", "lab", "required course"],
        citationComplete: true,
      },
      {
        topicKey: "teas",
        heading: "TEAS score",
        body: "The published Harbor College ADN minimum TEAS composite is 62. The first passing score inside the published window is the score used.",
        sourceLocator: "ADN handbook, section 3.2",
        keywords: ["teas", "exam", "score", "composite", "test"],
        citationComplete: true,
      },
      {
        topicKey: "selection",
        heading: "Selection method",
        body: "Harbor College ADN uses a published multicriteria review. Continua does not estimate admission odds.",
        sourceLocator: "ADN handbook, section 5.1",
        keywords: ["selection", "multicriteria", "points", "lottery", "odds", "chance", "admission", "get in"],
        citationComplete: true,
      },
      {
        topicKey: "cost",
        heading: "Published program cost",
        body: "The published Harbor College ADN program fee is listed as 184 dollars for the synthetic demonstration cycle.",
        sourceLocator: "ADN handbook, section 6.4",
        keywords: ["cost", "fee", "tuition", "price", "dollars"],
        citationComplete: true,
      },
      {
        topicKey: "lab-note",
        heading: "Lab modality note",
        body: "Harbor College ADN lists campus labs for required science courses. The locator for this note is not in the published citation.",
        sourceLocator: "",
        keywords: ["modality", "online lab", "campus lab note"],
        citationComplete: false,
      },
    ],
    draftFacts: [
      {
        topicKey: "draft-deadline",
        heading: "Unpublished deadline",
        body: "Draft only: Harbor ADN applications close on March 1.",
        sourceLocator: "Draft editor",
        keywords: ["deadline", "close", "march"],
        citationComplete: true,
      },
    ],
  },
  {
    institutionSlug: "harbor-college",
    institutionName: "Harbor College",
    slug: "harbor-lvn-adn",
    name: "Harbor College LVN to ADN",
    track: "LVN-ADN",
    publishedVersion: "harbor-lvn-adn-2026.1",
    sourceTitle: "Harbor College LVN to ADN published policy",
    facts: [
      {
        topicKey: "prerequisites",
        heading: "LVN to ADN prerequisites",
        body: "Harbor College LVN to ADN requires an active LVN license and Physiology completed within seven years of the target cycle.",
        sourceLocator: "LVN-ADN handbook, section 2.2",
        keywords: ["prerequisite", "prerequisites", "lvn", "license", "physiology", "recency"],
        citationComplete: true,
      },
      {
        topicKey: "selection",
        heading: "LVN to ADN selection",
        body: "Harbor College LVN to ADN uses a published points review. Continua does not estimate admission odds.",
        sourceLocator: "LVN-ADN handbook, section 5.1",
        keywords: ["selection", "points", "odds", "chance", "admission"],
        citationComplete: true,
      },
    ],
    draftFacts: [],
  },
  {
    institutionSlug: "cedar-ridge",
    institutionName: "Cedar Ridge College",
    slug: "cedar-ridge-adn",
    name: "Cedar Ridge College ADN",
    track: "ADN",
    publishedVersion: "cedar-ridge-adn-2026.2",
    sourceTitle: "Cedar Ridge College ADN published policy",
    facts: [
      {
        topicKey: "prerequisites",
        heading: "Cedar Ridge prerequisites",
        body: "Cedar Ridge College ADN accepts a combined anatomy and physiology course. Microbiology is listed separately.",
        sourceLocator: "Cedar Ridge ADN catalog, page 14",
        keywords: ["prerequisite", "prerequisites", "anatomy", "physiology", "combined", "microbiology"],
        citationComplete: true,
      },
      {
        topicKey: "teas",
        heading: "Cedar Ridge exam rule",
        body: "Cedar Ridge College ADN does not publish a TEAS requirement. The published selection method is a lottery among eligible applicants.",
        sourceLocator: "Cedar Ridge ADN catalog, page 16",
        keywords: ["teas", "exam", "lottery", "selection"],
        citationComplete: true,
      },
    ],
    draftFacts: [],
  },
];

export const UNPUBLISHED_PROGRAM = {
  slug: "harbor-adn-draft",
  name: "Harbor College ADN draft",
};
