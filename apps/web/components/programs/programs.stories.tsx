import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  COMPARE_FIXTURE,
  DIRECTORY_FACETS,
  DIRECTORY_FIXTURE,
  HARBOR_DETAIL,
  STAFF_EDITOR_FIXTURE,
  STAFF_LIST_FIXTURE,
} from "../../../../fixtures/programViews";
import { ProgramDirectory } from "./program-directory";
import { ProgramDetailView } from "./program-detail";
import { ProgramCompareView } from "./program-compare";
import { ProgramShell } from "./program-shell";
import { StaffProgramEditor, StaffProgramList } from "./staff-program-editor";

const meta = {
  title: "Programs/Screens",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <ProgramShell title={title} description="Synthetic fixture. External side effects are off.">
      {children}
    </ProgramShell>
  );
}

export const DirectoryLoading: Story = {
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="loading" />
    </Frame>
  ),
};
export const DirectoryEmpty: Story = {
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="empty" />
    </Frame>
  ),
};
export const DirectorySuccess: Story = {
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="success" programs={DIRECTORY_FIXTURE} facets={DIRECTORY_FACETS} />
    </Frame>
  ),
};
export const DirectoryError: Story = {
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="error" />
    </Frame>
  ),
};
export const DirectoryNotFound: Story = {
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="not-found" />
    </Frame>
  ),
};
export const DirectoryPermissionDenied: Story = {
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="permission-denied" />
    </Frame>
  ),
};

export const DetailLoading: Story = {
  render: () => (
    <Frame title="Program requirements">
      <ProgramDetailView state="loading" />
    </Frame>
  ),
};
export const DetailEmpty: Story = {
  render: () => (
    <Frame title="Program requirements">
      <ProgramDetailView state="empty" />
    </Frame>
  ),
};
export const DetailSuccess: Story = {
  render: () => (
    <Frame title="Program requirements">
      <ProgramDetailView state="success" program={HARBOR_DETAIL} />
    </Frame>
  ),
};
export const DetailError: Story = {
  render: () => (
    <Frame title="Program requirements">
      <ProgramDetailView state="error" />
    </Frame>
  ),
};
export const DetailNotFound: Story = {
  render: () => (
    <Frame title="Program requirements">
      <ProgramDetailView state="not-found" />
    </Frame>
  ),
};
export const DetailPermissionDenied: Story = {
  render: () => (
    <Frame title="Program requirements">
      <ProgramDetailView state="permission-denied" />
    </Frame>
  ),
};

export const CompareLoading: Story = {
  render: () => (
    <Frame title="Compare programs">
      <ProgramCompareView state="loading" />
    </Frame>
  ),
};
export const CompareEmpty: Story = {
  render: () => (
    <Frame title="Compare programs">
      <ProgramCompareView state="empty" />
    </Frame>
  ),
};
export const CompareSuccess: Story = {
  render: () => (
    <Frame title="Compare programs">
      <ProgramCompareView state="success" result={COMPARE_FIXTURE} />
    </Frame>
  ),
};
export const CompareError: Story = {
  render: () => (
    <Frame title="Compare programs">
      <ProgramCompareView state="error" />
    </Frame>
  ),
};
export const CompareNotFound: Story = {
  render: () => (
    <Frame title="Compare programs">
      <ProgramCompareView state="not-found" />
    </Frame>
  ),
};
export const ComparePermissionDenied: Story = {
  render: () => (
    <Frame title="Compare programs">
      <ProgramCompareView state="permission-denied" />
    </Frame>
  ),
};

export const StaffListSuccess: Story = {
  render: () => (
    <Frame title="Program editor">
      <StaffProgramList state="success" programs={STAFF_LIST_FIXTURE} />
    </Frame>
  ),
};
export const StaffEditorSuccess: Story = {
  render: () => (
    <Frame title="Edit program policy">
      <StaffProgramEditor state="success" program={STAFF_EDITOR_FIXTURE} />
    </Frame>
  ),
};
export const StaffEditorPermissionDenied: Story = {
  render: () => (
    <Frame title="Edit program policy">
      <StaffProgramEditor state="permission-denied" />
    </Frame>
  ),
};
export const StaffEditorLoading: Story = {
  render: () => (
    <Frame title="Edit program policy">
      <StaffProgramEditor state="loading" />
    </Frame>
  ),
};
export const DirectoryReducedMotion: Story = {
  parameters: { chromatic: { prefersReducedMotion: "reduce" } },
  render: () => (
    <Frame title="Published programs">
      <div>
        <ProgramDirectory state="success" programs={DIRECTORY_FIXTURE} facets={DIRECTORY_FACETS} />
      </div>
    </Frame>
  ),
};
export const DirectoryNarrow: Story = {
  parameters: { viewport: { defaultViewport: "mobile1" } },
  render: () => (
    <Frame title="Published programs">
      <ProgramDirectory state="success" programs={DIRECTORY_FIXTURE} facets={DIRECTORY_FACETS} />
    </Frame>
  ),
};
