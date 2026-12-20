import { env, internalMutation } from "../../convex/_generated/server.js";
import {
  canonicalPhone,
  cleanText,
  normalizeAddress,
} from "../../convex/setup.ts";

// One transaction for a small development deployment. Fail closed on conflicts.
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").take(101);
    const students = await ctx.db.query("students").take(101);
    const docs = await ctx.db.query("transcripts").take(1001);
    if (users.length > 100 || students.length > 100 || docs.length > 1000)
      throw new Error("Use a paged migration for this deployment.");
    const prefix = env.CLERK_JWT_ISSUER_DOMAIN + "|";
    const tokens = new Set<string>();
    const owners = new Set(users.map((u) => u._id));
    const studentIds = new Set(students.map((s) => s._id));
    const linked = new Set<string>();
    const counts = { users: 0, students: 0, teas: 0 };
    for (const u of users) {
      const clerkUserId = u.tokenIdentifier.slice(prefix.length);
      if (
        !u.tokenIdentifier.startsWith(prefix) ||
        !/^user_[a-zA-Z0-9]+$/.test(clerkUserId) ||
        tokens.has(u.tokenIdentifier) ||
        (u.clerkUserId && u.clerkUserId !== clerkUserId)
      )
        throw new Error("Check duplicate or unknown Clerk identities.");
      tokens.add(u.tokenIdentifier);
      if (u.clerkUserId && u.role && u.status && u.updatedAt !== undefined)
        continue;
      await ctx.db.patch(u._id, {
        clerkUserId,
        role: u.role ?? "student",
        status: u.status ?? "active",
        updatedAt: Date.now(),
      });
      counts.users++;
    }
    for (const s of students) {
      if (
        !owners.has(s.userId) ||
        linked.has(s.userId) ||
        users.find((u) => u._id === s.userId)?.role === "staff"
      )
        throw new Error("Check student ownership.");
      linked.add(s.userId);
      if (s.schemaVersion === 3) continue;
      const {
        _id,
        _creationTime,
        givenName,
        familyName,
        preferredName,
        ...rest
      } = s;
      await ctx.db.replace(_id, {
        ...rest,
        schemaVersion: 3,
        ...(givenName !== undefined ? { firstName: cleanText(givenName) } : {}),
        ...(familyName !== undefined
          ? { lastName: cleanText(familyName) }
          : {}),
        ...(preferredName !== undefined
          ? { preferredFirstName: cleanText(preferredName) }
          : {}),
        ...(s.phone !== undefined ? { phone: canonicalPhone(s.phone) } : {}),
        ...(s.mailing ? { mailing: normalizeAddress(s.mailing) } : {}),
        ...(s.physical ? { physical: normalizeAddress(s.physical) } : {}),
        contactConsent: false,
        currentStep: s.completedAt === undefined ? "personal" : undefined,
      });
      counts.students++;
    }
    for (const row of docs) {
      if (!studentIds.has(row.studentId))
        throw new Error("Document has no student.");
      if (row.school !== null) continue;
      const existing = await ctx.db
        .query("teasTranscripts")
        .withIndex("by_student", (q) => q.eq("studentId", row.studentId))
        .first();
      if (existing || !row.file)
        throw new Error("Check conflicting or empty TEAS records.");
      await ctx.db.insert("teasTranscripts", {
        studentId: row.studentId,
        file: row.file,
      });
      await ctx.db.delete(row._id);
      counts.teas++;
    }
    return counts;
  },
});
