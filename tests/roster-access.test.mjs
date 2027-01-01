import { test } from "node:test";
import assert from "node:assert/strict";
import { freshRoster } from "../src/sessions/rosterAccess.ts";
import { downloadAttendance } from "../src/sessions/workbook.ts";

test("a staff export uses a new Clerk check and a fresh Convex roster on every click", async (t) => {
  const meeting = { id: "session", schoolCode: "college" };
  const base = "https://example.convex.cloud";
  let calls = 0,
    checks = 0;
  const getToken = async (options) => {
    assert.deepEqual(options, { template: "convex", skipCache: true });
    return "fixture-" + ++checks;
  };
  const read = () => freshRoster(base, getToken, "program", meeting);
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls++;
    assert.equal(url, base + "/api/mutation");
    assert.equal(init.headers.Authorization, "Bearer fixture-" + calls);
    const body = JSON.parse(init.body);
    assert.equal(body.path, "collegeAttendance:staffExport");
    assert.deepEqual(body.args, [
      { programId: "program", sessionId: "session" },
    ]);
    if (calls === 2)
      return Response.json({
        status: "error",
        errorMessage: "Program access required.",
      });
    if (calls === 4) throw Error("offline");
    return Response.json({
      status: "success",
      value: {
        session:
          calls === 1 ? meeting : { ...meeting, schoolCode: "unrelated" },
        people: [],
      },
    });
  });
  assert.deepEqual((await read()).session, meeting);
  await assert.rejects(read(), /Program access/);
  await assert.rejects(read(), /Roster access unavailable/);
  await assert.rejects(read(), /offline/);
  await assert.rejects(
    freshRoster(base, async () => null, "program", meeting),
    /sign-in required/,
  );
  assert.equal(checks, 4);
  assert.equal(calls, 4);
});

test("a roster that closes during workbook preparation cancels the file download", async (t) => {
  const controller = new AbortController();
  const data = {
    exportId: "example",
    session: {
      id: "session",
      schoolCode: "college",
      startsAt: Date.now(),
      date: "2027-01-12",
      name: "Example",
      school: "College",
      program: "Nursing",
      mode: "Online",
      place: "Online",
      endsAt: Date.now() + 1000,
    },
    people: [],
  };
  const original = globalThis.document;
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  globalThis.document = { createElement: () => ({}) };
  const create = t.mock.method(URL, "createObjectURL");
  const result = downloadAttendance(
    data,
    () => assert.fail("Canceled export"),
    controller.signal,
  );
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(create.mock.callCount(), 0);
});
