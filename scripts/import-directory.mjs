import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ConvexHttpClient } from "convex/browser";
import { internal } from "../convex/_generated/api.js";

export async function importDirectory(client, zip) {
  const rows = JSON.parse(
    execFileSync(
      "python3",
      [
        fileURLToPath(new URL("./college-directory.py", import.meta.url)),
        ...(zip ? [zip] : []),
      ],
      { maxBuffer: 5000000 },
    ),
  );
  if (
    rows.length !== 6072 ||
    new Set(rows.map((r) => r.unit)).size !== rows.length ||
    new Set(rows.map((r) => r.name)).size !== rows.length
  )
    throw Error("Review the directory before import");
  for (let i = 0; i < rows.length; i += 250)
    await client.mutation(internal.collegeDirectory.seed, {
      rows: rows.slice(i, i + 250),
    });
  console.log("Imported", rows.length, "IPEDS institutions");
}
if (import.meta.main) {
  const key = process.env.CONVEX_DEPLOY_KEY;
  const name = /^dev:([a-z0-9-]+)\|/.exec(key || "")?.[1];
  if (!name || process.env.CONVEX_DEPLOYMENT !== "dev:" + name)
    throw Error("Set a matching development deployment and key.");
  const client = new ConvexHttpClient("https://" + name + ".convex.cloud", {
    logger: false,
  });
  client.setAdminAuth(key);
  await importDirectory(client, process.argv[2]);
}
