import { AuthShell } from "@/components/auth/auth-shell";
import { AccountScreen } from "./account-screen";
import { AccountLinks } from "./account-links";

export default function AccountPage() {
  return (
    <AuthShell wide title="Account" description="The signed-in account, role, and permissions.">
      <AccountScreen />
      <AccountLinks />
    </AuthShell>
  );
}
