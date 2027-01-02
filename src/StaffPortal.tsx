import { attendanceCollege, attendancePath } from "./portalRoutes";
import { canReadAttendance } from "../convex/sessionModel";
import { reviewStatus } from "../convex/poolModel";
import { ReceiptCodes } from "./record/RecordIdentity";
import {
  lazy,
  Suspense,
  Component,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { useClerk } from "@clerk/react";
import {
  useQueries,
  useMutation,
  usePaginatedQuery,
  useQuery,
  useAction,
} from "convex/react";
import type { Id } from "../convex/_generated/dataModel";
import { ApplicantReview } from "./staff/ApplicantReview";
import type { FunctionReturnType } from "convex/server";
import { api } from "../convex/_generated/api";
import { Button, Select, Panel } from "./ui";
import { SessionPending, GridPending } from "./auth/SessionPending";
import { authOrigin } from "./authTarget";
import { Analytics } from "./sessions/Analytics";
import type { Period } from "../convex/sessionAnalytics";
import { SessionOutcomes } from "./sessions/Conversion";
import { Workspace } from "./staff/Workspace";
const StaffAttendance = lazy(() => import("./sessions/StaffAttendance"));
const Submission = lazy(() =>
  import("./applications/Applications").then((m) => ({ default: m.Receipt })),
);
type Program = Extract<
  FunctionReturnType<typeof api.portals.session>,
  { kind: "staff" }
>["workspaces"][number];
export function StaffPortal({
  workspaces,
  tester,
}: {
  workspaces: Program[];
  tester: boolean;
}) {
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
  const requested = attendanceCollege(location.pathname);
  if (requested) {
    const target = workspaces.find(
      (p) => p.institutionCode === requested && canReadAttendance(p.role),
    );
    const header = (
      <>
        <a href="/staff">Staff portal</a>
        {tools}
      </>
    );
    if (!target)
      return (
        <main data-system="auton" className="mx-auto max-w-md space-y-4 p-8">
          <h1 className="text-xl font-semibold">Roster access unavailable</h1>
          <p>Use an authorized program account for this college.</p>
          <div className="flex items-center justify-between gap-4">
            {header}
          </div>
        </main>
      );
    return (
      <ProgramBoundary key={target.membershipId} tools={header}>
        <Suspense fallback={<SessionPending />}>
          <StaffAttendance
            programId={target.programId}
            school={target.institution}
            code={target.institutionCode}
            tools={header}
          />
        </Suspense>
      </ProgramBoundary>
    );
  }
  if (!current)
    return (
      <main
        className="staff-entry"
        data-system="auton"
        aria-label="Choose a college"
      >
        <div className="staff-choose">
          <header>
            <h1>Choose a college</h1>
            <div>{tools}</div>
          </header>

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
        tester={tester}
        workspaces={workspaces}
        choose={choose}
        tools={
          <>
            {workspaces.some(
              (w) =>
                w.institutionId === current.institutionId &&
                canReadAttendance(w.role),
            ) && (
              <a
                href={attendancePath(current.institutionCode)}
                className="text-sm font-medium text-fu-accent"
              >
                Attendance roster
              </a>
            )}
            {tools}
          </>
        }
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
      <main data-system="auton" className="p-8 space-y-4">
        <p role="alert">
          The program is unavailable. Reload to check your access.
        </p>
        <Button onClick={() => location.reload()}>Reload</Button>{" "}
        {this.props.tools}
      </main>
    ) : (
      this.props.children
    );
  }
}
function DirectorReport({ programId }: { programId: Id<"programs"> }) {
  const [expanded, expand] = useState(false);
  const rows = useQuery(
    api.infoSessions.directorConversions,
    expanded ? { programId } : "skip",
  );
  const [days, setDays] = useState<Period>(0);
  const report = useQuery(api.infoSessions.directorAnalytics, {
    programId,
    days,
  });
  return (
    <>
      <div className="sw-panel">
        <Analytics days={days} setDays={setDays} report={report} />
      </div>
      <details
        className="sa-director"
        onToggle={(event) => expand(event.currentTarget.open)}
      >
        <summary>Application outcomes by session · All time</summary>
        {expanded && <SessionOutcomes rows={rows} />}
      </details>
    </>
  );
}
function ProgramBoard({
  tester,
  current,
  workspaces,
  choose,
  tools,
}: {
  current: Program;
  tester: boolean;
  workspaces: Program[];
  choose: (value: string) => void;
  tools: ReactNode;
}) {
  const scoped = workspaces.filter(
    (w) => w.institutionId === current.institutionId,
  );
  const [selected, set] = useState<string>();
  const [showTesters, setShowTesters] = useState(false);
  const testersOnly = tester && showTesters;
  useEffect(() => {
    if (!tester) setShowTesters(false);
  }, [tester]);
  const { programId, role } =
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
  const { results, status, loadMore } = usePaginatedQuery(
    api.staff.pool,
    {
      programId: current.programId,
      ...(testersOnly ? { testersOnly: true } : {}),
    },
    { initialNumItems: 12 },
  );
  useEffect(() => {
    if (status === "CanLoadMore") loadMore(12);
  }, [status, loadMore]);
  // Keep the controls mounted when switching between live and test records.
  const [poolStarted, setPoolStarted] = useState(false);
  useEffect(() => {
    if (status !== "LoadingFirstPage") setPoolStarted(true);
  }, [status]);
  const confirmEnrollment = useMutation(api.staff.confirmEnrollment);
  const confirmRules = useMutation(api.staff.confirmRules),
    saveRules = useMutation(api.staff.saveRules);
  // Don't keep displaying a cached pool after a membership is revoked.
  if (board instanceof Error) throw board;
  for (const w of scoped) {
    const result = boards[w.programId];
    if (result instanceof Error) throw result;
    if (
      !result ||
      result.me !== w.membershipId ||
      result.members.find((m) => m.id === w.membershipId)?.role !== w.role
    )
      return <SessionPending />;
  }
  if (!board || (!poolStarted && status === "LoadingFirstPage"))
    return <SessionPending />;
  const colleges = workspaces.filter(
    (w, i) =>
      i === workspaces.findIndex((p) => p.institutionId === w.institutionId),
  );
  return (
    <Workspace
      data={board}
      testerPool={
        tester ? { active: testersOnly, select: setShowTesters } : undefined
      }
      outcomeReport={
        role === "program_director" || role === "program_co_director" ? (
          <DirectorReport key={programId} programId={programId} />
        ) : undefined
      }
      receiptCodes={(row) => {
        const target = scoped.find((p) => p.programId === row.programId);
        return target ? (
          <ProgramCodes
            key={row.id}
            programId={target.programId}
            row={row.id}
          />
        ) : null;
      }}
      applicant={(row) => {
        const target = scoped.find((w) => w.programId === row.programId);
        return target ? (
          <LiveApplicant
            key={row.id}
            programId={target.programId}
            row={row.id}
            packetId={row.packetId}
          />
        ) : (
          <div className="sw-guide">
            This student hasn’t selected a pathway yet.
          </div>
        );
      }}
      rows={results.map((r) =>
        r.status === "Prospect" || r.status === "Ready to apply"
          ? r
          : { ...r, status: reviewStatus(r.status) },
      )}
      loading={status !== "Exhausted"}
      commands={{
        confirmEnrollment,
        saveCohort: async () => {
          throw new Error("Admin access required.");
        },
        saveRules: (args) => saveRules({ ...args, programId }),
        ...(role === "program_director"
          ? {
              confirmRules: (revision: number) =>
                confirmRules({ programId, revision }),
            }
          : {}),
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

function LiveApplicant({
  packetId,
  ...target
}: {
  programId: Id<"programs">;
  row: string;
  packetId?: Id<"applicationProgress">;
}) {
  const [receipt, setReceipt] = useState(false);
  const data = useQuery(api.applicantReview.profile, target);
  const determineCourse = useMutation(api.applicantReview.determineCourse);
  const reviewDocument = useMutation(api.applicantReview.reviewDocument);
  const save = useMutation(api.applicantReview.save),
    preview = useAction(api.applicantReview.preview),
    load = useAction(api.applications.download);
  if (data === undefined)
    return <GridPending label="Loading academic record" />;
  if (!data)
    return (
      <section className="sw-guide">
        <h2>Private record</h2>
        <p>
          This student hasn’t shared coursework with this pathway. Attendance
          alone doesn’t grant access. Only admissions staff can open signed
          applications.
        </p>
      </section>
    );
  return (
    <>
      {receipt && packetId && (
        <Suspense fallback={<GridPending label="Loading submission" />}>
          <Submission
            asStaff
            progressId={packetId}
            close={() => setReceipt(false)}
            downloadNames={new Map(data.files.map((f) => [f.key!, f.name]))}
          />
        </Suspense>
      )}
      <ApplicantReview
        key={data.version}
        data={data}
        determine={async (input, revision) => {
          await determineCourse({
            ...target,
            version: data.version,
            revision,
            input,
          });
        }}
        write={async (event, revision) => {
          await reviewDocument({
            ...target,
            version: data.version,
            revision,
            event,
          });
        }}
        openSubmission={packetId ? () => setReceipt(true) : undefined}
        save={async (selection) => {
          await save({
            ...target,
            ...selection,
            revision: data.revision ?? data.history[0]?.revision ?? 0,
            version: data.version,
          });
        }}
        load={async (index, purpose) => {
          const key = data.files[index]?.key;
          if (!key || !data.files[index]?.available)
            throw Error("File unavailable");
          if (data.files[index].previewOnly)
            return preview({ ...target, key, purpose });
          if (!packetId) throw Error("No signed attachment");
          return load({ asStaff: true, progressId: packetId, key });
        }}
      />
    </>
  );
}

function ProgramCodes(target: { programId: Id<"programs">; row: string }) {
  const receipts = useQuery(api.applicantReview.receipts, target);
  return <ReceiptCodes receipts={receipts} />;
}
