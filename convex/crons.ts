import { cronJobs } from "convex/server";
import { internal } from "./_generated/api.js";

const crons = cronJobs();
crons.interval(
  "Refresh verified Clerk identities",
  { minutes: 15 },
  internal.clerkSync.refresh,
  {},
);
crons.interval(
  "Recover unfinished student registrations",
  { minutes: 5 },
  internal.clerkSync.recoverSignups,
  {},
);
crons.interval(
  "Resume account cleanup",
  { minutes: 2 },
  internal.accountDeletion.sweep,
  {},
);
crons.interval(
  "Reconcile provider deletions",
  { minutes: 2 },
  internal.providerTasks.sweep,
  {},
);
export default crons;
