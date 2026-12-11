import { SessionShell } from "@/components/sessions/session-shell";
import { ClaimScreen } from "./claim-screen";

export default function ClaimPage() {
  return (
    <SessionShell title="Claim registration" description="Use the claim token from guest registration. Expired and reused tokens are rejected.">
      <ClaimScreen />
    </SessionShell>
  );
}
