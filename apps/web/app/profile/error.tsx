"use client";

import { ProfileError } from "./profile-error";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ProfileError reset={reset} />;
}
