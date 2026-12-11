import { ProgramShell } from "@/components/programs/program-shell";
import { DirectoryScreen } from "./directory-screen";

export default function ProgramsPage() {
  return (
    <ProgramShell
      title="Published programs"
      description="Browse synthetic published programs by field, credential, region, and cycle status. Draft programs stay hidden."
    >
      <DirectoryScreen />
    </ProgramShell>
  );
}
