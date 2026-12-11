import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import schema from "./schema";
import { api, components } from "./_generated/api";
import authSchema from "../node_modules/@convex-dev/auth/src/component/schema";
import { ensureCatalog } from "./lib/catalog";
import type { RoleKey } from "./lib/roles";
import type { Id } from "./_generated/dataModel";

process.env.CONVEX_CLOUD_URL = "https://convex.test";

const modules = (
  import.meta as unknown as { glob: (pattern: string) => Record<string, () => Promise<unknown>> }
).glob("./**/*.ts");
const authModules = (
  import.meta as unknown as { glob: (pattern: string) => Record<string, () => Promise<unknown>> }
).glob("../node_modules/@convex-dev/auth/src/component/**/*.ts");

type SignedIn = Awaited<ReturnType<typeof createApp>>["as"];

function sessionFromToken(accessToken: string): string {
  const payload = accessToken.split(".")[1] ?? "";
  const json = Buffer.from(payload, "base64url").toString("utf8");
  return (JSON.parse(json) as { sub: string }).sub;
}

async function createApp(role: RoleKey, email: string, institutionSlug: string | null) {
  const t = convexTest(schema, modules);
  t.registerComponent("auth", authSchema, authModules);
  const userId = await t.run(async (ctx) => {
    await ensureCatalog(ctx);
    let institutionId: Id<"institutions"> | undefined;
    if (institutionSlug) {
      const institution = await ctx.db
        .query("institutions")
        .withIndex("by_slug", (q) => q.eq("slug", institutionSlug))
        .unique();
      institutionId =
        institution?._id ??
        (await ctx.db.insert("institutions", {
          name: institutionSlug,
          slug: institutionSlug,
          synthetic: true,
        }));
    }
    const id = await ctx.db.insert("users", {
      email,
      displayName: email.split("@")[0] ?? email,
      status: "active",
      createdAt: Date.now(),
    });
    await ctx.db.insert("memberships", {
      userId: id,
      roleKey: role,
      institutionId,
      status: "active",
      createdAt: Date.now(),
    });
    return id;
  });
  const tokens = await t.mutation(components.auth.public._internal_dangerous_signIn, {
    claims: { method: "usernamePassword", profile: { email } },
    componentPath: "authUsername",
    userId,
    accessTokenTtlSeconds: 60,
    refreshInactivityTimeoutSeconds: 3600,
    sessionMaxLifetimeSeconds: 3600,
  });
  const sessionId = sessionFromToken(tokens.accessToken);
  return { t, userId, as: t.withIdentity({ subject: sessionId }) };
}

async function prepare(as: SignedIn) {
  return await as.mutation(api.certification.prepareSyntheticCatalog, {});
}

const completeAnswers = {
  wordingMatchesSource: true,
  citationsAccurate: true,
  trackScopeCorrect: true,
  cycleDataAccurate: true,
  staffAttestation: true,
};

describe("certification flow", () => {
  it("denies an unauthenticated queue read", async () => {
    const t = convexTest(schema, modules);
    t.registerComponent("auth", authSchema, authModules);
    const result = await t.query(api.certification.queue, {});
    expect(result.status).toBe("unauthenticated");
  });

  it("lets a director confirm and sign, then invalidates only the changed subject", async () => {
    const director = await createApp("program_director", "director@example.test", "harbor-college");
    const prepared = await prepare(director.as);
    expect(prepared.status).toBe("ready");
    if (prepared.status === "ready") expect(prepared.externalEffects).toBe(false);

    const queue = await director.as.query(api.certification.queue, {});
    expect(queue.status).toBe("ready");
    if (queue.status !== "ready") return;
    expect(queue.items.length).toBeGreaterThan(0);
    expect(queue.items.every((item) => item.institutionName === "Harbor College")).toBe(true);

    const page = queue.items.find((item) => item.subjectKind === "page");
    const track = queue.items.find((item) => item.trackLabel === "ADN");
    expect(page).toBeTruthy();
    expect(track).toBeTruthy();
    if (!page || !track) return;

    const incomplete = await director.as.mutation(api.certification.submitConfirmation, {
      versionId: page.versionId,
      answers: { ...completeAnswers, staffAttestation: false },
      notes: "Incomplete synthetic confirmation.",
    });
    expect(incomplete.status).toBe("incomplete");

    const blocked = await director.as.mutation(api.certification.signCertification, {
      versionId: page.versionId,
    });
    expect(blocked.status).toBe("incomplete");

    const confirmed = await director.as.mutation(api.certification.submitConfirmation, {
      versionId: page.versionId,
      answers: completeAnswers,
      notes: "Synthetic confirmation.",
    });
    expect(confirmed.status).toBe("confirmed");

    const signed = await director.as.mutation(api.certification.signCertification, {
      versionId: page.versionId,
    });
    expect(signed.status).toBe("certified");
    if (signed.status === "certified") {
      expect(signed.signatureLabel).toBe("Verified by Harbor College ADN");
    }

    await director.as.mutation(api.certification.submitConfirmation, {
      versionId: track.versionId,
      answers: completeAnswers,
      notes: "Track confirmation.",
    });
    const trackSigned = await director.as.mutation(api.certification.signCertification, {
      versionId: track.versionId,
    });
    expect(trackSigned.status).toBe("certified");

    const published = await director.as.mutation(api.certification.publishChange, {
      versionId: page.versionId,
      title: "Harbor College ADN program page",
      summary: "Updated synthetic program page.",
      requirementsText: "Harbor College ADN applicants complete the published prerequisites before the application window.",
    });
    expect(published.status).toBe("published");
    if (published.status !== "published") return;

    const changed = await director.as.query(api.certification.item, { versionId: published.versionId });
    expect(changed.status).toBe("ready");
    if (changed.status === "ready") {
      expect(changed.badge.kind).toBe("invalidated");
      expect(changed.badge.shield).toBe(false);
    }

    const trackAfter = await director.as.query(api.certification.item, { versionId: track.versionId });
    expect(trackAfter.status).toBe("ready");
    if (trackAfter.status === "ready") {
      expect(trackAfter.badge.kind).toBe("certified");
      expect(trackAfter.badge.shield).toBe(true);
    }

    const publicPage = await director.t.query(api.certification.publicBadge, { slug: "harbor-adn" });
    expect(publicPage.status).toBe("ready");
    if (publicPage.status === "ready") {
      expect(publicPage.badge.kind).toBe("invalidated");
      expect(publicPage.badge.label).not.toBe("Verified by Harbor College ADN");
    }
  });

  it("blocks counselor signing, founder certification, and student certification", async () => {
    const director = await createApp("program_director", "director2@example.test", "harbor-college");
    await prepare(director.as);
    const queue = await director.as.query(api.certification.queue, {});
    if (queue.status !== "ready") throw new Error("queue unavailable");
    const page = queue.items.find((item) => item.subjectKind === "page");
    if (!page) throw new Error("page missing");

    const counselor = await createApp("counselor", "counselor@example.test", "harbor-college");
    // Separate in-memory apps do not share data. Use the director app for role checks
    // by asserting counselor rules through a counselor created on the same database.
    const counselorId = await director.t.run(async (ctx) => {
      const id = await ctx.db.insert("users", {
        email: "counselor-same@example.test",
        displayName: "Counselor",
        status: "active",
        createdAt: Date.now(),
      });
      const harbor = await ctx.db
        .query("institutions")
        .withIndex("by_slug", (q) => q.eq("slug", "harbor-college"))
        .unique();
      await ctx.db.insert("memberships", {
        userId: id,
        roleKey: "counselor",
        institutionId: harbor?._id,
        status: "active",
        createdAt: Date.now(),
      });
      return id;
    });
    const counselorTokens = await director.t.mutation(components.auth.public._internal_dangerous_signIn, {
      claims: { method: "usernamePassword", profile: { email: "counselor-same@example.test" } },
      componentPath: "authUsername",
      userId: counselorId,
      accessTokenTtlSeconds: 60,
      refreshInactivityTimeoutSeconds: 3600,
      sessionMaxLifetimeSeconds: 3600,
    });
    const asCounselor = director.t.withIdentity({ subject: sessionFromToken(counselorTokens.accessToken) });
    const counselorConfirm = await asCounselor.mutation(api.certification.submitConfirmation, {
      versionId: page.versionId,
      answers: completeAnswers,
      notes: "Counselor confirmation.",
    });
    expect(counselorConfirm.status).toBe("confirmed");
    const counselorSign = await asCounselor.mutation(api.certification.signCertification, {
      versionId: page.versionId,
    });
    expect(counselorSign.status).toBe("permission-denied");

    const founderId = await director.t.run(async (ctx) => {
      const id = await ctx.db.insert("users", {
        email: "founder@example.test",
        displayName: "Founder",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("memberships", {
        userId: id,
        roleKey: "founder",
        status: "active",
        createdAt: Date.now(),
      });
      return id;
    });
    const founderTokens = await director.t.mutation(components.auth.public._internal_dangerous_signIn, {
      claims: { method: "usernamePassword", profile: { email: "founder@example.test" } },
      componentPath: "authUsername",
      userId: founderId,
      accessTokenTtlSeconds: 60,
      refreshInactivityTimeoutSeconds: 3600,
      sessionMaxLifetimeSeconds: 3600,
    });
    const asFounder = director.t.withIdentity({ subject: sessionFromToken(founderTokens.accessToken) });
    const reviewed = await asFounder.mutation(api.certification.recordSourceReview, {
      versionId: page.versionId,
    });
    expect(reviewed.status).toBe("reviewed");
    if (reviewed.status === "reviewed") expect(reviewed.certified).toBe(false);
    const founderSign = await asFounder.mutation(api.certification.signCertification, {
      versionId: page.versionId,
    });
    expect(founderSign.status).toBe("permission-denied");
    const afterReview = await asFounder.query(api.certification.item, { versionId: page.versionId });
    expect(afterReview.status).toBe("ready");
    if (afterReview.status === "ready") {
      expect(afterReview.badge.shield).toBe(false);
      expect(afterReview.badge.label).not.toMatch(/^Verified by/);
    }

    const studentId = await director.t.run(async (ctx) => {
      const id = await ctx.db.insert("users", {
        email: "student@example.test",
        displayName: "Student",
        status: "active",
        createdAt: Date.now(),
      });
      await ctx.db.insert("memberships", {
        userId: id,
        roleKey: "student",
        status: "active",
        createdAt: Date.now(),
      });
      return id;
    });
    const studentTokens = await director.t.mutation(components.auth.public._internal_dangerous_signIn, {
      claims: { method: "usernamePassword", profile: { email: "student@example.test" } },
      componentPath: "authUsername",
      userId: studentId,
      accessTokenTtlSeconds: 60,
      refreshInactivityTimeoutSeconds: 3600,
      sessionMaxLifetimeSeconds: 3600,
    });
    const asStudent = director.t.withIdentity({ subject: sessionFromToken(studentTokens.accessToken) });
    const studentQueue = await asStudent.query(api.certification.queue, {});
    expect(studentQueue.status).toBe("permission-denied");
    const studentInput = await asStudent.mutation(api.certification.recordStudentInput, {
      versionId: page.versionId,
      note: "Student note.",
    });
    expect(studentInput.status).toBe("recorded");
    if (studentInput.status === "recorded") expect(studentInput.certified).toBe(false);
    const studentSign = await asStudent.mutation(api.certification.signCertification, {
      versionId: page.versionId,
    });
    expect(studentSign.status).toBe("permission-denied");

    expect(counselor.userId).toBeTruthy();
  });

  it("hides another institution from Harbor staff", async () => {
    const director = await createApp("program_admin", "admin@example.test", "harbor-college");
    await prepare(director.as);
    const cedarId = await director.t.run(async (ctx) => {
      const program = await ctx.db
        .query("programs")
        .withIndex("by_slug", (q) => q.eq("slug", "cedar-ridge-vn"))
        .unique();
      if (!program) return null;
      const versions = await ctx.db
        .query("policyVersions")
        .withIndex("by_program", (q) => q.eq("programId", program._id))
        .collect();
      return versions[0]?._id ?? null;
    });
    expect(cedarId).toBeTruthy();
    if (!cedarId) return;
    const denied = await director.as.query(api.certification.item, { versionId: cedarId });
    expect(denied.status).toBe("permission-denied");
  });
});
