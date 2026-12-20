#!/usr/bin/env bash
# Development only. Never use a cloud deployment or provider admin key here.
set -euo pipefail
umask 077
unset SENTRY_DSN
if [[ -n "${CONVEX_DEPLOYMENT:-}${CONVEX_DEPLOY_KEY:-}${CONVEX_SELF_HOSTED_URL:-}${CONVEX_SELF_HOSTED_ADMIN_KEY:-}" ]] ||
   grep -qsE '^[[:space:]]*(export[[:space:]]+)?CONVEX_(DEPLOYMENT|DEPLOY_KEY|SELF_HOSTED_URL|SELF_HOSTED_ADMIN_KEY)=' .env .env.local; then
  echo "A Convex deployment is already configured. Use a clean checkout for the isolated local database." >&2
  exit 1
fi

# Only the browser-safe development key is included. Derive its corresponding issuer.
configured=$(node --env-file-if-exists=.env.local -p 'process.env.VITE_CLERK_PUBLISHABLE_KEY || ""')
publishable=${configured:-pk_test_a25vd24tcGxhdHlwdXMtOTU2Mi5jbGVyay5hY2NvdW50cy5kZXYk}
issuer=$(node -e '
  const key = process.argv[1];
  const domain = Buffer.from(key.slice(8), "base64").toString();
  if (!key.startsWith("pk_test_") || !/^[a-z0-9-]+\.clerk\.accounts\.dev\$$/.test(domain)) {
    console.error("Use a Clerk development publishable key.");
    process.exit(1);
  }
  console.log("https://" + domain.slice(0, -1));
' "$publishable")

release=precompiled-2026-12-17-eff3605
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) target=aarch64-apple-darwin; digest=70e59b3dca6e6e36c4c3704d2c3eac4326321cdc34ab735719579f01885e65f4 ;;
  Darwin-x86_64) target=x86_64-apple-darwin; digest=ee6935c5f57319e58d6e81c5c3ec68b35d484f79e978f11c134ed065fb1b1603 ;;
  Linux-aarch64) target=aarch64-unknown-linux-gnu; digest=f9563892f0a1a9185d8b10b076bf0f33e077e8cdc0728cb96c042e3c32c72df2 ;;
  Linux-x86_64) target=x86_64-unknown-linux-gnu; digest=2fb1098b713d15a92e5a3570392149855d7a9a6999efb9675cb364e5c45ef4b0 ;;
  *) echo "Local setup requires macOS or Linux on arm64 or x86_64." >&2; exit 1 ;;
esac
state="$HOME/.continua/local"
cache="$state/$release-$target"
db="$state/${issuer#https://}"
mkdir -p "$cache" "$db"
backend="$cache/convex-local-backend"
if [[ ! -x "$backend" ]]; then
  echo "Downloading the Convex development server..."
  curl --fail --silent --show-error --location --retry 2 \
    "https://github.com/convex/convex-backend/releases/download/$release/convex-local-backend-$target.zip" \
    -o "$cache/server.zip"
  (cd "$cache" && echo "$digest  server.zip" | shasum -a 256 -c - &&
    unzip -oq server.zip convex-local-backend && chmod 700 convex-local-backend && rm server.zip)
fi

for port in 3000 3210 3211; do
  node -e 'const server = require("net").createServer();
    server.on("error", () => { console.error("Local port " + process.argv[1] + " is unavailable."); process.exit(1); });
    server.listen(Number(process.argv[1]), "127.0.0.1", () => server.close())' "$port"
done
if [[ ! -f "$db/secret" ]]; then
  node -e 'require("fs").writeFileSync(process.argv[1], require("crypto").randomBytes(32).toString("hex"), {flag:"wx"})' "$db/secret"
fi
instance=(--instance-name continua-dev --instance-secret "$(cat "$db/secret")")
(cd "$db" && exec "$backend" --disable-beacon -i 127.0.0.1 "${instance[@]}") > "$db/backend.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
url=http://127.0.0.1:3210
for i in {1..80}; do
  kill -0 "$pid" 2>/dev/null || { echo "Convex failed to start. See $db/backend.log" >&2; exit 1; }
  if curl --noproxy 127.0.0.1 -fs "$url/version" >/dev/null; then break; fi
  sleep .25
done
curl --noproxy 127.0.0.1 -fsS "$url/version" >/dev/null
# Only the Convex CLI subprocess receives administrative credentials.
(
  export CI=true CONVEX_SELF_HOSTED_URL="$url"
  CONVEX_SELF_HOSTED_ADMIN_KEY=$("$backend" keygen admin-key "${instance[@]}")
  export CONVEX_SELF_HOSTED_ADMIN_KEY
  convex env set CLERK_JWT_ISSUER_DOMAIN "$issuer"
  convex dev --once --typecheck disable
)
echo "Student sign-in    http://localhost:3000/sign-in"
echo "Student sign-up    http://localhost:3000/sign-up"
echo "Local diagnostics  http://localhost:3000/local"
echo "Clerk development  $issuer"
VITE_CLERK_PUBLISHABLE_KEY="$publishable" VITE_CONVEX_URL="$url" vite --host 127.0.0.1 --port 3000 --strictPort
