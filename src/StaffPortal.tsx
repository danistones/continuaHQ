import { BrandMark } from "./BrandMark";
import { lazy, Suspense, useState } from "react";
import { useClerk } from "@clerk/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../convex/_generated/api";
import { Badge, Button, Panel, Tile } from "./ui";
import { authOrigin } from "./authTarget";

const StaffRecords = lazy(() =>
  import("./record/StudentRecord").then((m) => ({ default: m.StaffRecords })),
);
type Workspace = Extract<
  FunctionReturnType<typeof api.portals.session>,
  { kind: "staff" }
>["workspaces"][number];
const roles = {
  program_director: "Program director",
  program_coordinator: "Program coordinator",
  counselor: "Counselor",
};

export function StaffPortal({ workspaces }: { workspaces: Workspace[] }) {
  const { signOut } = useClerk();
  const [choice, setChoice] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Resolve from the current reactive membership list on every render.
  const selected =
    workspaces.length === 1
      ? workspaces[0]
      : workspaces.find((w) => w.programId === choice);
  return (
    <main className="student-setup" aria-label="Staff">
      <header className="setup-header">
        <div className="flex items-center gap-2 text-xl tracking-tight font-semibold">
          <BrandMark size={28} />
          Continua <Badge tone="accent">Staff</Badge>
        </div>
        <Button
          variant="ghost"
          onClick={() =>
            void signOut({ redirectUrl: authOrigin + "/sign-in" }).catch(() =>
              setFailed(true),
            )
          }
        >
          Sign out
        </Button>
      </header>
      <div className="setup-summary staff-records">
        {failed && (
          <p role="alert">
            Sign-out failed. Check your connection and try again.
          </p>
        )}
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-4">
              <Tile icon="BuildingBankBulk" />
              <div className="flex-1">
                <p className="setup-hint">{selected.institution}</p>
                <h1>{selected.program}</h1>
              </div>
              <Badge tone="accent">{roles[selected.role]}</Badge>
              {workspaces.length > 1 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setChoice(undefined)}
                >
                  Switch program
                </Button>
              )}
            </div>
            <Suspense fallback={<p role="status">Loading shared records…</p>}>
              <StaffRecords
                key={selected.programId}
                programId={selected.programId}
              />
            </Suspense>
          </>
        ) : (
          <>
            <div>
              <h1>Choose a program</h1>
              <p className="setup-hint">
                Your role can differ between programs.
              </p>
            </div>
            {workspaces.map((w) => (
              <Panel key={w.programId}>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <p className="setup-hint">{w.institution}</p>
                    <h2>{w.program}</h2>
                    <Badge tone="accent">{roles[w.role]}</Badge>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => setChoice(w.programId)}
                    aria-label={"Open " + w.program + " at " + w.institution}
                  >
                    Open program
                  </Button>
                </div>
              </Panel>
            ))}
          </>
        )}
      </div>
    </main>
  );
}
