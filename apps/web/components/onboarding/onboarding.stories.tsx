import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { OnboardingModule } from "../../modules/student-onboarding/OnboardingModule";
import type { OnboardingSnapshot } from "../../modules/student-onboarding/contract";
import {
  CONFIRM_SNAPSHOT,
  DISCREPANCY_SNAPSHOT,
  EMPTY_SNAPSHOT,
  PARSE_FAILED_SNAPSHOT,
  PARSE_PENDING_SNAPSHOT,
  SKIPPED_SNAPSHOT,
  SUCCESS_SNAPSHOT,
} from "../../../../fixtures/onboarding";

const meta = {
  title: "Authentication and onboarding/Student onboarding",
  component: OnboardingModule,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof OnboardingModule>;

export default meta;
type Story = StoryObj<typeof OnboardingModule>;

const ready = SUCCESS_SNAPSHOT as OnboardingSnapshot;

export const Loading: Story = {
  render: () => <OnboardingModule state="loading" />,
};

export const EmptyStart: Story = {
  render: () => <OnboardingModule state="empty" snapshot={EMPTY_SNAPSHOT as OnboardingSnapshot} />,
};

export const SkippedOptionalStep: Story = {
  render: () => <OnboardingModule state="skipped" snapshot={SKIPPED_SNAPSHOT as OnboardingSnapshot} />,
};

export const IncompleteConsent: Story = {
  render: () => (
    <OnboardingModule
      state="incomplete-consent"
      snapshot={
        {
          ...SKIPPED_SNAPSHOT,
          progress: { ...SKIPPED_SNAPSHOT.progress, currentStep: "consent", started: true },
        } as OnboardingSnapshot
      }
    />
  ),
};

export const ParsePending: Story = {
  render: () => <OnboardingModule state="parse-pending" snapshot={PARSE_PENDING_SNAPSHOT as OnboardingSnapshot} />,
};

export const ParseFailedManualEntry: Story = {
  render: () => <OnboardingModule state="parse-failed" snapshot={PARSE_FAILED_SNAPSHOT as OnboardingSnapshot} />,
};

export const ConfirmationBeforeWrite: Story = {
  render: () => <OnboardingModule state="confirm" snapshot={CONFIRM_SNAPSHOT as OnboardingSnapshot} />,
};

export const Success: Story = {
  render: () => <OnboardingModule state="success" snapshot={ready} />,
};

export const ErrorState: Story = {
  render: () => <OnboardingModule state="error" message="The onboarding record could not be saved." />,
};

export const PermissionDenied: Story = {
  render: () => <OnboardingModule state="permission-denied" />,
};

export const Discrepancies: Story = {
  render: () => <OnboardingModule state="ready" snapshot={DISCREPANCY_SNAPSHOT as OnboardingSnapshot} />,
};

export const ReadyRecord: Story = {
  render: () => (
    <OnboardingModule
      state="ready"
      snapshot={
        {
          ...SUCCESS_SNAPSHOT,
          progress: { ...SUCCESS_SNAPSHOT.progress, currentStep: "programs", finishedAt: null },
        } as OnboardingSnapshot
      }
    />
  ),
};
