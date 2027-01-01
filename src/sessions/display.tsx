import { SessionPending } from "../auth/SessionPending";
import { Component, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import "../app.css";
import { checkInLink, Unavailable, useToken } from "./shared";
import { Poster } from "./Poster";

import { localStudent } from "../authTarget";

function Display() {
  const token = useToken();
  const info = useQuery(api.infoSessions.show, { token });
  const brand = useQuery(api.collegeBrands.forSession, { token });
  const session =
    info && brand === undefined ? undefined : info && { ...info, brand };
  useEffect(() => {
    document.title = session
      ? (session.name || session.program) + " | " + session.school
      : "Attendance | Continua";
  }, [session]);
  if (session === undefined) return <SessionPending />;
  return session ? (
    <Poster session={session} href={checkInLink(token)} />
  ) : (
    <Unavailable />
  );
}
class Guard extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Unavailable failed /> : this.props.children;
  }
}
document.title = "Attendance | Continua";
const url = import.meta.env.VITE_CONVEX_URL;
const client =
  url &&
  (!localStudent ||
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_"))
    ? new ConvexReactClient(url)
    : null;
createRoot(document.getElementById("root")!).render(
  <Guard>
    {client ? (
      <ConvexProvider client={client}>
        <Display />
      </ConvexProvider>
    ) : (
      <Unavailable failed />
    )}
  </Guard>,
);
