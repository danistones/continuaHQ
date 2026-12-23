import type { SourceDoc } from "./record";
import type { Catalog } from "./transfer";
import type { Articulation } from "./articulation";
export const healthcareStudy: RegExp;
export const scheduleHeader: RegExp;
export function parseLayout(
  text: string,
  rules: Articulation[],
  catalog: Catalog | undefined,
  full: true,
): Omit<SourceDoc, "kind"> & {
  kind: Exclude<SourceDoc["kind"], `college:${string}`> | "college";
};
export function parseLayout(
  text: string,
  rules?: Articulation[],
  catalog?: Catalog,
  full?: boolean,
): SourceDoc;
