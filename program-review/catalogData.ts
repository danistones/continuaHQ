import { createContext, useContext } from "react";
import type { Catalog, CatalogAudit } from "./transfer.ts";
declare const __AUDIT__: CatalogAudit;
// Only the private, offline reviewer receives injected audit fixtures.
export const catalog: CatalogAudit =
  import.meta.env.MODE === "offline"
    ? __AUDIT__
    : {
        index: {},
        rows: 0,
        descriptors: 0,
        sequences: 0,
        overlap: 0,
        multi: 0,
        microbiology: false,
      };
export const CatalogContext = createContext<Catalog>(catalog);
export const useCatalog = () => useContext(CatalogContext);
