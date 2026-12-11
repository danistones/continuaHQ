import { IntakeShell } from "@/modules/admissions/transcript-intake/IntakeShell";
import { DeliveriesScreen } from "./deliveries-screen";

export default function TranscriptsPage() {
  return (
    <IntakeShell
      title="Transcript deliveries"
      description="Track official transcript deliveries attached to this account. Official status is not inferred from a sender address."
    >
      <DeliveriesScreen />
    </IntakeShell>
  );
}
