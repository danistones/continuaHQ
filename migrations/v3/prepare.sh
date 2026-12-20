#!/usr/bin/env bash
# Run from the repository root. Build a temporary backend in a new directory.
set -euo pipefail
out=${1:?Supply a new path for the temporary project}
mkdir "$out"
cp -R convex package.json tsconfig.json "$out/"
ln -s "$PWD/node_modules" "$out/node_modules"
mv "$out/convex/schema.ts" "$out/convex/currentSchema.ts"
sed 's|../../convex/schema.ts|./currentSchema.ts|g' migrations/v3/schema.ts > "$out/convex/schema.ts"
sed 's|../../convex/|./|g' migrations/v3/migrateV3.ts > "$out/convex/migrateV3.ts"
