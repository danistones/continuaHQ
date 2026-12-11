import { ProfileScreen } from "./profile-screen";

export default function ProfilePage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 py-8 sm:px-6">
      <a href="/account" className="mb-6 text-sm font-medium text-fu-accent">
        Back to account
      </a>
      <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Student profile</h1>
      <p className="mt-2 text-sm leading-6 text-fu-body">
        Profile, settings, privacy, tasks, saved programs, and stored readiness for this student.
      </p>
      <div className="mt-6">
        <ProfileScreen />
      </div>
    </main>
  );
}
