import { MessagesScreen } from "./messages-screen";

export default function MessagesPage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 py-8 sm:px-6">
      <a href="/account" className="mb-6 text-sm font-medium text-fu-accent">
        Back to account
      </a>
      <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Messages</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-fu-body">
        Questions stay in the program inbox for each college. Email aliases stay off.
      </p>
      <div className="mt-6">
        <MessagesScreen />
      </div>
    </main>
  );
}
