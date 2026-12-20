import { ClerkAPIResponseError } from "@clerk/react/errors";
import test from "node:test";
import assert from "node:assert/strict";
import { clerkEmail } from "../src/auth/clerkEmail.ts";
import { digits, problem } from "../src/auth/emailCode.ts";

const ok = { error: null };
const emailAddress = "example@example.test";

function transaction() {
  const events = [];
  const complete = async ({ navigate }) => {
    await navigate({ session: {}, decorateUrl: (url) => url });
    return ok;
  };
  const signIn = {
    status: "needs_first_factor",
    emailCode: {
      async sendCode(options) {
        events.push(["send", options]);
        return ok;
      },
      async verifyCode({ code }) {
        if (code !== "123456")
          return { error: { code: "form_code_incorrect" } };
        signIn.status = "complete";
        return ok;
      },
    },
    finalize: complete,
  };
  const signUp = {
    status: "missing_requirements",
    async create(options) {
      events.push(["create", options]);
      return ok;
    },
    verifications: {
      async sendEmailCode() {
        events.push(["prepare"]);
        return ok;
      },
      async verifyEmailCode() {
        signUp.status = "complete";
        return ok;
      },
    },
    finalize: complete,
  };
  return {
    events,
    signUp,
    signIn,
    make: (mode) =>
      clerkEmail(mode, signIn, signUp, (path) => events.push(["finish", path])),
  };
}

test("public registration marks its source and resends without creating a second signup", async () => {
  const { events, make } = transaction();
  const client = make("sign-up");
  await client.send(emailAddress);
  await client.resend();
  assert.deepEqual(events, [
    [
      "create",
      {
        emailAddress,
        unsafeMetadata: { registrationSource: "continua-student" },
      },
    ],
    ["prepare"],
    ["prepare"],
  ]);
  await client.verify("123456");
  assert.deepEqual(events.at(-1), ["finish", "/student"]);
});

test("sign-in sends email only, rejects a wrong code, and routes once after verification", async () => {
  const { events, make } = transaction();
  const client = make("sign-in");
  await client.send(emailAddress);
  await client.resend();
  await assert.rejects(client.verify("111111"), {
    code: "form_code_incorrect",
  });
  assert.deepEqual(events, [
    ["send", { emailAddress }],
    ["send", undefined],
  ]);
  await client.verify("123456");
  assert.deepEqual(events.at(-1), ["finish", "/student"]);
});

test("failed requests, incomplete verification and pending session tasks cannot finish the flow", async () => {
  const { events, signUp, make } = transaction();
  const client = make("sign-up");
  signUp.create = async () => ({ error: { code: "too_many_requests" } });
  await assert.rejects(client.send(emailAddress), {
    code: "too_many_requests",
  });
  signUp.verifications.verifyEmailCode = async () => ok;
  await assert.rejects(client.verify("123456"), { code: "additional_step" });
  signUp.status = "complete";
  signUp.finalize = async ({ navigate }) =>
    navigate({ session: { currentTask: {} } });
  await assert.rejects(client.verify("123456"), { code: "additional_step" });
  assert.deepEqual(events, []);
});

test("codes preserve leading zeroes and errors never print provider details", () => {
  assert.equal(digits("00 0-234"), "000234");
  assert.equal(digits("123456789"), "123456");
  assert.equal(digits("x"), "");
  assert.match(problem({ code: "verification_expired" }, "verify"), /new one/);
  assert.match(problem({ code: "form_code_incorrect" }, "verify"), /match/);
  assert.doesNotMatch(
    problem(new Error("private provider details"), "send"),
    /private provider/,
  );
});

test("Clerk API failures show the field error and never expose internal error text", async () => {
  const { make, signIn } = transaction();
  const error = new ClerkAPIResponseError("private details", {
    status: 422,
    data: [{ code: "form_code_incorrect", message: "private details" }],
  });
  signIn.emailCode.verifyCode = async () => ({ error });
  await assert.rejects(make("sign-in").verify("000001"), (err) => {
    assert.match(problem(err, "verify"), /didn’t match/);
    assert.doesNotMatch(problem(err, "verify"), /private details/);
    return true;
  });
});
