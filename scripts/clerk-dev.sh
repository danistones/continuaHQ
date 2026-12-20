# Sourced by the two development launchers. No secret key is needed.
# Only the browser-safe development key is included. Derive its corresponding issuer.
node_cmd=(node)
if [[ -f .env.local ]]; then node_cmd+=(--env-file=.env.local); fi
configured=$("${node_cmd[@]}" -p 'process.env.VITE_CLERK_PUBLISHABLE_KEY || ""')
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
