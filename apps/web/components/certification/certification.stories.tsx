import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CERTIFICATION_FIXTURES } from "../../../../fixtures/certification";
import { CertificationWorkspace } from "./certification-workspace";
import { PublicBadge } from "./public-badge";
import type { ItemDetail, QueueItem } from "./model";

const meta = {
  title: "Institutional intelligence/Certification",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const sourceReviewed = {
  kind: "source-reviewed" as const,
  label: "Source reviewed",
  shield: false,
  sourceReviewed: true,
};

const certified = {
  kind: "certified" as const,
  label: `Verified by ${CERTIFICATION_FIXTURES.harbor.programTitle}`,
  shield: true,
  sourceReviewed: true,
};

const invalidated = {
  kind: "invalidated" as const,
  label: "Certification invalidated",
  shield: false,
  sourceReviewed: true,
};

const queue: QueueItem[] = [
  {
    versionId: "page-1",
    programTitle: CERTIFICATION_FIXTURES.harbor.programTitle,
    institutionName: CERTIFICATION_FIXTURES.harbor.name,
    subjectKind: "page",
    trackLabel: null,
    title: "Harbor College ADN program page",
    versionNumber: 1,
    contentHash: "a1b2c3d4",
    confirmationComplete: true,
    badge: sourceReviewed,
    canSign: true,
    synthetic: true,
  },
  {
    versionId: "track-1",
    programTitle: CERTIFICATION_FIXTURES.harbor.programTitle,
    institutionName: CERTIFICATION_FIXTURES.harbor.name,
    subjectKind: "track",
    trackLabel: "ADN",
    title: "ADN track",
    versionNumber: 1,
    contentHash: "b2c3d4e5",
    confirmationComplete: false,
    badge: {
      kind: "uncertified",
      label: "Not certified",
      shield: false,
      sourceReviewed: false,
    },
    canSign: true,
    synthetic: true,
  },
];

const detail: ItemDetail = {
  versionId: "page-1",
  programTitle: CERTIFICATION_FIXTURES.harbor.programTitle,
  institutionName: CERTIFICATION_FIXTURES.harbor.name,
  subjectKind: "page",
  trackLabel: null,
  title: "Harbor College ADN program page",
  summary: "Published program page for the synthetic Harbor College ADN demonstration.",
  requirementsText:
    "Harbor College ADN applicants complete the published prerequisites before the application window.",
  versionNumber: 1,
  contentHash: "a1b2c3d4",
  confirmationComplete: true,
  confirmationNotes: "Synthetic confirmation.",
  answers: {
    wordingMatchesSource: true,
    citationsAccurate: true,
    trackScopeCorrect: true,
    cycleDataAccurate: true,
    staffAttestation: true,
  },
  badge: sourceReviewed,
  citations: [
    {
      claim: "Prerequisites are completed before the application window.",
      locator: "Catalog, ADN admissions",
      quote: "Harbor College ADN applicants complete the published prerequisites before the application window.",
      sourceTitle: "ADN catalog page",
      sourceLocator: "https://example.test/harbor/adn/catalog",
      originalWording:
        "Harbor College ADN applicants complete the published prerequisites before the application window.",
      retrievedAt: CERTIFICATION_FIXTURES.retrievedAt,
      reviewStatus: "source-reviewed",
      reviewedByRole: "founder",
    },
  ],
  signatureLabel: null,
  invalidationReason: null,
  canConfirm: true,
  canSign: true,
  founderReviewOnly: false,
  roleKey: "program_director",
};

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-2 text-2xl font-medium text-fu-ink">Program certification</h1>
      <p className="mb-6 text-sm text-fu-body">Synthetic fixture. External side effects are off.</p>
      {children}
    </main>
  );
}

export const Loading: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace state="loading" />
    </Frame>
  ),
};

export const EmptyQueue: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace state="empty" />
    </Frame>
  ),
};

export const Success: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace
        state="success"
        items={queue.map((item) => (item.versionId === "page-1" ? { ...item, badge: certified } : item))}
        detail={{ ...detail, badge: certified, signatureLabel: certified.label }}
        successMessage={`Signed as ${certified.label}.`}
      />
    </Frame>
  ),
};

export const ErrorState: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace
        state="error"
        message="The certification queue could not be read."
        onRetry={() => undefined}
      />
    </Frame>
  ),
};

export const IncompleteConfirmation: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace
        state="incomplete"
        items={queue}
        detail={{
          ...detail,
          confirmationComplete: false,
          answers: {
            wordingMatchesSource: true,
            citationsAccurate: false,
            trackScopeCorrect: true,
            cycleDataAccurate: false,
            staffAttestation: false,
          },
        }}
      />
    </Frame>
  ),
};

export const InvalidatedCertification: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace
        state="invalidated"
        items={queue.map((item) => (item.versionId === "page-1" ? { ...item, badge: invalidated } : item))}
        detail={{
          ...detail,
          badge: invalidated,
          invalidationReason: "A later published change invalidated this certification.",
        }}
      />
    </Frame>
  ),
};

export const PermissionDenied: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace state="permission-denied" />
    </Frame>
  ),
};

function ReadyQueueDemo() {
  const [selected, setSelected] = useState("page-1");
  const trackDetail: ItemDetail = {
    ...detail,
    versionId: "track-1",
    subjectKind: "track",
    trackLabel: "ADN",
    title: "ADN track",
    summary: "Published ADN track requirements.",
    requirementsText: "The ADN track requires anatomy, physiology, and microbiology within five years.",
    contentHash: "b2c3d4e5",
    confirmationComplete: false,
    answers: null,
    confirmationNotes: "",
    badge: queue[1].badge,
    citations: [
      {
        claim: "Science courses stay within five years.",
        locator: "ADN track, science recency",
        quote: "The ADN track requires anatomy, physiology, and microbiology within five years.",
        sourceTitle: "ADN track requirements",
        sourceLocator: "https://example.test/harbor/adn/track",
        originalWording: "The ADN track requires anatomy, physiology, and microbiology within five years.",
        retrievedAt: CERTIFICATION_FIXTURES.retrievedAt,
        reviewStatus: "unreviewed",
        reviewedByRole: null,
      },
    ],
  };
  return (
    <CertificationWorkspace
      state="ready"
      items={queue}
      detail={selected === "track-1" ? trackDetail : detail}
      onSelect={setSelected}
    />
  );
}

export const ReadyQueue: Story = {
  render: () => (
    <Frame>
      <ReadyQueueDemo />
    </Frame>
  ),
};

export const FounderSourceReview: Story = {
  render: () => (
    <Frame>
      <CertificationWorkspace
        state="ready"
        founderReviewOnly
        items={queue}
        detail={{ ...detail, canConfirm: false, canSign: false, founderReviewOnly: true, roleKey: "founder" }}
      />
    </Frame>
  ),
};

export const PublicCertified: Story = {
  render: () => (
    <Frame>
      <PublicBadge
        state="ready"
        programTitle={CERTIFICATION_FIXTURES.harbor.programTitle}
        institutionName={CERTIFICATION_FIXTURES.harbor.name}
        title={detail.title}
        versionNumber={1}
        badge={certified}
        citations={detail.citations}
      />
    </Frame>
  ),
};

export const PublicSourceReviewed: Story = {
  render: () => (
    <Frame>
      <PublicBadge
        state="ready"
        programTitle={CERTIFICATION_FIXTURES.harbor.programTitle}
        institutionName={CERTIFICATION_FIXTURES.harbor.name}
        title={detail.title}
        versionNumber={1}
        badge={sourceReviewed}
        citations={detail.citations}
      />
    </Frame>
  ),
};

export const PublicInvalidated: Story = {
  render: () => (
    <Frame>
      <PublicBadge
        state="ready"
        programTitle={CERTIFICATION_FIXTURES.harbor.programTitle}
        institutionName={CERTIFICATION_FIXTURES.harbor.name}
        title={detail.title}
        versionNumber={2}
        badge={invalidated}
        citations={detail.citations}
      />
    </Frame>
  ),
};
