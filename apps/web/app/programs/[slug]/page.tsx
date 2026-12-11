import { BadgeScreen } from "./badge-screen";

export default async function ProgramBadgePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ track?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  return (
    <main className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-medium tracking-tight text-fu-ink">Program certification badge</h1>
      <p className="mt-2 text-sm leading-6 text-fu-body">
        Verified by the school is distinct from source reviewed. Draft versions stay private.
      </p>
      <nav className="mt-4 flex flex-col gap-2 text-sm sm:flex-row sm:gap-4" aria-label="Program tracks">
        <a className="font-medium text-fu-accent" href={`/programs/${slug}`}>
          Program page
        </a>
        <a className="font-medium text-fu-accent" href={`/programs/${slug}?track=adn`}>
          ADN track
        </a>
        <a className="font-medium text-fu-accent" href={`/programs/${slug}?track=lvn-adn`}>
          LVN to ADN track
        </a>
      </nav>
      <div className="mt-6">
        <BadgeScreen slug={slug} trackKey={query.track} />
      </div>
    </main>
  );
}
