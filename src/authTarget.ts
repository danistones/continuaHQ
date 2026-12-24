import { hostPortal, primary } from "./portalRoutes";
const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(
  location.hostname,
);
// Opt-in review builds have the same development account flow as npm run dev.
// Never enable local access on the public demo or a production origin.
const review =
  import.meta.env.MODE === "record-review" &&
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_") &&
  import.meta.env.VITE_CONVEX_URL ===
    "https://abundant-crocodile-963.convex.cloud";
export const localStudent =
  (import.meta.env.DEV && loopback) ||
  (review &&
    (loopback ||
      (location.protocol === "https:" &&
        /^continuahq-[a-z0-9-]+-continuahq\.vercel\.app$/.test(
          location.hostname,
        ))));

// Keep preview builds, the legacy demo and local credentials separate.
// Production authentication always runs on the Clerk application's primary domain.
export const liveStudent =
  import.meta.env.PROD &&
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ===
    "pk_live_Y2xlcmsuY29udGludWEuc2gk" &&
  import.meta.env.VITE_CONVEX_URL ===
    "https://kindred-shark-107.convex.cloud" &&
  [
    "student.continua.sh",
    "staff.continua.sh",
    "continua.sh",
    "www.continua.sh",
    "continuahq.app",
    "www.continuahq.app",
  ].includes(location.hostname);

export const authOrigin = liveStudent ? primary : "";
export const portal = liveStudent ? hostPortal(location.origin) : undefined;
