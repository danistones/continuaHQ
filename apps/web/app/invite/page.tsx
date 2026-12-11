import { AuthShell } from "@/components/auth/auth-shell";
import { InviteScreen } from "./invite-screen";

export default function InvitePage() {
  return (
    <AuthShell
      title="Accept a staff invitation"
      description="Counselors, program directors, program coordinators, program admins, and the founder join with an invitation."
    >
      <InviteScreen />
    </AuthShell>
  );
}
