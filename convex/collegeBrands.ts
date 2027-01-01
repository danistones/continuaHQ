import { Base64, ConvexError, v } from "convex/values";
import { internal } from "./_generated/api.js";
import type { Id } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  query,
  type QueryCtx,
} from "./_generated/server.js";

const institutionId = v.id("institutions");
const settings = {
  institutionId,
  revision: v.number(),
  color: v.string(),
  headline: v.string(),
  focusX: v.number(),
  focusY: v.number(),
};
const current = (ctx: QueryCtx, id: Id<"institutions">) =>
  ctx.db
    .query("collegeBrands")
    .withIndex("by_institution", (q) => q.eq("institutionId", id))
    .unique();

async function published(ctx: QueryCtx, id: Id<"institutions">) {
  const school = await ctx.db.get(id);
  if (!school?.active) throw new ConvexError("College unavailable.");
  const kit = await current(ctx, id);
  return {
    revision: kit?.revision ?? 0,
    updatedAt: kit?.updatedAt ?? 0,
    color:
      kit?.color ??
      (school.code === "long-beach-city-college" ? "#da291c" : "#185188"),
    headline: kit?.headline ?? "",
    focusX: kit?.focusX ?? 50,
    focusY: kit?.focusY ?? 50,
    photo: kit?.photo ? await ctx.storage.getUrl(kit.photo) : null,
    logo: kit?.logo ? await ctx.storage.getUrl(kit.logo) : null,
  };
}
export const read = internalQuery({
  args: { institutionId },
  handler: (ctx, args) => published(ctx, args.institutionId),
});

// Only an activated session may resolve its host's public assets. There is
// deliberately no public lookup by a file identifier or by student identity.
export const forSession = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (!/^[a-f0-9]{32}$/.test(token)) return null;
    const session = await ctx.db
      .query("infoSessions")
      .withIndex("by_session_token", (q) => q.eq("token", token))
      .unique();
    const program = session && (await ctx.db.get(session.programId));
    if (!program?.active || !(await ctx.db.get(program.institutionId))?.active)
      return null;
    const kit = await published(ctx, program.institutionId);
    if (!kit.revision) return null;
    const { color, headline, focusX, focusY, photo, logo } = kit;
    return { color, headline, focusX, focusY, photo, logo };
  },
});

const asset = v.optional(v.union(v.null(), v.id("_storage")));
export const commit = internalMutation({
  args: { ...settings, photo: asset, logo: asset },
  handler: async (ctx, args) => {
    const { institutionId: id, revision, color, focusX, focusY } = args;
    const headline = args.headline.trim().replace(/\s+/g, " ");
    if (
      !/^#[a-f0-9]{6}$/i.test(color) ||
      headline.length > 72 ||
      ![focusX, focusY].every((v) => Number.isInteger(v) && v >= 0 && v <= 100)
    )
      throw new ConvexError("Check the color, headline and crop position.");
    if (!(await ctx.db.get(id))?.active)
      throw new ConvexError("College unavailable.");
    const old = await current(ctx, id);
    if ((old?.revision ?? 0) !== revision) return null;
    const next = {
      institutionId: id,
      color,
      headline,
      focusX,
      focusY,
      revision: revision + 1,
      updatedAt: Date.now(),
      photo: args.photo === undefined ? old?.photo : (args.photo ?? undefined),
      logo: args.logo === undefined ? old?.logo : (args.logo ?? undefined),
    };
    if (old) await ctx.db.patch(old._id, next);
    else await ctx.db.insert("collegeBrands", next);
    for (const file of [old?.photo, old?.logo]) {
      if (
        file &&
        file !== next.photo &&
        file !== next.logo &&
        (await ctx.db.system.get("_storage", file))
      )
        await ctx.storage.delete(file);
    }
    return published(ctx, id);
  },
});

export const discard = internalMutation({
  args: { institutionId, files: v.array(v.id("_storage")) },
  handler: async (ctx, { institutionId, files }) => {
    const linked = await current(ctx, institutionId);
    for (const file of files)
      if (
        file !== linked?.photo &&
        file !== linked?.logo &&
        (await ctx.db.system.get("_storage", file))
      )
        await ctx.storage.delete(file);
  },
});

// Only accept browser-normalized raster images. In particular never accept a
// storage ID, URL or SVG from an upload request, even for a signed-in admin.
function raster(value: string, logo: boolean) {
  const fail = () => {
    throw new ConvexError("Choose a valid photo or logo and try again.");
  };
  const type = logo ? "image/png" : "image/jpeg";
  const prefix = "data:" + type + ";base64,";
  if (!value.startsWith(prefix) || value.length > (logo ? 300000 : 1100000))
    return fail();
  const data = value.slice(prefix.length);
  if (data.length % 4 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(data)) return fail();
  const b = Base64.toByteArray(data);
  const view = new DataView(b.buffer, b.byteOffset, b.length);
  if (b.length < 45) return fail();
  if (logo) {
    if (
      view.getUint32(0) !== 0x89504e47 ||
      view.getUint32(4) !== 0x0d0a1a0a ||
      view.getUint32(12) !== 0x49484452 ||
      view.getUint32(b.length - 8) !== 0x49454e44 ||
      ![view.getUint32(16), view.getUint32(20)].every((n) => n > 0 && n <= 768)
    )
      return fail();
  } else {
    if (view.getUint16(0) !== 0xffd8 || view.getUint16(b.length - 2) !== 0xffd9)
      return fail();
    let frame = false,
      scan = false;
    for (let i = 2; i + 10 < b.length;) {
      if (b[i] !== 255) return fail();
      const tag = b[i + 1],
        size = view.getUint16(i + 2);
      if (size < 2 || i + size + 2 > b.length || tag === 225 || tag === 254)
        return fail();
      if (tag === 192 || tag === 194) {
        if (
          ![view.getUint16(i + 5), view.getUint16(i + 7)].every(
            (n) => n > 0 && n <= 2560,
          )
        )
          return fail();
        frame = true;
      }
      if (tag === 218) {
        scan = true;
        break;
      }
      i += size + 2;
    }
    if (!frame || !scan) return fail();
  }
  return new Blob([new Uint8Array(b)], { type });
}

const upload = v.optional(v.union(v.string(), v.null()));
export const save = internalAction({
  args: { ...settings, photo: upload, logo: upload },
  handler: async (
    ctx,
    { photo, logo, ...opts },
  ): Promise<Awaited<ReturnType<typeof published>> | null> => {
    const files: Id<"_storage">[] = [];
    const store = async (value: string | null | undefined, isLogo: boolean) => {
      if (value == null) return value;
      const id = await ctx.storage.store(raster(value, isLogo));
      files.push(id);
      return id;
    };
    let committed = false;
    try {
      const result = await ctx.runMutation(internal.collegeBrands.commit, {
        ...opts,
        photo: await store(photo, false),
        logo: await store(logo, true),
      });
      committed = result !== null;
      return result;
    } finally {
      if (!committed && files.length)
        await ctx.runMutation(internal.collegeBrands.discard, {
          institutionId: opts.institutionId,
          files,
        });
    }
  },
});
