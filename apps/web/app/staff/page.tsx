import { AuthShell } from "@/components/auth/auth-shell";
import { StaffScreen } from "./staff-screen";

export default function StaffPage() {
  return (
    <AuthShell
      wide
      title="Staff area"
      description="Staff currently share access to staff features. Roles are stored so access can later be limited."
    >
      <StaffScreen />
    </AuthShell>
  );
}
