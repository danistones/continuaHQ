import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

// Local database tests can explicitly disable sign-in. There is no fallback user.
const issuer = env.CLERK_JWT_ISSUER_DOMAIN;
export default {
  providers: issuer === "disabled" ? [] : [{ domain: issuer, applicationID: "convex" }],
} satisfies AuthConfig;
