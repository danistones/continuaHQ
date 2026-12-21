import assert from "node:assert/strict";
import { test } from "node:test";
import { verificationEmail } from "../emails/verification-code.mjs";

test("Clerk can fill a single copyable code for students and staff", () => {
  const { subject, body, markup } = verificationEmail;
  assert.equal(subject, "{{otp_code}} is your Continua verification code");
  for (const source of [body, markup]) {
    assert.equal(source.match(/{{otp_code}}/g)?.length, 1);
    assert.match(source, />{{otp_code}}<\/span>/);
    assert.match(source, /{{#if requested_at}}[^{}]*{{requested_at}}/);
    assert.match(source, /{{#if requested_from}}[^{}]*{{requested_from}}/);
    assert.match(source, /Keep this code private/);
    assert.match(source, /safely ignore this email/);
    assert.doesNotMatch(source, /<script|<form|href=|student|staff|{{{/i);
  }
  assert.match(body, /{{> copyright}}/);
});

test("Verification artwork uses the same static assets as onboarding", () => {
  for (const source of [verificationEmail.body, verificationEmail.markup]) {
    assert.deepEqual([...source.matchAll(/src="([^"]+)"/g)].map((m) => m[1]), [
      "https://continua.sh/email/continua.png",
      "https://continua.sh/email/campus.jpg",
    ]);
  }
});
