import assert from "node:assert/strict";
import { test } from "node:test";
import { editOwnerCode, ownerCodeError } from "../src/staff/ownerCode.ts";
import { verifyOwnerRoute } from "../scripts/verify-owner-route.mjs";
const fixture = "ABCD-EFGH-JKLM-NPQR";
test("the owner code shows uppercase characters and automatic groups as you type", () => {
  let code = "";
  for (const c of "abcdEfghjklmnpqr") {
    const { value, caret } = editOwnerCode(
      code,
      code + c,
      code.length + 1,
      "insertText",
    );
    assert.equal(caret, value.length);
    assert.ok(fixture.startsWith(value));
    code = value;
  }
  assert.equal(code, fixture);
  assert.equal(ownerCodeError(code), "");
});
test("pasting straight, spaced, hyphenated or typographic owner codes is equivalent", () => {
  for (const sample of [
    "abcdefghjklmnpqr",
    "  abcd efgh  jklm npqr ",
    "abcd–EFGH‑jklm—npqr",
    "abcd-efgh-jklm-npqr",
    "abcd\u200bEFGH\u2212jklm\tnpqr",
  ]) {
    assert.deepEqual(
      editOwnerCode("", sample, sample.length, "insertFromPaste"),
      { value: fixture, caret: 19 },
    );
  }
});
test("backspace, forward delete and corrections in the middle keep the caret at the edit", () => {
  assert.deepEqual(
    editOwnerCode("ABCD-EFGH", "ABCDEFGH", 4, "deleteContentBackward"),
    { value: "ABCE-FGH", caret: 3 },
  );
  assert.deepEqual(
    editOwnerCode("ABCD-EFGH", "ABCDEFGH", 4, "deleteContentForward"),
    { value: "ABCD-FGH", caret: 4 },
  );
  assert.deepEqual(editOwnerCode("ABCD-zFGH", "ABCD-eFGH", 6, "insertText"), {
    value: "ABCD-EFGH",
    caret: 6,
  });
  assert.deepEqual(
    editOwnerCode("ABCD-EFGH", "ABC-EFGH", 3, "deleteContentBackward"),
    { value: "ABCE-FGH", caret: 3 },
  );
  assert.deepEqual(editOwnerCode("ABCD", "ABCD-", 5, "insertText"), {
    value: "ABCD",
    caret: 4,
  });
  assert.deepEqual(editOwnerCode("ABCD", "", 0, "deleteByCut"), {
    value: "",
    caret: 0,
  });
});
test("keep incorrect input editable and do not truncate a longer pasted credential into a valid code", () => {
  for (const sample of [
    fixture + "S",
    fixture.slice(1),
    fixture.replace("A", "O"),
    fixture.replace("A", "I"),
    fixture.replace("A", "0"),
    fixture.replace("A", "1"),
    fixture.replace("B", "!"),
    "",
  ]) {
    assert.ok(
      ownerCodeError(
        editOwnerCode("", sample, sample.length, "insertFromPaste").value,
      ),
    );
  }
});
test("a configured verifier alone cannot pass a release check when the production handler is missing", async () => {
  const target = "kindred-shark-107";
  const preflight = {
    "Access-Control-Allow-Origin": "https://continua.sh",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
  await assert.rejects(
    verifyOwnerRoute(target, async () => new Response(null, { status: 404 })),
    /preflight/,
  );
  await assert.rejects(
    verifyOwnerRoute(target, async () => new Response(null, { status: 204 })),
    /preflight/,
  );
  await assert.rejects(
    verifyOwnerRoute(
      target,
      async (_, init) =>
        new Response(null, {
          status: init.method === "OPTIONS" ? 204 : 404,
          headers: preflight,
        }),
    ),
    /readiness/,
  );
  await assert.rejects(
    verifyOwnerRoute(
      target,
      async (_, init) =>
        new Response(null, {
          status: init.method === "OPTIONS" ? 204 : 200,
          headers: preflight,
        }),
    ),
    /readiness/,
  );
  await assert.rejects(
    verifyOwnerRoute("unknown", () => assert.fail()),
    /Unknown/,
  );
});
