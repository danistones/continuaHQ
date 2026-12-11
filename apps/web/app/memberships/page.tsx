import { AuthShell } from "@/components/auth/auth-shell";
import { MembershipsScreen } from "./memberships-screen";

export default function MembershipsPage() {
  return (
    <AuthShell
      wide
      title="Memberships"
      description="Manage counselor, program director, program coordinator, and program admin memberships. Staff currently share every staff permission."
    >
      <MembershipsScreen />
    </AuthShell>
  );
}
