// Import the public review export only. Never read a student's files or the
// reviewer workspace. Run with a development deployment key outside Vite.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { ConvexHttpClient } from "convex/browser";
import { internal } from "../convex/_generated/api.js";

export async function readRelease(
  folder = new URL("../program-review/published/", import.meta.url),
  slug = "lbcc/adn",
) {
  const [info, catalog, guidance] = await Promise.all(
    ["info", "catalog", "guidance"].map(async (key) =>
      JSON.parse(await readFile(new URL(key + ".json", folder), "utf8")),
    ),
  );
  if (slug === "lbcc/adn" && !guidance.calculation) {
    guidance.calculation = JSON.parse(
      await readFile(new URL("calculation.json", folder), "utf8"),
    );
  }
  const { paths, ...program } = info.program;
  const pathway = paths.find((p) => slug.endsWith("/" + p.code));
  if (!pathway || !catalog.index) throw Error("No matching pathway or catalog");
  const version = createHash("sha256")
    .update(JSON.stringify(catalog.index))
    .digest("hex");
  const entries = Object.entries(catalog.index).map(([college, subjects]) => ({
    college,
    subjects: Object.entries(subjects).map(([descriptor, approvals]) => ({
      descriptor,
      approvals,
    })),
  }));
  const guide = {
    slug,
    ...program,
    pathway,
    sources: info.sources,
    guidance,
    catalogVersion: version,
    colleges: entries.map((e) => e.college),
  };
  return { entries, guide };
}
export async function publish(client, folder, slug) {
  const { guide, entries } = await readRelease(folder, slug);
  for (let i = 0; i < entries.length; i += 15) {
    await client.mutation(internal.guides.stageCatalog, {
      version: guide.catalogVersion,
      colleges: entries.slice(i, i + 15),
    });
  }
  await client.mutation(internal.guides.publish, guide);
  console.log(
    "Guide saved",
    guide.slug,
    guide.pathway.entries.length,
    "facts,",
    entries.length,
    "colleges",
  );
}
if (import.meta.main) {
  const key = process.env.CONVEX_DEPLOY_KEY;
  const name = /^dev:([a-z0-9-]+)\|/.exec(key || "")?.[1];
  if (!name || process.env.CONVEX_DEPLOYMENT !== "dev:" + name)
    throw Error(
      "Set a matching development deployment and development deploy key",
    );
  const client = new ConvexHttpClient("https://" + name + ".convex.cloud", {
    logger: false,
  });
  client.setAdminAuth(key);
  await publish(client);
}
