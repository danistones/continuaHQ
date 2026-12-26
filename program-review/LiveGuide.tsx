import { useEffect, type ReactNode } from "react";
import { Badge, Button, Panel, Skeleton } from "../src/ui";
import { pilotSlug } from "../src/guideRoutes";
import { CatalogContext } from "./catalogData";
import { DossierContext } from "./content";
import { ProgramPage } from "./ProgramPage";
import { useGuide, type Guide } from "./useGuide";
import "./studentGuide.css";

export function LiveGuide({
  onCompare,
  comparison,
  actions,
  slug = pilotSlug,
  cohort,
}: {
  onCompare?: () => void;
  comparison?: (guide: Guide) => ReactNode;
  actions?: ReactNode;
  slug?: string;
  cohort?: string;
}) {
  const { guide, error } = useGuide(slug, cohort);
  useEffect(() => {
    if (guide)
      document.title =
        guide.catalog.guidance?.shortName +
        " " +
        guide.program.paths[0].name +
        " · Continua";
  }, [guide]);
  if (error)
    return (
      <main className="wrap">
        <Panel title="Program unavailable">
          <p>We couldn’t load the latest program requirements.</p>
          <Button onClick={() => location.reload()}>Try again</Button>
          {actions}
        </Panel>
      </main>
    );
  if (!guide)
    return (
      <main className="wrap" aria-busy="true">
        <span role="status">Loading program…</span>
        <Skeleton rows={5} />
      </main>
    );
  const path = { ...guide.program.paths[0], sources: guide.sources };
  return (
    <DossierContext.Provider value={guide}>
      <CatalogContext.Provider value={guide.catalog}>
        <ProgramPage
          key={path.digest}
          path={path}
          actions={actions ?? <Badge tone="neutral">Independent guide</Badge>}
          initialTab={comparison ? "comparison" : undefined}
          onCompare={onCompare}
          comparison={comparison?.(guide) ?? null}
        />
      </CatalogContext.Provider>
    </DossierContext.Provider>
  );
}
