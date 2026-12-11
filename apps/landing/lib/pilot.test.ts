import assert from "node:assert/strict";
import test from "node:test";
import { validatePilot } from "./pilot.ts";

const valid = {
  name: "Jordan Lee",
  email: "jordan.lee@northharbor.edu",
  institution: "North Harbor College",
  role: "Nursing program director",
  needs: "A walkthrough of the exception queue.",
};

test("accepts a complete institutional inquiry", () => {
  assert.deepEqual(validatePilot(valid), { ok: true });
});

test("accepts an empty optional note", () => {
  assert.deepEqual(validatePilot({ ...valid, needs: "   " }), { ok: true });
});

test("rejects missing fields and a free-form role", () => {
  const result = validatePilot({
    name: "A",
    email: "not-an-email",
    institution: "",
    role: "Student applicant",
    needs: "x".repeat(501),
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.errors.name, "Enter your name (2–80 characters).");
    assert.equal(result.errors.email, "Enter a valid work email.");
    assert.equal(result.errors.institution, "Enter your college or district.");
    assert.equal(result.errors.role, "Choose a role.");
    assert.equal(result.errors.needs, "Keep the note to 500 characters.");
  }
});

test("rejects a non-object body", () => {
  const result = validatePilot("hello");
  assert.equal(result.ok, false);
});
