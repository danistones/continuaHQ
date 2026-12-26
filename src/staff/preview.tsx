import {
  covers,
  scopeOf,
  initialEntries,
  syntheticDirectory,
} from "./previewDirectory";
import type { AccessRow } from "../../convex/staffIdentity";
import { holdsSeat } from "../../convex/cohorts";
import type { Applicant } from "../../convex/poolModel";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import "../app.css";
import { Button } from "../ui";

import { Workspace } from "./Workspace";
import { Principles } from "../Principles";
import type { Board } from "./model";
import { seed, programs as nursing, sampleRows, demoCommands } from "./fixture";

const programs = [
  ...nursing,
  { value: "dental", label: "Dental Hygiene" },
  { value: "demo-adn", label: "Generic ADN" },
].map((p) => ({ ...p, ...scopeOf(p.value) }));
const storage = "continua.owner.preview.v3";
function fresh() {
  return programs.map((p, i): Board => {
    if (i < 2) return seed(i);
    return {
      ...seed(1),
      name: p.label,
      programId: p.value as Board["programId"],
      cohorts: [],
      members: [],
      rules: {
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
function Preview() {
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
    [viewer, view] = useState<string>(),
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
  if (principles) return <Principles preview />;
  const d = boards[program];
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
      directory={person ? undefined : directory}
      ownerName="Dani Stones"
      data={data}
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
          ? rows.filter((r) => !r.programId || permitted(r.programId))
          : []
      }
      previewStatus={{
        cohorts: boards.flatMap((b) =>
          b.cohorts.map((c) => ({ ...c, programId: b.programId })),
        ),
        update: (row, status, request) => {
          setRows(
            rows.map((r) =>
              r.id === row.id
                ? {
                    ...r,
                    status,
                    request:
                      status === "Needs information"
                        ? request.trim()
                        : undefined,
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
                        action: row.name + " · " + status,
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
          {person && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                history.replaceState(null, "", "#staff");
                view(undefined);
              }}
            >
              Back to owner
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              history.replaceState(null, "", "#staff");
              const reset = fresh();
              setBoards(reset);
              setEntries(initialEntries(reset));
              setRows(sampleRows);
              switchTo(0);
              view(undefined);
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
