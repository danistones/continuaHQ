/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { permissionsForRole } from "./lib/permissions";

const modules = import.meta.glob("./**/*.ts");

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

describe("membership and invitation access", () => {
  it("denies membership administration when nobody is signed in", async () => {
    const t = convexTest(schema, modules);
    await expect(t.query(api.memberships.list, {})).resolves.toEqual({ status: "unauthenticated" });
    await expect(t.query(api.memberships.myRole, {})).resolves.toEqual({ status: "unauthenticated" });
  });

  it("denies invitation administration when nobody is signed in", async () => {
    const t = convexTest(schema, modules);
    await expect(t.query(api.invitations.list, {})).resolves.toEqual({ status: "unauthenticated" });
    await expect(
      t.mutation(api.invitations.create, { email: "jordan.hale@example.test", role: "counselor" }),
    ).resolves.toEqual({ status: "unauthenticated" });
  });

  it("reports an expired invitation separately from a refused one", async () => {
    const t = convexTest(schema, modules);
    const token = "expired-fixture-token";
    await t.run(async (ctx) => {
      const creator = await ctx.db.insert("users", {
        email: "morgan.ellis@example.test",
        displayName: "Morgan Ellis",
        status: "active",
        createdAt: Date.now(),
      });
      const institutionId = await ctx.db.insert("institutions", {
        name: "Harbor College",
        slug: "harbor-college",
        synthetic: true,
      });
      await ctx.db.insert("invitations", {
        email: "riley.shah@example.test",
        roleKey: "program_coordinator",
        institutionId,
        tokenHash: await hashToken(token),
        expiresAt: Date.now() - 60_000,
        status: "pending",
        createdBy: creator,
        createdAt: Date.now() - 120_000,
      });
    });

    await expect(t.mutation(api.invitations.preview, { token })).resolves.toMatchObject({
      status: "expired",
    });
    await expect(t.mutation(api.invitations.check, { token })).resolves.toMatchObject({
      status: "expired",
    });
    await expect(t.mutation(api.invitations.preview, { token: "short" })).resolves.toMatchObject({
      status: "incomplete",
    });
    await expect(
      t.mutation(api.invitations.preview, { token: "unknown-invitation-token" }),
    ).resolves.toMatchObject({ status: "permission-denied" });
  });

  it("previews the invited staff role without consuming the invitation", async () => {
    const t = convexTest(schema, modules);
    const token = "pending-fixture-token";
    await t.run(async (ctx) => {
      const creator = await ctx.db.insert("users", {
        email: "casey.nguyen@example.test",
        displayName: "Casey Nguyen",
        status: "active",
        createdAt: Date.now(),
      });
      const institutionId = await ctx.db.insert("institutions", {
        name: "Harbor College",
        slug: "harbor-college",
        synthetic: true,
      });
      await ctx.db.insert("invitations", {
        email: "jordan.hale@example.test",
        roleKey: "counselor",
        institutionId,
        tokenHash: await hashToken(token),
        expiresAt: Date.now() + 60_000,
        status: "pending",
        createdBy: creator,
        createdAt: Date.now(),
      });
    });

    await expect(t.mutation(api.invitations.preview, { token })).resolves.toMatchObject({
      status: "valid",
      roleKey: "counselor",
      roleLabel: "Counselor",
      institutionName: "Harbor College",
    });
    const stored = await t.run(async (ctx) => ctx.db.query("invitations").collect());
    expect(stored[0]?.status).toBe("pending");
  });

  it("keeps every staff permission on each staff role record", () => {
    const counselor = permissionsForRole("counselor");
    expect(counselor).toEqual(permissionsForRole("program_director"));
    expect(counselor).toEqual(permissionsForRole("program_coordinator"));
    expect(counselor).toEqual(permissionsForRole("program_admin"));
    expect(counselor).toContain("memberships.manage");
    expect(counselor).toContain("invitations.manage");
  });
});
