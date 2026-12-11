import { AuthShell } from "@/components/auth/auth-shell";
import { InvitationsScreen } from "./invitations-screen";

export default function InvitationsPage() {
  return (
    <AuthShell
      wide
      title="Staff invitations"
      description="Invite a counselor, program director, program coordinator, or program admin. Invitation email is not sent."
    >
      <InvitationsScreen />
    </AuthShell>
  );
}
