import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api.js";
import type { Id } from "../../convex/_generated/dataModel";
import type { Meeting } from "./workbook";

type GetToken = (options: {
  template: string;
  skipCache: boolean;
}) => Promise<string | null>;

// A reactive client's query() may return the on-screen snapshot. Downloads
// must make a new authenticated server request, even for the same session.
export async function freshRoster(
  url: string,
  getToken: GetToken,
  programId: Id<"programs">,
  meeting: Pick<Meeting, "id" | "schoolCode">,
) {
  const auth = await getToken({ template: "convex", skipCache: true });
  if (!auth) throw Error("Staff sign-in required");
  const client = new ConvexHttpClient(url, { auth, logger: false });
  const roster = await client.mutation(api.collegeAttendance.staffExport, {
    programId,
    sessionId: meeting.id,
  });
  if (
    roster.session.schoolCode !== meeting.schoolCode ||
    roster.session.id !== meeting.id
  )
    throw Error("Roster access unavailable");
  return roster;
}
