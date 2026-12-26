import { Component, useMemo, useState, useEffect, type ReactNode } from "react";
import { useClerk } from "@clerk/react";
import { useQueries, useMutation, usePaginatedQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../convex/_generated/api";
import { Button, Select, Skeleton, Panel } from "./ui";
import { authOrigin } from "./authTarget";
import { Workspace } from "./staff/Workspace";
type Program = Extract<
  FunctionReturnType<typeof api.portals.session>,
  { kind: "staff" }
>["workspaces"][number];
export function StaffPortal({ workspaces }: { workspaces: Program[] }) {
  const { signOut } = useClerk();
  const [choice, choose] = useState<string>(),
    [failed, setFailed] = useState(false);
  const current =
    new Set(workspaces.map((w) => w.institutionId)).size === 1
      ? workspaces[0]
      : workspaces.find((w) => w.institutionId === choice);
  const tools = (
    <>
      {failed && <span role="alert">Sign-out failed. Try again.</span>}
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          void signOut({ redirectUrl: authOrigin + "/sign-in" }).catch(() =>
            setFailed(true),
          )
        }
      >
        Sign out
      </Button>
    </>
  );
  if (!current)
    return (
      <main className="student-setup" aria-label="Choose a college">
        <div className="setup-summary staff-records">
          <header>
            <h1>Choose a college</h1>
            <div>{tools}</div>
          </header>
          <p>Your role can differ between programs.</p>
          {workspaces
            .filter(
              (w, i) =>
                i ===
                workspaces.findIndex(
                  (p) => p.institutionId === w.institutionId,
                ),
            )
            .map((w) => (
              <Panel key={w.programId}>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <h2>{w.institution}</h2>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={"Open " + w.institution}
                    onClick={() => choose(w.institutionId)}
                  >
                    Open college
                  </Button>
                </div>
              </Panel>
            ))}
        </div>
      </main>
    );
  return (
    <ProgramBoundary key={current.membershipId + current.role} tools={tools}>
      <ProgramBoard
        current={current}
        workspaces={workspaces}
        choose={choose}
        tools={tools}
      />
    </ProgramBoundary>
  );
}
// Remove private content if a live permission change races session updates.
class ProgramBoundary extends Component<{
  children: ReactNode;
  tools: ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="p-8 space-y-4">
        <p role="alert">
          The program is unavailable. Reload to check your access.
        </p>
        <Button onClick={() => location.reload()}>Reload</Button>{" "}
        {this.props.tools}
      </div>
    ) : (
      this.props.children
    );
  }
}
function ProgramBoard({
  current,
  workspaces,
  choose,
  tools,
}: {
  current: Program;
  workspaces: Program[];
  choose: (value: string) => void;
  tools: ReactNode;
}) {
  const scoped = workspaces.filter(
    (w) => w.institutionId === current.institutionId,
  );
  const [selected, set] = useState<string>();
  const { programId, membershipId, role } =
    scoped.find((w) => w.programId === selected) ?? current;
  // Keep the pool mounted when a filter changes the active rulebook.
  const queries = useMemo(
    () =>
      Object.fromEntries(
        workspaces
          .filter((w) => w.institutionId === current.institutionId)
          .map((w) => [
            w.programId,
            { query: api.staff.board, args: { programId: w.programId } },
          ]),
      ),
    [workspaces, current.institutionId],
  );
  const boards = useQueries(queries) as Record<
    string,
    FunctionReturnType<typeof api.staff.board> | Error | undefined
  >;
  const board = boards[programId];
  if (board instanceof Error) throw board;
  const { results, status, loadMore } = usePaginatedQuery(
    api.staff.pool,
    { programId: current.programId },
    { initialNumItems: 12 },
  );
  useEffect(() => {
    if (status === "CanLoadMore") loadMore(12);
  }, [status, loadMore]);
  const updateCheck = useMutation(api.staff.updateCheck),
    saveCohort = useMutation(api.staff.saveCohort),
    confirmRules = useMutation(api.staff.confirmRules),
    saveRules = useMutation(api.staff.saveRules);
  if (
    scoped.some((w) => boards[w.programId] === undefined) ||
    !board ||
    board.me !== membershipId ||
    board.members.find((m) => m.id === membershipId)?.role !== role ||
    status === "LoadingFirstPage"
  )
    return (
      <div role="status" className="p-8">
        Loading applicant pool…
        <Skeleton />
      </div>
    );
  const colleges = workspaces.filter(
    (w, i) =>
      i === workspaces.findIndex((p) => p.institutionId === w.institutionId),
  );
  return (
    <Workspace
      data={board}
      rows={results}
      loading={status !== "Exhausted"}
      commands={{
        saveCohort: (args) => saveCohort({ ...args, programId }),
        saveRules: (args) => saveRules({ ...args, programId }),
        ...(role === "program_director"
          ? {
              confirmRules: (revision: number) =>
                confirmRules({ programId, revision }),
            }
          : {}),
        updateCheck: (args) => updateCheck({ ...args, programId }),
      }}
      school={current.institution}
      choose={set}
      programs={scoped.map((w) => {
        const b = boards[w.programId];
        return {
          value: w.programId,
          label: w.program,
          institutionId: w.institutionId,
          school: w.institution,
          department: w.department,
          cohorts:
            b instanceof Error ? [] : b?.cohorts.map((c) => c.settings.name),
          templates:
            b && !(b instanceof Error)
              ? [...b.rules.criteria, ...b.rules.library]
              : [],
        };
      })}
      collegePicker={
        colleges.length > 1 && (
          <Select
            ariaLabel="Switch college"
            value={current.institutionId}
            onValueChange={choose}
            options={colleges.map((w) => ({
              label: w.institution,
              value: w.institutionId,
            }))}
          />
        )
      }
      tools={tools}
    />
  );
}
