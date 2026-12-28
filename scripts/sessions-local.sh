#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.nvm/versions/node/v22.12.0/bin:$PATH"
source scripts/clerk-dev.sh
if [[ "$issuer" != "https://known-platypus-9562.clerk.accounts.dev" ]]; then
  echo "Use the Continua development Clerk instance." >&2
  exit 1
fi
node -e 'const s=require("node:net").createServer(); s.on("error",()=>{console.error("Port 3016 is in use. Check the existing preview.");process.exit(1)});s.listen(3016,"127.0.0.1",()=>s.close())'
node scripts/info-session-dev.mjs
export VITE_CLERK_PUBLISHABLE_KEY="$publishable" VITE_CONVEX_URL="https://abundant-crocodile-963.convex.cloud"
echo "Development admin    http://localhost:3016/admin#info-sessions"
echo "Synthetic preview    http://localhost:3016/sessions-preview.html"
exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 3016 --strictPort
