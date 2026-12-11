import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { EDUCATION_PLAN_FIXTURES } from "../../../../fixtures/education-plan";
import { EducationPlan } from "./EducationPlan";

const meta = {
  title: "Academic planning/Education plan",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-2xl font-medium tracking-tight text-fu-ink">Education plan</h1>
        <p className="mb-6 text-sm text-fu-body">Synthetic fixture. External side effects are off.</p>
        <Story />
      </main>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Loading: Story = {
  render: () => <EducationPlan state="loading" />,
};

export const EmptyPlan: Story = {
  render: () => <EducationPlan state="empty" view={EDUCATION_PLAN_FIXTURES.empty} />,
};

export const Success: Story = {
  render: () => <EducationPlan state="success" view={EDUCATION_PLAN_FIXTURES.success} />,
};

export const ErrorState: Story = {
  render: () => <EducationPlan state="error" message="The plan query failed." />,
};

export const Incomplete: Story = {
  render: () => <EducationPlan state="incomplete" view={EDUCATION_PLAN_FIXTURES.incomplete} />,
};

export const PermissionDenied: Story = {
  render: () => <EducationPlan state="permission-denied" />,
};

export const UnknownCycleDates: Story = {
  render: () => <EducationPlan state="success" view={EDUCATION_PLAN_FIXTURES.unknownDates} />,
};

export const Narrow: Story = {
  parameters: { viewport: { defaultViewport: "mobile1" } },
  render: () => (
    <div style={{ width: 390 }}>
      <EducationPlan state="success" view={EDUCATION_PLAN_FIXTURES.success} />
    </div>
  ),
};
