import { useEffect, useState } from "react";
import { ConvexClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import type { Catalog } from "./transfer";
import type { RecordSet } from "./model";

import type { FunctionReturnType } from "convex/server";
let cached:
  | {
      version: string;
      rows: NonNullable<FunctionReturnType<typeof api.guides.catalog>>;
    }
  | undefined;
export type Guide = RecordSet & { catalog: Catalog };
// A separate unauthenticated subscription only reads the published guide.
let publicConnection: ConvexClient | undefined;
export const publicGuides = () =>
  (publicConnection ??= new ConvexClient(import.meta.env.VITE_CONVEX_URL));
async function readGuide(
  slug: string,
  data: FunctionReturnType<typeof api.guides.get>,
  cohort?: string,
): Promise<Guide> {
  const client = publicGuides();
  if (!data) throw Error("Unavailable guide");
  // Only public versioned course data is shared between guide views. Re-read
  // the active release on every visit, even when its catalog is unchanged.
  const version = data.catalogVersion;
  const rows =
    cached?.version === version
      ? cached.rows
      : await client.query(api.guides.catalog, {
          slug,
          version,
          ...(cohort ? { cohort } : {}),
        });
  if (!rows) throw Error("Catalog changed");
  cached = { version, rows };
  const index = Object.fromEntries(
    rows.map(({ college, subjects }) => [
      college,
      Object.fromEntries(subjects.map((s) => [s.descriptor, s.approvals])),
    ]),
  );
  const catalog: Catalog = {
    index,
    guidance: data.guidance,
    school: data.program.school,
    pathName: data.program.paths[0].name,
  };
  return { program: data.program, sources: data.sources, catalog };
}
export function useGuide(slug: string, cohort?: string) {
  const [state, set] = useState<{
    slug: string;
    cohort?: string;
    guide?: Guide;
    error?: boolean;
  }>({ slug, cohort });
  useEffect(() => {
    let latest = 0;
    const fail = () => {
      latest++;
      set({ slug, cohort, error: true });
    };
    const off = publicGuides().onUpdate(
      api.guides.get,
      { slug, ...(cohort ? { cohort } : {}) },
      (data) => {
        const request = ++latest;
        // Reuse the immutable catalog, never an earlier scoring release.
        readGuide(slug, data, cohort).then(
          (guide) => {
            if (request === latest) set({ slug, cohort, guide });
          },
          () => {
            if (request === latest) fail();
          },
        );
      },
      fail,
    );
    return () => {
      latest++;
      off();
    };
  }, [slug, cohort]);
  return state.slug === slug && state.cohort === cohort
    ? state
    : { slug, cohort };
}

// The signed-in profile and public guide have independent subscriptions.
// Do not combine a previous release’s questions with a newer scoring table.
export function usePlanGuide(
  id: string,
  slug: string,
  digest?: string,
  cohort?: string,
) {
  const { guide, error } = useGuide(slug, cohort);
  if (!guide) return { error };
  const path = guide.program.paths[0];
  if (
    guide.program.schoolCode + ":" + path.code !== id ||
    !guide.catalog.guidance?.scoring
  )
    return { error: true };
  if (path.digest !== digest || (cohort && path.cohort !== cohort))
    return { error: true };
  return { guide };
}
