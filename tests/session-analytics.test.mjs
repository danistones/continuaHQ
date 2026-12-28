import test from "node:test";
import assert from "node:assert/strict";
import { attendanceReport } from "../convex/sessionAnalytics.ts";
const visit = (student, session, date, program = "adn") => ({
  student,
  session,
  program,
  date,
  at: Date.parse(date + "T18:00:00Z"),
  title: "Program",
  start: "10:00",
});
const early = visit("a", "1", "2026-10-31"),
  late = visit("a", "2", "2026-12-28");
const app = {
  program: "adn",
  start: early.at + 5,
  submitted: early.at + 6,
  offered: early.at + 7,
  status: "Accepted",
  enrolled: early.at + 8,
};
const today = "2026-12-28";
test("unique people use earlier visits outside the date range, plus one credit per session, pathway and milestone", () => {
  const profiles = new Map([
    [
      "a",
      {
        began: early.at - 3,
        completed: early.at + 1,
        applications: [app, app],
      },
    ],
    ["b", { applications: [{ ...app, program: "elsewhere" }] }],
    ["c", { priorProgress: true, applications: [] }],
  ]);
  const rows = [
    late,
    early,
    late,
    visit("b", "2", today),
    visit("c", "3", "2026-11-29"),
    visit("unknown", "4", today),
    visit("b", "5", "2026-12-29"),
  ];
  const r = attendanceReport(rows, profiles, today, 30, ["2026-11-28", today]);
  assert.equal(r.attendances, 3);
  assert.equal(r.pending, 1);
  assert.equal(r.meetings.length, 2);
  assert.deepEqual([r.meetings[0].first, r.meetings[0].returning], [1, 1]);
  assert.deepEqual(r.all.all, {
    students: 3,
    began: 2,
    completed: 1,
    started: 1,
    submitted: 1,
    accepted: 1,
    enrolled: 1,
  });
  assert.equal(r.all.first.students, 2);
  assert.equal(r.all.returning.students, 1);
  assert.equal(r.since.all.began, 0);
  assert.equal(r.since.all.completed, 1);
  assert.equal(r.since.returning.enrolled, 1);
  assert.equal(attendanceReport(rows, profiles, today, 0).attendances, 4);
  assert.equal(attendanceReport(rows, profiles, today, 90).meetings.length, 3);
});
test("since first visit counts events individually in the credited pathway, including a draft submitted later", () => {
  const visits = [early, visit("a", "2", today, "lvn")];
  const results = attendanceReport(
    visits,
    new Map([
      [
        "a",
        {
          applications: [
            { ...app, program: "lvn" },
            {
              ...app,
              start: early.at - 5,
              offered: undefined,
              status: "Offer declined",
              enrolled: undefined,
            },
          ],
        },
      ],
    ]),
    today,
    0,
  );
  assert.equal(results.all.all.students, 1);
  assert.equal(results.all.all.enrolled, 1);
  assert.deepEqual(results.since.all, {
    students: 1,
    began: 0,
    completed: 0,
    started: 0,
    submitted: 1,
    accepted: 1,
    enrolled: 0,
  });
});
test("no verified visits, prefilled accounts, legacy offers and held seats do not imply enrollment", () => {
  for (const status of [
    "Offer declined",
    "Seat confirmed",
    "Session attended",
    "Accepted",
  ]) {
    const p = new Map([
      [
        "a",
        {
          applications: [
            { ...app, offered: undefined, status, enrolled: undefined },
          ],
        },
      ],
    ]);
    const none = attendanceReport([], p, today, 0);
    assert.equal(none.all.all.students, 0);
    const r = attendanceReport([late], p, today, 0);
    assert.equal(r.all.first.began, 0);
    assert.equal(r.all.first.accepted, 1);
    assert.equal(r.all.first.enrolled, 0);
    assert.equal(r.since.first.accepted, 0);
  }
});
