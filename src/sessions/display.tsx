import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import "../app.css";
import { checkInLink, Frame, Unavailable, useToken } from "./shared";
import { Poster } from "./Poster";
import { Skeleton } from "../ui";
import { localStudent } from "../authTarget";

function Display() {
  const token = useToken();
  const session = useQuery(api.infoSessions.show, { token });
  if (session === undefined)
    return (
      <Frame>
        <Skeleton />
      </Frame>
    );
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
document.title = "Information session | Continua";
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
