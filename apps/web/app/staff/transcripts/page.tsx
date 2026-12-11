import { IntakeShell } from "@/modules/admissions/transcript-intake/IntakeShell";
import { TranscriptsScreen } from "./transcripts-screen";

export default function StaffTranscriptsPage() {
  return (
    <IntakeShell
      title="Transcript intake"
      description="Review simulated official transcript messages, confirm student matches, and keep unmatched items quarantined."
    >
      <TranscriptsScreen />
    </IntakeShell>
  );
}
