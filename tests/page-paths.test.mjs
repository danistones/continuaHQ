import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
