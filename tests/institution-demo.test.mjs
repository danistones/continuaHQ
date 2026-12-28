import test from "node:test";
import assert from "node:assert/strict";
import {
  caseId,
  changeStatus,
  comparisonFor,
  estimateFor,
  fresh,
  replaceBoard,
  attachLetter,
  acceptOffer,
  visibleRows,
} from "../src/demo/scenario.ts";
import { demoCommands } from "../src/staff/fixture.ts";
const move = (s, status) => changeStatus(s, caseId, status);
const submit = (s = fresh()) => changeStatus(s, caseId, "Submitted", "Student");
const review = () => move(submit(), "In review");
test("Guided student and staff totals follow the same evidence, with a separate projection", () => {
  const start = fresh();
  assert.equal(start.rows.length, 32);
  assert.equal(comparisonFor(false).matches.filter((m) => m.labOnly).length, 3);
  assert.equal(
    comparisonFor(false).matches.filter((m) => m.courseStatus === "met").length,
    5,
  );
  for (const [s, score] of [
    [start, 60],
    [{ ...start, correction: true }, 60],
    [submit(attachLetter(fresh())), 63],
  ]) {
    const { documented, projected, maximum } = estimateFor(s.letter);
    assert.deepEqual([documented, projected, maximum], [score, score + 1, 100]);
    assert.deepEqual(visibleRows(s)[0].score, {
      documented,
      projected,
      maximum,
    });
    const privateRow = visibleRows({ ...s, shared: false })[0];
    assert.equal(privateRow.score, null);
    assert.equal(privateRow.reason, "Private");
  }
});
test("the sample can attach a letter before signing and stays in review until a decision", () => {
  const submitted = submit(attachLetter(fresh()));
  assert.equal(submitted.letter, true);
  assert.equal(submitted.boards[0].events.length, 0);
  assert.throws(() => attachLetter(submitted), /before submission/);
  assert.throws(() => move(submitted, "Accepted"), /Invalid/);
  const working = move(submitted, "In review");
  for (const inactive of [
    "Needs information",
    "Reviewed",
    "Seat confirmed",
    "Session attended",
  ])
    assert.throws(() => move(working, inactive), /Invalid/);
  assert.equal(working.rows[0].status, "In review");
  assert.equal(working.boards[0].events.length, 1);
  for (const decision of ["Accepted", "Waitlisted", "Rejected"]) {
    const decided = move(working, decision);
    assert.equal(decided.rows[0].status, decision);
    assert.equal(decided.rows[0].submittedAt, submitted.rows[0].submittedAt);
  }
});
test("Seat offers count once and respect capacity and program boundaries", () => {
  const s = review();
  const held = (x) => x.boards[0].cohorts[0].held;
  const offer = move(s, "Accepted");
  assert.equal(held(offer), held(s) + 1);
  const accepted = acceptOffer(offer);
  assert.equal(held(accepted), held(offer));
  assert.equal(accepted.rows[0].status, "Accepted");
  assert.equal(accepted.rows[0].attendedOn, s.rows[0].attendedOn);
  assert.throws(() => move(offer, "Offer declined"));
  assert.equal(
    held(changeStatus(offer, caseId, "Offer declined", "Student")),
    held(s),
  );
  assert.deepEqual(offer.boards[1], s.boards[1]);
  assert.deepEqual(offer.boards[0].cohorts[1], s.boards[0].cohorts[1]);
  const c = s.boards[0].cohorts[0];
  c.held = c.settings.seats;
  assert.throws(() => move(s, "Accepted"), /All seats/);
  assert.equal(held(move(s, "Waitlisted")), held(s));
});
test("Staff rule confirmation is scoped to the synthetic program and leaves enrolled cohort rules intact", async () => {
  const start = fresh();
  let state = start;
  await demoCommands(start.boards[0], (board) => {
    state = replaceBoard(start, board);
  }).confirmRules(0);
  assert.equal(state.boards[0].activeRevision, 0);
  assert.equal(state.boards[1].activeRevision, null);
  assert.deepEqual(state.boards[0].cohorts, start.boards[0].cohorts);
  assert.deepEqual(visibleRows(state), visibleRows(fresh()));
  assert.equal(fresh().boards[0].activeRevision, null);
});
