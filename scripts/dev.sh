#!/usr/bin/env bash
# Run the frontend on localhost. Schema changes are deployed separately.
set -euo pipefail
source scripts/clerk-dev.sh

# The client URL is public. This script never loads a Convex deploy key.
# A self-hosted Vite URL left by "npm run local" must not shadow cloud mode.
url=$("${node_cmd[@]}" -p 'process.env.VITE_CONVEX_URL || ""')
case "$url" in
  ""|http://127.0.0.1:3210|http://localhost:3210)
    url=https://abundant-crocodile-963.convex.cloud ;;
esac
if [[ ! "$url" =~ ^https://[a-z0-9-]+\.convex\.cloud$ ]]; then
  echo "Set VITE_CONVEX_URL to the HTTPS URL of a Convex Cloud development deployment." >&2
  exit 1
fi

echo "Owner portal       http://localhost:3000/admin"
echo "Student sign-in    http://localhost:3000/sign-in"
echo "Student sign-up    http://localhost:3000/sign-up"
echo "Local diagnostics  http://localhost:3000/local"
echo "Convex Cloud       $url"
echo "Clerk development  $issuer"
export VITE_CLERK_PUBLISHABLE_KEY="$publishable" VITE_CONVEX_URL="$url"
exec vite --host 127.0.0.1 --port 3000 --strictPort "$@"
