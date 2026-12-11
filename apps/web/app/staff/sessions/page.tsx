import { SessionShell } from "@/components/sessions/session-shell";
import { StaffSessionsScreen } from "./staff-sessions-screen";

export default function StaffSessionsPage() {
  return (
    <SessionShell
      title="Session dashboard"
      description="Publish sessions, open the end-of-session QR, and correct attendance with an audit note."
    >
      <StaffSessionsScreen />
    </SessionShell>
  );
}
