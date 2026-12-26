import type { MutationCtx } from "./_generated/server.js";
import type { Id } from "./_generated/dataModel";
// Never use this index to grant access to a student record. An interest is
// separate from a program share. Historical selections are anonymous.
export async function syncInterests(
  ctx: MutationCtx,
  studentId: Id<"students">,
  schools: string[],
  disclosed: string[] = [],
) {
  const rows = await ctx.db
    .query("collegeInterests")
    .withIndex("by_interest_student", (q) => q.eq("studentId", studentId))
    .collect();
  const ids = new Set(schools);
  for (const row of rows)
    if (!ids.has(row.schoolCode)) await ctx.db.delete(row._id);
  for (const schoolCode of ids)
    if (!rows.some((r) => r.schoolCode === schoolCode))
      await ctx.db.insert("collegeInterests", {
        studentId,
        schoolCode,
        listed: disclosed.includes(schoolCode),
      });
}
