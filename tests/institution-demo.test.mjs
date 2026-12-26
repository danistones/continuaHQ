import test from "node:test";
import assert from "node:assert/strict";
import {
  caseId,
  changeStatus,
  comparisonFor,
  estimateFor,
  fresh,
  replaceBoard,
  requestText,
  sendLetter,
  visibleRows,
} from "../src/demo/scenario.ts";
import { demoCommands } from "../src/staff/fixture.ts";
const move = (s, status, reason = "") =>
  changeStatus(s, caseId, status, reason);
const submit = () => changeStatus(fresh(), caseId, "Submitted", "", "Student");
const review = () => move(submit(), "In review");
const request = () => move(review(), "Needs information", requestText);
const reviewed = () => move(sendLetter(request()), "Reviewed");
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
    [sendLetter(request()), 63],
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
test("A request preserves the submission, blocks unrelated attachments and records staff activity separately", () => {
  const submitted = submit();
  assert.equal(submitted.boards[0].events.length, 0);
  assert.throws(() => move(fresh(), "Accepted"), /Invalid/);
  assert.throws(() => move(submitted, "Needs information"), /missing item/);
  assert.throws(
    () => sendLetter(move(review(), "Needs information", "Check a lab")),
    /No open/,
  );
  const s = request();
  const returned = sendLetter(s);
  assert.equal(returned.rows[0].status, "In review");
  assert.equal(returned.rows[0].submittedAt, s.rows[0].submittedAt);
  assert.equal(returned.rows[0].request, undefined);
  assert.equal(returned.boards[0].events.length, 2);
  assert.equal(s.letter, false);
  assert.throws(() => sendLetter(returned), /No open/);
});
test("Seat offers count once and respect capacity and program boundaries", () => {
  const s = reviewed();
  const held = (x) => x.boards[0].cohorts[0].held;
  const offer = move(s, "Accepted");
  assert.equal(held(offer), held(s) + 1);
  assert.equal(held(move(offer, "Seat confirmed")), held(offer));
  assert.equal(held(move(offer, "Offer declined")), held(s));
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
