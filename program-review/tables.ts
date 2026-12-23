// Staging uses the review schema in memory. Public read tables are defined by the application schema.
import { defineSchema } from "convex/server";
import studentSchema from "../convex/schema.ts";
import { catalogTables } from "./programCatalog.ts";
export { catalogTables };
export default defineSchema({ ...studentSchema.tables, ...catalogTables });
