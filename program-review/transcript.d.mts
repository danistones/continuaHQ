import type { SourceDoc } from "./record";
import type { Catalog } from "./transfer";
import type { Articulation } from "./articulation";
export function parseLayout(
  text: string,
  rules?: Articulation[],
  catalog?: Catalog,
  full?: boolean,
): SourceDoc;
