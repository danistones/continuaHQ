import { AuthShell } from "@/components/auth/auth-shell";
import { InvitationsScreen } from "./invitations-screen";

export default function InvitationsPage() {
  return (
    <AuthShell title="Staff invitations" description="Invite program staff. Invitation email is not sent.">
      <InvitationsScreen />
    </AuthShell>
  );
}
