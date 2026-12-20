import { cronJobs } from "convex/server";
import { internal } from "./_generated/api.js";

const crons = cronJobs();
crons.interval(
  "Refresh development Clerk identities",
  { minutes: 15 },
  internal.clerkSync.refresh,
  {},
);
export default crons;
