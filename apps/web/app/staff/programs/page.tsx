import { ProgramShell } from "@/components/programs/program-shell";
import { StaffProgramsScreen } from "./staff-programs-screen";

export default function StaffProgramsPage() {
  return (
    <ProgramShell
      title="Program editor"
      description="Staff drafts stay off the public pages until a draft is published."
    >
      <StaffProgramsScreen />
    </ProgramShell>
  );
}
