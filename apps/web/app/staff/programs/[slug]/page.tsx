import { ProgramShell } from "@/components/programs/program-shell";
import { StaffEditorScreen } from "./staff-editor-screen";

export default async function StaffProgramEditorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ProgramShell
      title="Edit program policy"
      description="Edit the draft policy, cycles, sources, restrictions, and selection criteria. Publishing records the change."
    >
      <StaffEditorScreen slug={slug} />
    </ProgramShell>
  );
}
