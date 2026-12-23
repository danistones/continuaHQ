import { useEffect, useState } from "react";
import { ConvexHttpClient } from "convex/browser";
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
async function readGuide(slug: string): Promise<Guide> {
  const client = new ConvexHttpClient(import.meta.env.VITE_CONVEX_URL);
  const data = await client.query(api.guides.get, { slug });
  if (!data) throw Error("Unavailable guide");
  // Only public versioned course data is shared between guide views. Re-read
  // the active release on every visit, even when its catalog is unchanged.
  const version = data.catalogVersion;
  const rows =
    cached?.version === version
      ? cached.rows
      : await client.query(api.guides.catalog, { slug, version });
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
// Coalesce concurrent requests for public data only. Never cache a student record.
const pending = new Map<string, Promise<Guide>>();
export function useGuide(slug: string) {
  const [state, set] = useState<{
    slug: string;
    guide?: Guide;
    error?: boolean;
  }>({ slug });
  useEffect(() => {
    let active = true;
    const request =
      pending.get(slug) ?? readGuide(slug).finally(() => pending.delete(slug));
    pending.set(slug, request);
    request.then(
      (guide) => {
        if (active) set({ slug, guide });
      },
      () => {
        if (active) set({ slug, error: true });
      },
    );
    return () => {
      active = false;
    };
  }, [slug]);
  return state.slug === slug ? state : { slug };
}
