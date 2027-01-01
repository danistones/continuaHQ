import { useAuth } from "@clerk/react";
import {
  useConvex,
  useConvexConnectionState,
  useMutation,
  useQuery,
} from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { CollegeRoster, ParticipantList } from "./CollegeRoster";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Retry } from "../ui";
import { SessionPending } from "../auth/SessionPending";
import { freshRoster } from "./rosterAccess";
import type { Meeting } from "./workbook";

function LiveList({
  programId,
  meeting,
}: {
  programId: Id<"programs">;
  meeting: Meeting;
}) {
  const client = useConvex();
  const { getToken } = useAuth();
  const started = useMutation(api.collegeAttendance.staffStarted);
  const data = useQuery(api.collegeAttendance.roster, {
    programId,
    sessionId: meeting.id,
  });
  return (
    <ParticipantList
      meeting={meeting}
      data={data}
      load={() => freshRoster(client.url, getToken, programId, meeting)}
      confirmExport={(sessionId, exportId) =>
        started({ programId, sessionId, exportId })
      }
    />
  );
}

type Props = {
  programId: Id<"programs">;
  school: string;
  code: string;
  tools: ReactNode;
};

export default function StaffAttendance(props: Props) {
  const { isWebSocketConnected, hasEverConnected, connectionCount } =
    useConvexConnectionState();
  // A restored socket can still hold a previous user's last query result.
  // Start a new authenticated page before rendering any earlier subscription.
  const initialConnection = useRef(connectionCount);
  const reconnected =
    isWebSocketConnected && connectionCount !== initialConnection.current;
  useLayoutEffect(() => {
    if (reconnected) location.reload();
  }, [reconnected]);
  // Never restore a private roster from the browser's back/forward snapshot.
  useLayoutEffect(() => {
    const hide = (event: PageTransitionEvent) => {
      if (event.persisted)
        document.getElementById("root")?.setAttribute("hidden", "");
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  if (reconnected) return <SessionPending />;
  if (!isWebSocketConnected)
    return hasEverConnected ? (
      <Retry
        retry={() => location.reload()}
        detail="Reconnect to verify staff access and reopen the roster."
      />
    ) : (
      <SessionPending />
    );
  return <LiveRoster {...props} />;
}

function LiveRoster({ programId, school, code, tools }: Props) {
  const meetings = useQuery(api.collegeAttendance.sessions, { programId });
  if (!meetings) return <SessionPending />;
  if (meetings.some((m) => m.schoolCode !== code))
    throw Error("Roster access unavailable");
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
