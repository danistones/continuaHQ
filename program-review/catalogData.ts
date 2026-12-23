import type { Catalog } from "./transfer.ts";
declare const __AUDIT__: Catalog;
import data from "./published/catalog.json?raw";
export const catalog: Catalog =
  import.meta.env.MODE === "offline" ? __AUDIT__ : JSON.parse(data);
