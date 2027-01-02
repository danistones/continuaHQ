import test from "node:test";
import assert from "node:assert/strict";
import { evidenceFixture } from "./evidenceFixture.mjs";
import { documentSections } from "../convex/reviewModel.ts";
import { api } from "../convex/_generated/api.js";
import { mergeFeedback, mergeComparison } from "../src/record/mergeFeedback.ts";
const note = "Checked the grade legend";
const area = { page: 1, left: 0.2, top: 0.1, width: 0.5, height: 0.12 };
const transcript = (d) =>
  d.files.find((f) => f.label === "Long Beach City College");
const sections = (d) =>
  Object.fromEntries(
    documentSections(d).map((r) => [
      r.key,
      [...r.files].map((i) => d.files[i].label),
    ]),
  );
async function totals(f, expected) {
  const profile = await f.review(),
    [mine] = await f.student();
  const row = (await f.pool(f.staff)).find((r) => r.id === f.target.row);
  assert.equal(profile.points.documented, expected);
  assert.equal(mine.points.documented, expected);
  assert.equal(row.score.documented, expected);
  assert.equal(mine.points.projected, row.score.projected);
  const display = mergeFeedback(
    { ...profile.points, documented: -1 },
    mine,
    mine.digest,
  );
  assert.equal(display.documented, expected);
  const base = {
    possible: profile.points.maximum,
    results: profile.points.rows.map(({ key }) => ({
      row: { key },
      points: -1,
      summary: "Before",
    })),
  };
  const comparison = mergeComparison(base, mine, mine.digest);
  assert.equal(comparison.subtotal, expected);
  assert.equal(
    comparison.results.reduce((total, r) => total + (r.points ?? 0), 0),
    expected,
  );
  assert.equal(mergeComparison(base, mine, "another release"), base);
  assert.equal(
    mergeFeedback({ ...profile.points, documented: -1 }, mine, "other")
      .documented,
    -1,
  );
}
test("the same selected attempts drive the staff course filters, document counts and program scores", async (t) => {
  const f = await evidenceFixture(t),
    d = await f.review();
  const support = sections(d);
  assert.deepEqual(
    d.selection.science.map((i) => d.courses[i].code),
    ["ANATOMY 1", "PHYSIOLOGY 1"],
  );
  assert.deepEqual(support["points-science"], ["Long Beach City College"]);
  assert.deepEqual(support["points-degree"], ["Harbor College"]);
  assert.deepEqual(support["points-courses"], []);
  assert.deepEqual(support["points-veteran"], []);
  assert.deepEqual(support["points-teas"], ["ATI TEAS report"]);
  assert.equal(d.files.filter((f) => f.type === "Transcript").length, 3);
  await totals(f, 62);
  const edited = {
    ...d.selection,
    relevant: d.selection.relevant.filter(
      (i) => d.courses[i].code !== "BIOLOGY 2",
    ),
  };
  await f.select(d, edited);
  await totals(f, 65);
  const saved = await f.review();
  assert.equal(saved.history[0].removed.length, 1);
  assert.equal((await f.student())[0].gpas[1].value, 3.5);
  assert.deepEqual((await f.profile()).draft.sciencePicks, f.picks);
  await assert.rejects(
    f.event(d, { action: "approve", key: transcript(d).key }),
    /changed/,
  );
  await f.select(saved, { ...edited, science: [] });
  assert.deepEqual(sections(await f.review())["points-science"], []);
  await totals(f, 45);
});
test("notes are private and stable, preliminary decisions are reversible, stale versions and unauthorized actors fail", async (t) => {
  const f = await evidenceFixture(t),
    d = await f.review(),
    { key } = transcript(d);
  const event = { key, action: "comment", area, message: note };
  assert.ok(transcript(d).canDownload);
  assert.equal(
    Buffer.from(await f.pdf(key))
      .subarray(0, 4)
      .toString(),
    "%PDF",
  );
  for (const a of [
    { ...area, page: 2 },
    { ...area, top: -0.01 },
    { ...area, width: 1 },
    { ...area, height: 0 },
    { ...area, page: 1.1 },
  ]) {
    await assert.rejects(f.event(d, { ...event, area: a }));
  }
  await assert.rejects(f.event(d, { key, action: "decline", message: "  " }));
  await assert.rejects(f.event(d, event, f.clients[0]));
  await assert.rejects(f.event(d, event, f.first));
  await assert.rejects(f.event(d, { ...event, key: "mismatched" }));
  await f.event(d, event);
  const again = await f.review();
  assert.equal((await f.student())[0].reviewedAt, undefined);
  assert.deepEqual(transcript(again).notes[0].area, area);
  assert.equal(again.history[0].document.message, note);
  assert.ok(!JSON.stringify(await f.review(f.clients[0])).includes(note));
  assert.ok(!JSON.stringify(await f.student()).includes(note));
  await totals(f, 62);
  await f.event(again, {
    key,
    action: "decline",
    message: "Please provide a final transcript.",
  });
  await totals(f, 35);
  assert.equal(
    (await f.student())[0].documents[0].feedback,
    "Please provide a final transcript.",
  );
  await f.event(await f.review(), { key, action: "clear" });
  await totals(f, 62);
  await f.event(await f.review(), { key, action: "approve" });
  await totals(f, 62);
  for (let i = 0; i < 13; i++)
    await f.event(await f.review(), {
      key,
      action: "comment",
      message: "Follow-up " + i,
    });
  const recent = await f.review();
  assert.equal(transcript(recent).notes.length, 14);
  assert.equal(transcript(recent).decision.action, "approve");
  await f.db.run(async (ctx) => {
    const { file } = await ctx.db.get(f.fileId);
    await ctx.db.patch(f.fileId, {
      file: { ...file, uploadedAt: file.uploadedAt + 100 },
    });
  });
  const replaced = await f.review();
  assert.equal(transcript(replaced).notes.length, 0);
  assert.equal(transcript(replaced).decision, undefined);
  assert.equal(replaced.unresolvedScience, 2);
  assert.deepEqual(replaced.selection.science, []);
  await assert.rejects(f.event(recent, event));
  await assert.rejects(f.pdf(key));
  assert.equal((await f.student())[0].documents.length, 0);
});
test("a stale or skipped pick never silently matches the first course with a similar name", async (t) => {
  const f = await evidenceFixture(t);
  const [one, two] = f.picks;
  await f.db.run((ctx) =>
    ctx.db.patch(f.id, {
      sciencePicks: [
        { ...one, source: undefined },
        { ...two, release: "old" },
      ],
    }),
  );
  assert.deepEqual((await f.review()).selection.science, []);
  await f.db.run((ctx) => ctx.db.patch(f.id, { sciencePicks: [one, two] }));
  const d = await f.review();
  const { key } = transcript(d);
  await f.db.run(async (ctx) => {
    const grant = await ctx.db.query("recordShares").first();
    await ctx.db.patch(grant._id, { recordNotice: undefined, pdfKeys: [] });
  });
  await assert.rejects(f.event(d, { key, action: "approve" }));
  assert.equal(transcript(await f.review()).available, false);
  assert.deepEqual(await f.second.query(api.applicantReview.mine, {}), []);
});
test("onboarding saves survive reload and selecting an unrelated course never verifies science credit", async (t) => {
  const f = await evidenceFixture(t);
  async function save(sciencePicks) {
    const { revision, draft } = await f.profile();
    return f.first.mutation(api.onboarding.save, {
      revision,
      draft: { ...draft, sciencePicks },
      intent: "edit",
    });
  }
  const [one, two] = f.picks;
  await save([two]);
  assert.deepEqual((await f.profile()).draft.sciencePicks, [two]);
  const onePick = await f.review();
  assert.deepEqual(
    onePick.selection.science.map((i) => onePick.courses[i].code),
    ["PHYSIOLOGY 1"],
  );
  await assert.rejects(save([two, two]));
  await save([{ ...one, source: { ...one.source, index: 3 } }]);
  const pending = await f.review();
  assert.equal(
    pending.points.rows.find((x) => x.key === "points-science").scored,
    false,
  );
  await save(f.picks);
  await totals(f, 62);
});
test("an unselected award transcript cannot substitute for a declined one, and declining TEAS removes the exam score", async (t) => {
  const f = await evidenceFixture(t);
  await f.db.run(async (ctx) => {
    const transcripts = await ctx.db.query("transcripts").collect();
    const selected = transcripts.find((d) => d.school === "Harbor College");
    const other = transcripts.find((d) => d.school === "Valley College");
    const file = other.file;
    file.reading.record.awards = selected.file.reading.record.awards;
    await ctx.db.patch(other._id, { file });
  });
  const profile = await f.review();
  assert.deepEqual(sections(profile)["points-degree"], ["Harbor College"]);
  await totals(f, 62);
  const decline = async (label) => {
    const d = await f.review();
    await f.event(d, {
      key: d.files.find((x) => x.label === label).key,
      action: "decline",
      message: "Please replace the file.",
    });
  };
  await decline("Harbor College");
  await totals(f, 57);
  await decline("ATI TEAS report");
  assert.equal((await f.review()).exam, null);
  await totals(f, 27);
});
