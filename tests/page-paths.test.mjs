import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { isPage, isRetiredQueue } from "../src/pagePaths.ts";
import { portals, primary } from "../src/portalRoutes.ts";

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

test("a missing page has one usable first paint, even without JavaScript", () => {
  const html = readFileSync(new URL("../404.html", import.meta.url), "utf8");
  assert.equal(html.match(/<main\b/g)?.length, 1);
  assert.match(html, /<link rel="stylesheet" href="\/src\/notFound.css"/);
  assert.match(html, /<h1>[\s\S]*404[\s\S]*<\/h1>/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(html, /<script|session-loader|access-frame/);
  for (const href of ["/", "/sign-in", primary, ...Object.values(portals)]) {
    assert.ok(html.includes('href="' + href + '"'), href);
  }
  const fallback = readFileSync(
    new URL("../src/notFound.ts", import.meta.url),
    "utf8",
  );
  assert.match(fallback, /import html from "\.\.\/404\.html\?raw"/);
  assert.doesNotMatch(fallback, /createRoot|AccessFrame/);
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
  assert.match(
    html,
    /<script src="\/session-entry.js"><\/script>[\s\S]*<div id="root">/,
  );
  assert.match(html, /<continua-grid>/);
  const script = readFileSync(
    new URL("../public/session-entry.js", import.meta.url),
    "utf8",
  );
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
      matchMedia: () => ({ matches: false }),
      HTMLElement: class {},
      customElements: { define: (name) => assert.equal(name, "continua-grid") },
    });
    return attributes;
  };
  const signIn = entry("/sign-in");
  assert.ok(signIn.has("data-session-entry"));

  for (const path of [
    "/sign-up",
    "/demo",
    "/#/student",
    "/programs/lbcc/adn/",
    "/programs/lbcc/lvn-rn",
    "/student",
    "/staff",
    "/info-session#poster",
    "/check-in#attendance",
    "/admin#info-sessions",
    "/student/onboarding/review",
    "https://student.continua.sh/",
    "https://student.continua.sh/home",
    "https://student.continua.sh/onboarding/documents",
    "https://staff.continua.sh/",
  ])
    assert.deepEqual(entry(path), signIn, path);
  for (const path of ["/", "/principles", "/staffing"])
    assert.equal(entry(path).size, 0, path);
});

test("the poster and check-in stay behind the shared grid until ready", () => {
  for (const path of [
    "display",
    "CheckIn",
    "Admin",
    "Analytics",
    "Conversion",
    "Tools",
    "CollegeRoster",
  ]) {
    const source = readFileSync(
      new URL("../src/sessions/" + path + ".tsx", import.meta.url),
      "utf8",
    );
    assert.doesNotMatch(source, /\bSkeleton\b/);
    if (["display", "CheckIn"].includes(path)) {
      assert.match(source, /return <SessionPending \/>/);
      assert.doesNotMatch(source, /<Frame>/);
    } else assert.match(source, /<GridPending label=/);
  }
});

test("the grid animation stops in hidden panels and honors changes to reduced motion", () => {
  const script = readFileSync(
    new URL("../public/session-entry.js", import.meta.url),
    "utf8",
  );
  let Grid,
    intersect,
    onMotion,
    onVisibility,
    paints = 0,
    timers = 0;
  const observer = class {
    constructor(callback) {
      intersect = callback;
    }
    observe() {}
    disconnect() {}
  };
  const motion = {
    matches: true,
    addEventListener(name, cb) {
      onMotion = cb;
    },
    removeEventListener() {},
  };
  const document = {
    hidden: false,
    addEventListener(name, cb) {
      onVisibility = cb;
    },
    removeEventListener() {},
    createElement() {
      return {
        setAttribute() {},
        getContext() {
          return {
            clearRect() {
              paints++;
            },
            fillRect() {},
          };
        },
      };
    },
  };
  runInNewContext(script, {
    document,
    location: new URL("https://continua.sh/"),
    matchMedia: () => motion,
    customElements: {
      define(name, ctor) {
        Grid = ctor;
      },
    },
    HTMLElement: class {
      replaceChildren() {}
    },
    IntersectionObserver: observer,
    setInterval() {
      timers++;
      return true;
    },
    clearInterval(id) {
      if (id) timers--;
    },
  });
  const element = new Grid();
  element.connectedCallback();
  intersect([{ isIntersecting: true }]);
  assert.ok(paints > 0);
  assert.equal(timers, 0);
  motion.matches = false;
  onMotion();
  assert.equal(timers, 1);
  document.hidden = true;
  onVisibility();
  assert.equal(timers, 0);
  document.hidden = false;
  onVisibility();
  assert.equal(timers, 1);
  intersect([{ isIntersecting: false }]);
  assert.equal(timers, 0);
  intersect([{ isIntersecting: true }]);
  element.disconnectedCallback();
  assert.equal(timers, 0);
});

test("portal and guide documents all mount the shared grid before their entry bundle", () => {
  for (const path of [
    "index.html",
    "programs/lbcc/adn/index.html",
    "programs/lbcc/lvn-rn/index.html",
  ]) {
    const html = readFileSync(new URL("../" + path, import.meta.url), "utf8");
    assert.match(html, /href="\/session-entry.css"/);
    assert.match(
      html,
      /src="\/session-entry.js"[\s\S]*id="root"><\/div>\s*<div id="session-loader">[\s\S]*<continua-grid>[\s\S]*type="module"/,
    );
    assert.equal(html.match(/<continua-grid>/g).length, 1);
  }
});

test("the student, program, staff and demo screens use a single loading component", () => {
  for (const path of [
    "src/main.tsx",
    "src/onboarding/StudentPortal.tsx",
    "src/record/StudentRecord.tsx",
    "src/onboarding/flow/local.js",
    "src/onboarding/flow/StudentRecord.js",
    "program-review/LiveGuide.tsx",
    "program-review/BridgeGuide.tsx",
    "src/staff/OwnerPortal.tsx",
    "src/auth/StaffInvitation.tsx",
    "src/sessions/StaffAttendance.tsx",
  ]) {
    const source = readFileSync(new URL("../" + path, import.meta.url), "utf8");
    assert.match(source, /SessionPending/, path);
    assert.doesNotMatch(
      source,
      /\bSkeleton\b|fallback: [a-z]\.jsx\([A-Z]\w*, \{ rows:/,
      path,
    );
  }
});
