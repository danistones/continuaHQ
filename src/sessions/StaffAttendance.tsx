import { useConvex, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { CollegeRoster, ParticipantList } from "./CollegeRoster";
import type { ReactNode } from "react";
import type { Meeting } from "./workbook";
function LiveList({
  programId,
  meeting,
}: {
  programId: Id<"programs">;
  meeting: Meeting;
}) {
  const client = useConvex();
  const data = useQuery(api.collegeAttendance.roster, {
    programId,
    sessionId: meeting.id,
  });
  return (
    <ParticipantList
      meeting={meeting}
      data={data}
      load={(sessionId) =>
        client.query(api.collegeAttendance.roster, { programId, sessionId })
      }
    />
  );
}
export default function StaffAttendance({
  programId,
  school,
  code,
  tools,
}: {
  programId: Id<"programs">;
  school: string;
  code: string;
  tools: ReactNode;
}) {
  const meetings = useQuery(api.collegeAttendance.sessions, { programId });
  return (
    <CollegeRoster
      school={school}
      code={code}
      tools={tools}
      meetings={meetings}
      content={(meeting) => (
        <LiveList programId={programId} meeting={meeting} />
      )}
    />
  );
}
