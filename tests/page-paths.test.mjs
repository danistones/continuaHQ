import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { isPage, isRetiredQueue } from "../src/pagePaths.ts";

test("known pages remain valid, unknown app routes do not open the demo or the account portal", () => {
  for (const path of [
    "/",
    "/demo",
    "/principles",
    "/admin",
    "/info-session",
    "/check-in",
    "/staff",
    "/sign-up",
    "/student/points",
    "/student/onboarding/personal-information",
    "/student/record",
    "/student/onboarding/review/",
  ])
    assert.ok(isPage(path), path);
  for (const path of [
    "/admin/rules",
    "/check-in/missing",
    "/staff/missing",
    "/student/other",
    "/student/onboarding/other",
    "/sign-in/missing",
    "/points",
    "/missing",
  ])
    assert.ok(!isPage(path), path);
  assert.ok(isPage("/points", true));
  assert.ok(isPage("/onboarding/pathways", true));
  assert.ok(!isPage("/onboarding/other", true));
  const rules = JSON.parse(
    readFileSync(new URL("../vercel.json", import.meta.url)),
  ).rewrites;
  for (const path of [
    "/adn",
    "/v2",
    "/map",
    "/demo",
    "/student",
    "/admin",
    "/info-session",
    "/check-in",
  ])
    assert.ok(rules.some((r) => r.source === path));
  assert.ok(
    !rules.some(
      (r) => r.destination === "/index.html" && r.source.includes(":path*"),
    ),
  );
});

test("retired public queue bookmarks include applicant links and leave other navigation alone", () => {
  for (const hash of [
    "#/staff/queue",
    "#staff/queue/",
    "#/staff/queue/ADN-1042",
    "#/staff/queue?stage=review",
  ])
    assert.ok(isRetiredQueue(hash), hash);
  for (const hash of [
    "",
    "#queue",
    "#staff",
    "#/student/gallery",
    "#/staff/tasks",
    "#/school/settings",
    "#/staff/queueing",
  ])
    assert.equal(isRetiredQueue(hash), false, hash);
});

test("both sides of a sign-in redirect paint the same loader before React mounts", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const entry = (url) => {
    const attributes = new Map();
    runInNewContext(script, {
      location: new URL(url, "https://continua.sh"),
      document: {
        documentElement: {
          setAttribute: (key, value) => attributes.set(key, value),
          style: { setProperty: (key, value) => attributes.set(key, value) },
        },
      },
      Date: { now: () => 1900 },
    });
    return attributes;
  };
  const signIn = entry("/sign-in");
  assert.ok(signIn.has("data-session-entry"));
  assert.match(signIn.get("--session-phase"), /^-\d+ms$/);
  for (const path of [
    "/sign-up",
    "/student",
    "/staff",
    "/student/onboarding/review",
    "https://student.continua.sh/",
    "https://student.continua.sh/home",
    "https://student.continua.sh/onboarding/documents",
    "https://staff.continua.sh/",
  ])
    assert.deepEqual(entry(path), signIn, path);
  for (const path of ["/", "/demo", "/#/student", "/principles", "/staffing"])
    assert.equal(entry(path).size, 0, path);
});
