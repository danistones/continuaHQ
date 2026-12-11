import { SessionShell } from "@/components/sessions/session-shell";
import { SessionsScreen } from "./sessions-screen";

export default function SessionsPage() {
  return (
    <SessionShell
      title="Information sessions"
      description="Register for a published session. Guest registration returns a claim token. Registration email is not sent."
    >
      <SessionsScreen />
    </SessionShell>
  );
}
