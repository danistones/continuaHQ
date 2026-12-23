// Staging uses the review schema in memory. The guide needs no cloud tables.
import { defineSchema } from "convex/server";
import studentSchema from "../convex/schema.ts";
import { catalogTables } from "./programCatalog.ts";
export { catalogTables };
export default defineSchema({ ...studentSchema.tables, ...catalogTables });
