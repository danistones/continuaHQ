"use client";

import { ProfileWorkspace } from "@/modules/student-intelligence/profile/ProfileWorkspace";

export function ProfileError({ reset }: { reset: () => void }) {
  return <ProfileWorkspace state="error" actions={{ onRetry: reset }} />;
}
