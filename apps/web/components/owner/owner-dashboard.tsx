"use client";

import { useMemo, useState } from "react";
import { StackedBlocks } from "@ingot/stacked-blocks";
import {
  AppShell,
  Card,
  DataTable,
  Dropdown,
  FieldRow,
  Fit,
  KpiCard,
  Modal,
  PageHeader,
  Pill,
  Switch,
  Drawer,
  useToast,
  Icons as I,
  type NavItem,
  type Tone,
} from "@/components/ingot/shell/kit";
import { RunsOverTime } from "@/components/ingot/axon/RunsOverTime";
import "@/components/ingot/shell/shell.css";
import "@/components/ingot/shell/theme.css";
import type { CostGroup, OwnerActions, OwnerSnapshot, OwnerViewState } from "./types";

const NAV: NavItem[] = [
  { id: "overview", label: "Overview", icon: I.LayoutDashboard, group: "Console" },
  { id: "institutions", label: "Institutions", icon: I.Users, group: "Console" },
  { id: "students", label: "Students", icon: I.Users, group: "Console" },
  { id: "runs", label: "Agent runs", icon: I.ActivityI, group: "Operations" },
  { id: "costs", label: "Costs", icon: I.Reports, group: "Operations" },
  { id: "usage", label: "Usage", icon: I.Gauge, group: "Operations" },
  { id: "budgets", label: "Budgets", icon: I.Database, group: "Operations" },
  { id: "operations", label: "Health", icon: I.Shield, group: "Operations" },
];

const FOOTER: NavItem[] = [{ id: "settings", label: "Settings", icon: I.Settings }];

function toneFor(status: string): Tone {
  if (status === "completed" || status === "healthy" || status === "live" || status === "active" || status === "known") return "pos";
  if (status === "failed" || status === "down") return "neg";
  if (status === "running" || status === "retrying" || status === "onboarding" || status === "pending") return "info";
  if (status === "degraded" || status === "paused" || status === "unknown") return "warn";
  return "neutral";
}

function groupLabel(group: CostGroup): string {
  if (!group.incomplete) return group.knownLabel;
  const parts = [group.knownLabel];
  if (group.pending) parts.push(`${group.pending} pending`);
  if (group.unknown) parts.push(`${group.unknown} unknown`);
  return parts.join(" · ");
}

function StateCard({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ig-app" data-layout="flat" style={{ minHeight: "100vh" }}>
      <main className="ig-content" style={{ maxWidth: 720, margin: "48px auto" }}>
        <Card title={title}>
          <p className="ig-sub" role="status">{body}</p>
          {action ? <div className="ig-actions" style={{ marginTop: 16 }}>{action}</div> : null}
        </Card>
      </main>
    </div>
  );
}

export function OwnerDashboard({
  state,
  snapshot,
  message,
  user = { name: "Platform Owner", email: "owner@example.test", initials: "PO" },
  actions = {},
}: {
  state: OwnerViewState;
  snapshot?: OwnerSnapshot;
  message?: string;
  user?: { name: string; email: string; initials: string };
  actions?: OwnerActions;
}) {
  const [page, setPage] = useState("overview");
  const [period, setPeriod] = useState<"all" | "2026-12" | "2026-11">("all");
  const [costView, setCostView] = useState<"student" | "agent" | "provider">("student");
  const [selectedRun, setSelectedRun] = useState<OwnerSnapshot["runs"][number] | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);

  if (state === "loading") {
    return <StateCard title="Loading owner dashboard" body="Checking founder access and loading the synthetic console." />;
  }
  if (state === "permission-denied") {
    return (
      <StateCard
        title="The owner dashboard is closed to this account"
        body={message ?? "Only the founder role can open the owner dashboard."}
      />
    );
  }
  if (state === "error") {
    return <StateCard title="Owner dashboard could not load" body={message ?? "The synthetic console returned an error."} />;
  }
  if (state === "empty" || !snapshot) {
    return (
      <StateCard
        title="No owner records yet"
        body="Load the synthetic institution, student, run, and cost records to open the console."
        action={
          <button className="ig-primary" type="button" onClick={() => actions.onPrepare?.()}>
            Load synthetic data
          </button>
        }
      />
    );
  }

  return (
    <DashboardBody
      state={state}
      snapshot={snapshot}
      user={user}
      actions={actions}
      page={page}
      setPage={setPage}
      period={period}
      setPeriod={setPeriod}
      costView={costView}
      setCostView={setCostView}
      selectedRun={selectedRun}
      setSelectedRun={setSelectedRun}
      resetOpen={resetOpen}
      setResetOpen={setResetOpen}
      confirmation={confirmation}
      setConfirmation={setConfirmation}
      resetError={resetError}
      setResetError={setResetError}
    />
  );
}

function DashboardBody({
  state,
  snapshot,
  user,
  actions,
  page,
  setPage,
  period,
  setPeriod,
  costView,
  setCostView,
  selectedRun,
  setSelectedRun,
  resetOpen,
  setResetOpen,
  confirmation,
  setConfirmation,
  resetError,
  setResetError,
}: {
  state: OwnerViewState;
  snapshot: OwnerSnapshot;
  user: { name: string; email: string; initials: string };
  actions: OwnerActions;
  page: string;
  setPage: (id: string) => void;
  period: "all" | "2026-12" | "2026-11";
  setPeriod: (value: "all" | "2026-12" | "2026-11") => void;
  costView: "student" | "agent" | "provider";
  setCostView: (value: "student" | "agent" | "provider") => void;
  selectedRun: OwnerSnapshot["runs"][number] | null;
  setSelectedRun: (run: OwnerSnapshot["runs"][number] | null) => void;
  resetOpen: boolean;
  setResetOpen: (open: boolean) => void;
  confirmation: string;
  setConfirmation: (value: string) => void;
  resetError: string | null;
  setResetError: (value: string | null) => void;
}) {
  const toast = useToast();
  const runs = useMemo(
    () => snapshot.runs.filter((row) => period === "all" || row.period === period),
    [snapshot.runs, period],
  );
  const ledger = useMemo(
    () => snapshot.ledger.filter((row) => period === "all" || row.period === period),
    [snapshot.ledger, period],
  );
  const incomplete = state === "incomplete" || snapshot.incompleteCost;
  const failed = snapshot.runs.filter((row) => row.status === "failed");
  const exceptionRows = failed.map((row) => ({
    id: row.id,
    issue: row.failureReason ?? row.agent,
    runKey: row.runKey,
    provider: row.provider,
  }));
  const chartA = snapshot.costByProvider.map((row) => Math.max(1, Math.round(row.knownMicros / 1000)));
  const chartB = snapshot.costByProvider.map((row) => row.pending + row.unknown);

  const exportSummary = () => {
    const blob = new Blob(
      [JSON.stringify({ totals: snapshot.totals, institutions: snapshot.programs.length, students: snapshot.students.length }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "continua-owner-summary.json";
    link.click();
    URL.revokeObjectURL(url);
    toast("Synthetic summary downloaded");
  };

  return (
    <>
      <a className="ig-btn owner-skip" href="#owner-main">
        Skip to dashboard
      </a>
      <AppShell
        brand="Continua"
        layout="flat"
        nav={NAV.map((item) =>
          item.id === "runs" ? { ...item, badge: failed.length || undefined } : item,
        )}
        footer={FOOTER}
        page={page}
        onNavigate={setPage}
        user={user}
        workspace="Owner console"
        notifications={[
          {
            id: "cost",
            title: incomplete ? "Cost is incomplete" : "Cost is complete",
            body: incomplete
              ? `${snapshot.totals.pending} pending and ${snapshot.totals.unknown} unknown entries are excluded from the known total.`
              : "Every metered entry has a known cost.",
            time: "Now",
            tone: incomplete ? "warn" : "pos",
          },
          {
            id: "health",
            title: "Provider health",
            body: `${snapshot.health.filter((row) => row.status !== "healthy").length} checks need attention.`,
            time: "Now",
            tone: "info",
          },
        ]}
        commands={[
          { id: "export", label: "Download synthetic summary", icon: I.Download, run: exportSummary },
          { id: "reset", label: "Open demo reset", icon: I.Refresh, run: () => { setPage("settings"); setResetOpen(true); } },
        ]}
        onSignOut={actions.onSignOut}
        onAccount={actions.onAccount}
      >
        <div id="owner-main">
          {page === "overview" ? (
            <>
              <PageHeader
                title="Owner overview"
                sub="Institutions, students, runs, cost, usage, and health from synthetic records."
                actions={
                  <>
                    <Dropdown
                      label="Period"
                      value={period}
                      onChange={setPeriod}
                      icon={I.Calendar}
                      options={[
                        { id: "all", label: "All periods" },
                        { id: "2026-12", label: "December 2026" },
                        { id: "2026-11", label: "November 2026" },
                      ]}
                    />
                    <button className="ig-primary" type="button" onClick={exportSummary}>
                      <I.Download size={16} /> Download summary
                    </button>
                  </>
                }
              />
              {incomplete ? (
                <Card title="Incomplete cost">
                  <p className="ig-sub">
                    Known cost is {snapshot.totals.knownLabel}. {snapshot.totals.pending} pending and {snapshot.totals.unknown} unknown entries are not counted as zero.
                  </p>
                </Card>
              ) : null}
              <div className="ig-kpis">
                <KpiCard
                  icon={I.Users}
                  label="Institutions"
                  value={String(new Set(snapshot.programs.map((row) => row.institutionSlug)).size)}
                  delta={`${snapshot.programs.filter((row) => row.stage === "live").length} live`}
                  compare="programs"
                  rows={[
                    { label: "Onboarding", value: snapshot.programs.filter((row) => row.stage === "onboarding").length },
                    { label: "Prospects", value: snapshot.programs.filter((row) => row.stage === "prospect").length },
                    { label: "Programs", value: snapshot.programs.length },
                  ]}
                />
                <KpiCard
                  icon={I.Users}
                  label="Students"
                  value={String(snapshot.students.length)}
                  delta={`${snapshot.students.filter((row) => row.status === "active").length} active`}
                  compare="pseudonymous"
                  rows={[
                    { label: "Invited", value: snapshot.students.filter((row) => row.status === "invited").length },
                    { label: "Paused", value: snapshot.students.filter((row) => row.status === "paused").length },
                    { label: "Runs", value: snapshot.students.reduce((sum, row) => sum + row.runs, 0) },
                  ]}
                />
                <KpiCard
                  icon={I.ActivityI}
                  label="Agent runs"
                  value={String(runs.length)}
                  delta={`${failed.length} failed`}
                  good="down"
                  compare="in view"
                  rows={[
                    { label: "Completed", value: runs.filter((row) => row.status === "completed").length },
                    { label: "Running", value: runs.filter((row) => row.status === "running" || row.status === "retrying").length },
                    { label: "Retries", value: runs.filter((row) => row.attempt > 1).length },
                  ]}
                />
                <KpiCard
                  icon={I.Reports}
                  label="Known cost"
                  value={snapshot.totals.knownLabel}
                  delta={incomplete ? "Incomplete" : "Complete"}
                  compare="excludes pending and unknown"
                  rows={[
                    { label: "Pending", value: snapshot.totals.pending },
                    { label: "Unknown", value: snapshot.totals.unknown },
                    { label: "Ledger entries", value: snapshot.ledger.length },
                  ]}
                />
              </div>
              <div className="ig-grid-2" style={{ marginTop: 14 }}>
                <Card title="Known cost by provider" sub="Pending and unknown entries stay out of the known total.">
                  <StackedBlocks
                    a={chartA.length ? chartA : [1]}
                    b={chartB.length ? chartB : [0]}
                    labels={snapshot.costByProvider.map((row) => row.name)}
                    nameA="Known"
                    nameB="Incomplete"
                  />
                </Card>
                <Card title="Runs over time" sub="Axon chart from the Ingot library.">
                  <Fit>
                    <RunsOverTime />
                  </Fit>
                </Card>
              </div>
              <div style={{ marginTop: 14 }}>
                <Card title="Open exceptions" sub="Failed synthetic runs, without prompts or transcripts.">
                  <DataTable
                    title="Exceptions"
                    rows={exceptionRows}
                    searchText={(row) => `${row.issue} ${row.runKey} ${row.provider}`}
                    columns={[
                      { key: "issue", label: "Issue", render: (row) => row.issue, sort: (row) => row.issue },
                      { key: "run", label: "Run", render: (row) => row.runKey, sort: (row) => row.runKey },
                      { key: "provider", label: "Provider", render: (row) => row.provider, sort: (row) => row.provider },
                    ]}
                    empty="No failed runs."
                    pageSize={5}
                  />
                </Card>
              </div>
            </>
          ) : null}

          {page === "institutions" ? (
            <>
              <PageHeader title="Institutions" sub="Programs and the onboarding pipeline." />
              <Card>
                <DataTable
                  title="Institutions"
                  rows={snapshot.programs}
                  searchText={(row) => `${row.institutionName} ${row.programName} ${row.stage}`}
                  tabs={{ label: "Stage", value: (row) => row.stage, options: ["prospect", "onboarding", "live", "paused"] }}
                  columns={[
                    { key: "institution", label: "Institution", render: (row) => <span className="ig-strong">{row.institutionName}</span>, sort: (row) => row.institutionName },
                    { key: "program", label: "Program", render: (row) => row.programName, sort: (row) => row.programName },
                    { key: "stage", label: "Stage", render: (row) => <Pill tone={toneFor(row.stage)}>{row.stage}</Pill>, sort: (row) => row.stage },
                    { key: "students", label: "Students", render: (row) => row.students, sort: (row) => row.students },
                  ]}
                  empty="No institutions match this filter."
                />
              </Card>
            </>
          ) : null}

          {page === "students" ? (
            <>
              <PageHeader title="Students" sub="Pseudonymous directory and tenant usage. Names stay hidden." />
              <Card>
                <DataTable
                  title="Students"
                  rows={snapshot.students}
                  searchText={(row) => `${row.handle} ${row.institutionSlug} ${row.status}`}
                  tabs={{ label: "Status", value: (row) => row.status, options: ["active", "invited", "paused"] }}
                  columns={[
                    { key: "handle", label: "Student", render: (row) => <span className="ig-strong">{row.handle}</span>, sort: (row) => row.handle },
                    { key: "institution", label: "Institution", render: (row) => row.institutionSlug, sort: (row) => row.institutionSlug },
                    { key: "program", label: "Program", render: (row) => row.programName },
                    { key: "status", label: "Status", render: (row) => <Pill tone={toneFor(row.status)}>{row.status}</Pill>, sort: (row) => row.status },
                    { key: "runs", label: "Runs", render: (row) => row.runs, sort: (row) => row.runs },
                    { key: "active", label: "Last active", render: (row) => row.lastActive, sort: (row) => row.lastActive },
                  ]}
                  empty="No students match this filter."
                />
              </Card>
            </>
          ) : null}

          {page === "runs" ? (
            <>
              <PageHeader
                title="Agent runs"
                sub="Status, latency, steps, provider, and model. Transcripts and prompts stay out of this view."
                actions={
                  <Dropdown
                    label="Period"
                    value={period}
                    onChange={setPeriod}
                    options={[
                      { id: "all", label: "All periods" },
                      { id: "2026-12", label: "December 2026" },
                      { id: "2026-11", label: "November 2026" },
                    ]}
                  />
                }
              />
              <Card>
                <DataTable
                  title="Runs"
                  rows={runs.map((row) => ({ ...row, id: row.id }))}
                  searchText={(row) => `${row.runKey} ${row.agent} ${row.provider} ${row.status}`}
                  tabs={{ label: "Status", value: (row) => row.status, options: ["running", "completed", "failed", "retrying"] }}
                  onRowClick={(row) => setSelectedRun(row)}
                  actions={(row) =>
                    row.status === "failed"
                      ? [{ label: "Retry run", icon: I.Refresh, onClick: () => actions.onRetry?.(row.runKey) }]
                      : []
                  }
                  columns={[
                    { key: "run", label: "Run", render: (row) => <span className="ig-strong">{row.runKey}</span>, sort: (row) => row.runKey },
                    { key: "agent", label: "Agent", render: (row) => row.agent, sort: (row) => row.agent },
                    { key: "status", label: "Status", render: (row) => <Pill tone={toneFor(row.status)}>{row.status}</Pill>, sort: (row) => row.status },
                    { key: "latency", label: "Latency", render: (row) => `${row.latencyMs} ms`, sort: (row) => row.latencyMs },
                    { key: "steps", label: "Steps", render: (row) => row.steps, sort: (row) => row.steps },
                    { key: "provider", label: "Provider", render: (row) => row.provider, sort: (row) => row.provider },
                    { key: "model", label: "Model", render: (row) => row.model },
                    { key: "attempt", label: "Attempt", render: (row) => row.attempt, sort: (row) => row.attempt },
                  ]}
                  empty="No runs match this filter."
                />
              </Card>
            </>
          ) : null}

          {page === "costs" ? (
            <>
              <PageHeader
                title="Costs"
                sub="Cost by student, agent, and provider. Unknown and pending costs stay labeled."
                actions={
                  <Dropdown
                    label="Group costs"
                    value={costView}
                    onChange={setCostView}
                    options={[
                      { id: "student", label: "By student" },
                      { id: "agent", label: "By agent" },
                      { id: "provider", label: "By provider" },
                    ]}
                  />
                }
              />
              <Card>
                <DataTable
                  title="Cost groups"
                  rows={(costView === "student" ? snapshot.costByStudent : costView === "agent" ? snapshot.costByAgent : snapshot.costByProvider).map((row) => ({ ...row, id: row.name }))}
                  searchText={(row) => row.name}
                  columns={[
                    { key: "name", label: costView === "student" ? "Student" : costView === "agent" ? "Agent" : "Provider", render: (row) => <span className="ig-strong">{row.name}</span>, sort: (row) => row.name },
                    { key: "known", label: "Known cost", render: (row) => groupLabel(row), sort: (row) => row.knownMicros },
                    { key: "pending", label: "Pending", render: (row) => row.pending, sort: (row) => row.pending },
                    { key: "unknown", label: "Unknown", render: (row) => row.unknown, sort: (row) => row.unknown },
                    { key: "state", label: "Total", render: (row) => <Pill tone={row.incomplete ? "warn" : "pos"}>{row.incomplete ? "Incomplete" : "Complete"}</Pill> },
                  ]}
                  empty="No cost groups in this view."
                />
              </Card>
              <div style={{ marginTop: 14 }}>
                <Card>
                  <DataTable
                    title="Ledger"
                    rows={ledger}
                    searchText={(row) => `${row.entryKey} ${row.agent} ${row.provider} ${row.costLabel}`}
                    columns={[
                      { key: "entry", label: "Entry", render: (row) => row.entryKey, sort: (row) => row.entryKey },
                      { key: "run", label: "Run", render: (row) => row.runKey },
                      { key: "who", label: "Allocation", render: (row) => row.studentHandle ?? row.allocation },
                      { key: "attempt", label: "Attempt", render: (row) => row.attempt, sort: (row) => row.attempt },
                      { key: "cost", label: "Cost", render: (row) => row.costLabel, sort: (row) => row.costLabel },
                      { key: "status", label: "Status", render: (row) => <Pill tone={toneFor(row.costStatus)}>{row.costStatus}</Pill> },
                    ]}
                    empty="No ledger entries in this period."
                  />
                </Card>
              </div>
            </>
          ) : null}

          {page === "usage" ? (
            <>
              <PageHeader title="Usage" sub="Metered units and the allocation ledger." />
              <div className="ig-kpis">
                <KpiCard icon={I.Gauge} label="Ledger entries" value={String(snapshot.usage.entries)} delta={`${snapshot.usage.shared} shared`} compare="jobs" rows={[{ label: "Units", value: snapshot.usage.units }, { label: "Attempts", value: snapshot.usage.attempts }, { label: "Shared", value: snapshot.usage.shared }]} />
                <KpiCard icon={I.Reports} label="Known cost" value={snapshot.totals.knownLabel} delta={snapshot.totals.incomplete ? "Incomplete" : "Complete"} compare="metered" rows={[{ label: "Pending", value: snapshot.totals.pending }, { label: "Unknown", value: snapshot.totals.unknown }, { label: "Entries", value: snapshot.ledger.length }]} />
              </div>
              <div style={{ marginTop: 14 }}>
                <Card>
                  <DataTable
                    title="Usage ledger"
                    rows={snapshot.ledger}
                    searchText={(row) => `${row.entryKey} ${row.agent} ${row.allocation}`}
                    columns={[
                      { key: "entry", label: "Entry", render: (row) => row.entryKey, sort: (row) => row.entryKey },
                      { key: "units", label: "Units", render: (row) => row.units, sort: (row) => row.units },
                      { key: "allocation", label: "Allocation", render: (row) => row.allocation, sort: (row) => row.allocation },
                      { key: "student", label: "Beneficiary", render: (row) => row.studentHandle ?? "None" },
                      { key: "cost", label: "Cost", render: (row) => row.costLabel },
                    ]}
                    empty="No usage has been metered."
                  />
                </Card>
              </div>
            </>
          ) : null}

          {page === "budgets" ? (
            <>
              <PageHeader title="Budgets" sub="Rate cards, invoices, quotas, and budget alerts." />
              <Card>
                <DataTable
                  title="Budgets"
                  rows={snapshot.budgets}
                  searchText={(row) => `${row.label} ${row.scope}`}
                  columns={[
                    { key: "label", label: "Budget", render: (row) => <span className="ig-strong">{row.label}</span>, sort: (row) => row.label },
                    { key: "limit", label: "Limit", render: (row) => row.limitLabel },
                    { key: "known", label: "Known spend", render: (row) => row.knownLabel, sort: (row) => row.knownMicros },
                    { key: "pending", label: "Pending", render: (row) => row.pending },
                    { key: "unknown", label: "Unknown", render: (row) => row.unknown },
                    { key: "alert", label: "Alert", render: (row) => <Pill tone={row.alert === "none" ? "neutral" : "warn"}>{row.alert === "none" ? "None" : `${row.alert}%`}</Pill> },
                    { key: "state", label: "Total", render: (row) => (row.incomplete ? "Incomplete" : "Complete") },
                  ]}
                  empty="No budgets are set."
                />
              </Card>
              <div className="ig-grid-2" style={{ marginTop: 14 }}>
                <Card>
                  <DataTable
                    title="Rate cards"
                    rows={snapshot.rateCards}
                    searchText={(row) => `${row.provider} ${row.model}`}
                    columns={[
                      { key: "provider", label: "Provider", render: (row) => row.provider, sort: (row) => row.provider },
                      { key: "model", label: "Model", render: (row) => row.model },
                      { key: "rate", label: "Rate", render: (row) => row.rateLabel },
                      { key: "unit", label: "Unit", render: (row) => row.unit },
                    ]}
                    empty="No rate cards."
                  />
                </Card>
                <Card>
                  <DataTable
                    title="Invoices"
                    rows={snapshot.invoices}
                    searchText={(row) => `${row.provider} ${row.period}`}
                    columns={[
                      { key: "provider", label: "Provider", render: (row) => row.provider, sort: (row) => row.provider },
                      { key: "period", label: "Period", render: (row) => row.period },
                      { key: "amount", label: "Amount", render: (row) => row.amountLabel },
                      { key: "reconciled", label: "Reconciled", render: (row) => (row.reconciled ? "Yes" : "No") },
                    ]}
                    empty="No invoices."
                  />
                </Card>
              </div>
            </>
          ) : null}

          {page === "operations" ? (
            <>
              <PageHeader title="Operational health" sub="Provider health, evals, failures, kill switches, and release status." />
              <Card>
                <DataTable
                  title="Health"
                  rows={snapshot.health}
                  searchText={(row) => `${row.name} ${row.kind} ${row.status}`}
                  tabs={{ label: "Kind", value: (row) => row.kind, options: ["provider", "release", "eval"] }}
                  columns={[
                    { key: "name", label: "Check", render: (row) => <span className="ig-strong">{row.name}</span>, sort: (row) => row.name },
                    { key: "kind", label: "Kind", render: (row) => row.kind, sort: (row) => row.kind },
                    { key: "status", label: "Status", render: (row) => <Pill tone={toneFor(row.status)}>{row.status}</Pill>, sort: (row) => row.status },
                    { key: "detail", label: "Detail", render: (row) => row.detail },
                    { key: "latency", label: "Latency", render: (row) => (row.latencyMs == null ? "—" : `${row.latencyMs} ms`) },
                  ]}
                  empty="No health checks."
                />
              </Card>
              <div style={{ marginTop: 14 }}>
                <Card title="Kill switches" sub="These pause local demo retries. No provider is called.">
                  {snapshot.switches.map((row) => (
                    <div className="ig-list-row" key={row.id}>
                      <span style={{ flex: 1 }}>{row.label}</span>
                      <Switch on={row.engaged} label={row.label} onChange={(engaged) => actions.onSwitch?.(row.key, engaged)} />
                    </div>
                  ))}
                </Card>
              </div>
            </>
          ) : null}

          {page === "settings" ? (
            <>
              <PageHeader
                title="Settings"
                sub="Feature flags and the guarded demo reset."
                actions={
                  <button className="ig-primary" type="button" onClick={() => setResetOpen(true)}>
                    Reset demo
                  </button>
                }
              />
              <Card title="Feature flags">
                {snapshot.flags.map((row) => (
                  <div className="ig-list-row" key={row.id}>
                    <span style={{ flex: 1 }}>{row.label}</span>
                    <Switch on={row.enabled} label={row.label} onChange={(enabled) => actions.onFlag?.(row.key, enabled)} />
                  </div>
                ))}
              </Card>
              <Card title="Demo reset" sub={`Reset count ${snapshot.resetCount}. External effects are ${snapshot.externalEffects ? "on" : "off"}.`}>
                <p className="ig-sub">Reset restores the synthetic demo records and leaves accounts in place.</p>
              </Card>
            </>
          ) : null}
        </div>
      </AppShell>
      {selectedRun ? (
        <div className="ig-app owner-overlay">
        <Drawer title={selectedRun.runKey} sub={selectedRun.agent} onClose={() => setSelectedRun(null)}>
          <FieldRow label="Status" value={selectedRun.status} />
          <FieldRow label="Latency" value={`${selectedRun.latencyMs} ms`} />
          <FieldRow label="Steps" value={selectedRun.steps} />
          <FieldRow label="Provider" value={selectedRun.provider} />
          <FieldRow label="Model" value={selectedRun.model} />
          <FieldRow label="Student" value={selectedRun.studentHandle ?? "Shared job"} />
          <FieldRow label="Actor" value={selectedRun.actor} />
          <FieldRow label="Beneficiary" value={selectedRun.beneficiary ?? "None"} />
          <FieldRow label="Attempt" value={selectedRun.attempt} />
          <FieldRow label="Sanitized" value={selectedRun.sanitized ? "Yes" : "No"} />
          {selectedRun.failureReason ? <FieldRow label="Failure" value={selectedRun.failureReason} /> : null}
        </Drawer>
        </div>
      ) : null}
      {resetOpen ? (
        <div className="ig-app owner-overlay">
        <Modal
          title="Reset demo data"
          onClose={() => { setResetOpen(false); setConfirmation(""); setResetError(null); }}
          footer={
            <>
              <button className="ig-btn" type="button" onClick={() => setResetOpen(false)}>Cancel</button>
              <button
                className="ig-primary"
                type="button"
                onClick={() => {
                  if (confirmation !== "RESET DEMO") {
                    setResetError("Type RESET DEMO to confirm.");
                    return;
                  }
                  actions.onReset?.(confirmation);
                  setResetOpen(false);
                  setConfirmation("");
                  toast("Demo reset requested");
                }}
              >
                Reset
              </button>
            </>
          }
        >
          <label className="ig-label">
            Type RESET DEMO
            <input className="ig-field" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </label>
          {resetError ? <p role="alert" className="ig-sub">{resetError}</p> : null}
        </Modal>
        </div>
      ) : null}
    </>
  );
}
