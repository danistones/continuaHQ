import { AuthShell } from "@/components/auth/auth-shell";
import { OwnerScreen } from "./owner-screen";

export default function OwnerPage() {
  return (
    <AuthShell title="Owner area" description="The owner dashboard is limited to the founder role.">
      <OwnerScreen />
    </AuthShell>
  );
}
