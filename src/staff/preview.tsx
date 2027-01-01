import { ProviderCleanup } from "./ProviderCleanup";
import { AdminAnalytics } from "../sessions/Analytics";
import { Accounts } from "./Accounts";
import { adminTab, adminHash } from "./adminRoute";
import { previewAccounts } from "./previewAccounts";
import { useSessionPreview } from "../sessions/preview";
import {
  covers,
  scopeOf,
  initialEntries,
  syntheticDirectory,
} from "./previewDirectory";
import type { AccessRow } from "../../convex/staffIdentity";
import { holdsSeat } from "../../convex/cohorts";
import { statusLabel, type Applicant } from "../../convex/poolModel";
import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState } from "react";
import "../app.css";
import { Button } from "../ui";

import { summarize } from "../../convex/metricSummary";
import type { Reports } from "./Overview";
import { Workspace } from "./Workspace";
import { ApplicantReview } from "./ApplicantReview";
import {
  exampleProfile,
  exampleSave,
  type ExampleReview,
} from "../demo/reviewFixture";
import { samplePaper } from "../demo/papers";
import { Principles } from "../Principles";
import type { Board } from "./model";
import { seed, programs as nursing, sampleRows, demoCommands } from "./fixture";

async function previewHealth() {
  const asOf = Date.now();
  return { asOf, checkedAt: asOf - 120000, lastPassedAt: asOf - 120000 };
}
const programs = [
  ...nursing,
  { value: "dental", label: "Dental Hygiene" },
  { value: "demo-adn", label: "Generic ADN" },
].map((p) => ({ ...p, ...scopeOf(p.value) }));
const storage = "continua.owner.preview.auton.v1";
function fresh() {
  return programs.map((p, i): Board => {
    if (i < 2) {
      const board = seed(i);
      board.events = [
        "Updated the Fall 2027 application window",
        "Published scoring rules",
        "Updated staff access",
        "Created the Spring 2027 cohort",
      ].map((action, j) => ({
        id: ("sample-event-" + j) as Board["events"][number]["id"],
        action,
        actor: "owner",
        member: j === 2 ? board.members[0].id : null,
        at: Date.now() - [2, 18, 37, 98][j] * 3600000,
      }));
      return board;
    }
    return {
      ...seed(1),
      name: p.label,
      programId: p.value as Board["programId"],
      cohorts: [],
      members: [],
      rules: {
        gradeScale: seed(1).rules.gradeScale,
        criteria: [],
        published: [],
        library: [],
        requirements: [],
        revision: 0,
        updatedAt: null,
      },
    };
  });
}
function init(): Board[] {
  try {
    const value = sessionStorage.getItem(storage);
    if (value) return JSON.parse(value);
  } catch {}
  return fresh();
}
// Isolated offline preview. No production API or account data.
function sampleReports(): Reports {
  let rate: Parameters<typeof summarize>[1] | undefined;
  return {
    async save(next) {
      rate = next;
    },
    async load(days) {
      const kinds = [
        "school",
        "teas",
        "school",
        "supplemental",
        "syllabus",
      ] as const;
      const usage = summarize(
        Array.from({ length: (days || 120) * 4 }, (_, i) => ({
          student: "sample-" + String((i % 29) + 1).padStart(3, "0"),
          process: kinds[i % 5],
          pages: 1 + (i % 6),
          credits: 2 + (i % 8),
          duration: 500 + (i % 21) * 180,
          failed: i % 17 === 0,
          cleanupFailed: i % 41 === 0,
        })),
        rate ?? { unit: "page", usd: 0.01 },
        !rate,
      );
      return {
        days,
        asOf: Date.now(),
        usage,
        students: {
          total: 142,
          completed: 86,
          joined: days || 142,
          finished: days ? Math.round(days * 0.7) : 86,
          steps: [
            { step: "personal-information", count: 8 },
            { step: "colleges", count: 6 },
            { step: "pathways", count: 12 },
            { step: "documents", count: 25 },
            { step: "review", count: 5 },
          ],
        },
      };
    },
  };
}
function Preview() {
  const [currentTab, rememberPreview] = useState<string>(() =>
    adminTab(location.hash),
  );
  const [review, updateReview] = useState<ExampleReview>();
  const profile = useMemo(() => exampleProfile(false, review), [review]);
  const [reports, resetReports] = useState(sampleReports);
  const [rows, setRows] = useState<Applicant[]>(() => {
    try {
      return (
        JSON.parse(sessionStorage.getItem(storage + ".rows") ?? "null") ??
        sampleRows
      );
    } catch {
      return sampleRows;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(storage + ".rows", JSON.stringify(rows));
    } catch {}
  }, [rows]);
  const [boards, setBoards] = useState(init),
    [program, switchTo] = useState(0),
    [viewer, view] = useState<string | undefined>(() =>
      document.body.dataset.staff
        ? initialEntries(boards)[0]?.email
        : undefined,
    ),
    [entries, setEntries] = useState<AccessRow[]>(() => {
      try {
        const existing = sessionStorage.getItem(storage + ".directory");
        if (existing) return JSON.parse(existing);
      } catch {}
      return initialEntries(boards);
    }),
    [version, bump] = useState(0);
  const [principles, show] = useState(
    location.hash === "#principles" ||
      (location.pathname === "/principles" && !location.hash),
  );
  useEffect(() => {
    const update = () => {
      show(location.hash === "#principles");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(storage, JSON.stringify(boards));
      sessionStorage.setItem(storage + ".directory", JSON.stringify(entries));
    } catch {}
  }, [boards, entries]);
  const d = boards[program];
  const info = useSessionPreview(
    d,
    programs[program].school,
    boards.filter(
      (_, i) =>
        programs[i].institutionId === programs[program].institutionId &&
        programs[i].department === programs[program].department,
    ),
    programs[program].department,
  );
  const accountCall = useMemo(() => previewAccounts(entries), [entries]);
  if (principles) return <Principles preview />;
  if (info.screen) return info.screen;
  const person = entries.find(
    (m) => m.email === viewer && covers(m, d.programId) && m.state === "active",
  );
  const permitted = (id: string) =>
    !person ||
    entries.some(
      (m) => m.email === viewer && m.state === "active" && covers(m, id),
    );
  const data: Board = {
    ...d,
    rules:
      person && person.role !== "program_director"
        ? {
            ...d.rules,
            criteria: d.activeRules?.criteria ?? d.rules.published,
            requirements:
              d.activeRules?.requirements ??
              fresh()[program].rules.requirements,
            library: [],
            revision: d.activeRevision ?? 0,
            updatedAt: null,
          }
        : d.rules,
    me: person ? (person.id as Board["me"]) : "owner",
    members: entries
      .filter(
        (m) => covers(m, d.programId) && ["active", "paused"].includes(m.state),
      )
      .map((m) => ({
        id: m.id as Board["members"][number]["id"],
        name: m.name,
        role: m.role,
      })),
  };
  const save = (next: Board) =>
    setBoards(boards.map((b, i) => (i === program ? next : b)));
  const directory = syntheticDirectory(
    boards,
    entries,
    (rows, id, action) => {
      setEntries(rows);
      setBoards(
        boards.map((b) =>
          b.programId !== id
            ? b
            : {
                ...b,
                events: [
                  {
                    id: ("admin-" +
                      Date.now()) as Board["events"][number]["id"],
                    at: Date.now(),
                    actor: "owner" as const,
                    member: null,
                    action,
                  },
                  ...b.events,
                ].slice(0, 60),
              },
        ),
      );
    },
    (r) => {
      switchTo(boards.findIndex((b) => b.programId === r.programId));
      view(r.email);
      window.scrollTo(0, 0);
    },
  );
  const commands = demoCommands(
    person ? { ...d, members: data.members, me: data.me } : data,
    save,
  );
  if (person) delete commands.confirmRules;
  return (
    <Workspace
      key={version + "-" + (viewer ?? "owner")}
      startTab={
        person
          ? undefined
          : document.body.dataset.sessions && location.hash !== "#brand-kit"
            ? "Info sessions"
            : adminTab(location.hash)
      }
      rememberTab={
        person || document.body.dataset.sessions ? undefined : rememberPreview
      }
      pdfHealth={person ? undefined : previewHealth}
      providerCleanup={
        person
          ? undefined
          : (receipt) => (
              <ProviderCleanup call={accountCall} receipt={receipt} />
            )
      }
      accounts={
        person
          ? undefined
          : (openCleanup) => (
              <Accounts
                openCleanup={openCleanup}
                key={version}
                call={accountCall}
                canListTesters
                readOnly
              />
            )
      }
      outcomeReport={
        person?.role === "program_director" ||
        person?.role === "program_co_director" ? (
          <div className="sw-panel" key={program}>
            <AdminAnalytics load={info.actions.analytics} refresh={0} />
          </div>
        ) : undefined
      }
      sessions={person ? undefined : info.actions}
      reports={person ? undefined : reports}
      directory={person ? undefined : directory}
      ownerName="Dani Stones"
      data={data}
      applicant={(r) =>
        r.id === sampleRows[0].id ? (
          <ApplicantReview
            data={{
              ...profile,
              access: person?.role === "counselor" ? "counselor" : "shared",
              canEdit: person?.role !== "counselor",
              personal:
                person?.role === "counselor" && profile.personal
                  ? {
                      name: profile.personal.name,
                      continuaId: profile.personal.continuaId,
                    }
                  : profile.personal,
              files:
                person?.role === "counselor"
                  ? profile.files.map((f) => ({ ...f, available: false }))
                  : profile.files,
            }}
            load={samplePaper}
            save={async (selection) =>
              updateReview(exampleSave(profile, selection, person))
            }
          />
        ) : (
          <section className="sw-guide">
            This sample contains only a summary. Open Amelia Brooks for the full
            academic record.
          </section>
        )
      }
      commands={commands}
      school={programs[program].school}
      programs={programs
        .map((p, i) => ({
          ...p,
          cohorts: boards[i].cohorts.map((c) => c.settings.name),
          templates: [...boards[i].rules.criteria, ...boards[i].rules.library],
        }))
        .filter((p) => permitted(p.value))}
      choose={(v) => switchTo(programs.findIndex((p) => p.value === v))}
      preview
      rows={
        person &&
        programs[program].institutionId === "lbcc" &&
        programs[program].department === "Nursing"
          ? rows
              .filter((r) => !r.programId || permitted(r.programId))
              .map((r) =>
                r.id === sampleRows[0].id ? { ...r, score: profile.points } : r,
              )
          : []
      }
      previewStatus={{
        cohorts: boards.flatMap((b) =>
          b.cohorts.map((c) => ({ ...c, programId: b.programId })),
        ),
        update: (row, status) => {
          setRows(
            rows.map((r) =>
              r.id === row.id
                ? {
                    ...r,
                    status,
                  }
                : r,
            ),
          );
          setBoards(
            boards.map((b) =>
              b.programId !== row.programId
                ? b
                : {
                    ...b,
                    cohorts: b.cohorts.map((c) =>
                      c.settings.name !== row.cohort
                        ? c
                        : {
                            ...c,
                            held:
                              c.held +
                              Number(holdsSeat(status)) -
                              Number(holdsSeat(row.status)),
                          },
                    ),
                    events: [
                      {
                        id: ("status-" +
                          Date.now()) as Board["events"][number]["id"],
                        actor: data.me,
                        member: null,
                        at: Date.now(),
                        action: row.name + " · " + statusLabel(status),
                      },
                      ...b.events,
                    ].slice(0, 60),
                  },
            ),
          );
        },
      }}
      tools={
        <>
          {!person && import.meta.env.VITE_ADMIN_COMPARE && (
            <a
              className="text-sm font-medium hover:underline"
              href={
                (import.meta.env.VITE_ADMIN_COMPARE === "before"
                  ? "./index.html"
                  : "./before.html") + adminHash(currentTab)
              }
            >
              {import.meta.env.VITE_ADMIN_COMPARE === "before"
                ? "View redesign"
                : "View original"}
            </a>
          )}
          {person && info.actions.previewRoster && (
            <Button
              size="sm"
              variant="ghost"
              onClick={info.actions.previewRoster}
            >
              Attendance roster
            </Button>
          )}
          {person && !document.body.dataset.staff && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                history.replaceState(null, "", "#staff");
                rememberPreview("Staff");
                view(undefined);
              }}
            >
              Back to admin
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              history.replaceState(
                null,
                "",
                document.body.dataset.staff ? "#staff" : "#overview",
              );
              rememberPreview("Overview");
              const reset = fresh();
              info.reset();
              resetReports(sampleReports());
              setBoards(reset);
              setEntries(initialEntries(reset));
              setRows(sampleRows);
              updateReview(undefined);
              switchTo(0);
              view(
                document.body.dataset.staff
                  ? initialEntries(reset)[0]?.email
                  : undefined,
              );
              bump(version + 1);
            }}
          >
            Reset preview
          </Button>
        </>
      }
    />
  );
}
createRoot(document.getElementById("root")!).render(<Preview />);
