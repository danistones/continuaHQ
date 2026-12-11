import { CertificationScreen } from "./certification-screen";

export default function CertificationPage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-4 py-8 sm:px-6 lg:py-12">
      <a href="/staff" className="mb-6 text-sm font-medium text-fu-accent">
        Staff area
      </a>
      <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Program certification</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-fu-body">
        Confirm that published page and track data is accurate, then have an authorized approver sign the immutable
        version. Founder source review is not institutional certification. Student input does not certify a policy.
      </p>
      <p className="mt-2 text-sm text-fu-body">
        <a className="font-medium text-fu-accent" href="/programs/harbor-adn">
          Public Harbor College ADN badge
        </a>
      </p>
      <div className="mt-6">
        <CertificationScreen />
      </div>
    </main>
  );
}
