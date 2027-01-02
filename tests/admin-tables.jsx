// Exercise the production components with offline, synthetic records.
import { summarize } from "../convex/metricSummary";
import { Workspace } from "../src/staff/Workspace";
import { seed, programs, demoCommands } from "../src/staff/fixture";
import {
  initialEntries,
  syntheticDirectory,
  scopeOf,
} from "../src/staff/previewDirectory";
import { useSessionPreview } from "../src/sessions/preview";
import { ExportHistory } from "../src/sessions/ExportHistory";
import { ParticipantList } from "../src/sessions/CollegeRoster";

const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const rect = (el) => el.getBoundingClientRect();
const center = (box) => box.top + box.height / 2;
const problems = new Set();
function expect(ok, label) {
  if (!ok) problems.add(label);
}
function aligned(a, b, label, tolerance = 1) {
  expect(
    Math.abs(a - b) <= tolerance,
    label + " (" + Math.round(a - b) + "px)",
  );
}
function fits(el, label) {
  const { width, left, right } = rect(el);
  expect(
    width > 0 &&
      left >= -1 &&
      right <= innerWidth + 1 &&
      el.scrollWidth <= el.clientWidth + 1,
    label + " overflow",
  );
}
// Range measures actual first-line ink boxes, even in a multi-line cell.
function line(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    const box = range.getClientRects()[0];
    if (box?.width) return center(box);
  }
  throw Error("No visible text in " + el.tagName + " " + el.className);
}
function checkTable(table) {
  const label = table.getAttribute("aria-label");
  const headers = [...table.tHead.rows[0].cells];
  const rows = [...table.tBodies[0].rows];
  expect(rows.length, label + " empty");
  fits(table, label);
  fits(table.parentElement, label + " panel");
  const tabular = getComputedStyle(rows[0]).display === "table-row";
  if (innerWidth >= 1200) expect(tabular, label + " missing desktop columns");
  if (tabular)
    headers.forEach((h) => fits(h, label + " heading " + h.textContent));
  for (const row of rows) {
    expect(row.cells.length === headers.length, label + " missing column");
    const first = line(row.cells[0]);
    [...row.cells].forEach((cell, i) => {
      const h = headers[i];
      const name = label + " / " + h.textContent;
      if (!cell.textContent.trim()) {
        expect(!!cell.querySelector(".oa-actions"), name + " empty cell");
        return;
      }
      fits(cell, name);
      if (tabular) {
        const cs = getComputedStyle(cell),
          hs = getComputedStyle(h);
        const align = (style) =>
          style.textAlign.replace("start", "left").replace("end", "right");
        expect(align(cs) === align(hs), name + " alignment");
        for (const edge of ["Left", "Right"]) {
          aligned(
            rect(cell)[edge.toLowerCase()],
            rect(h)[edge.toLowerCase()],
            name + " column",
          );
          aligned(
            parseFloat(cs["padding" + edge]),
            parseFloat(hs["padding" + edge]),
            name + " inset",
          );
        }
        aligned(line(cell), first, name + " first line", 2);
        const action = cell.querySelector(".oa-actions button");
        if (action)
          aligned(
            rect(action).right,
            rect(h).right - parseFloat(hs.paddingRight),
            "Staff action edge",
          );
        const code = cell.querySelector(".ov-code code");
        if (code)
          aligned(
            rect(code).left,
            rect(h).left + parseFloat(hs.paddingLeft),
            "Student code edge",
          );
      } else {
        expect(
          rect(cell).top >= rect(row).top - 1 &&
            rect(cell).bottom <= rect(row).bottom + 1,
          name + " outside row",
        );
        if (i && !cell.querySelector(".oa-actions")) {
          const before = getComputedStyle(cell, "::before");
          expect(
            cell.dataset.label &&
              before.display !== "none" &&
              !["none", "normal"].includes(before.content),
            name + " missing mobile label",
          );
        }
        for (const prev of [...row.cells].slice(0, i)) {
          const a = rect(prev),
            b = rect(cell);
          expect(
            a.right <= b.left + 1 || a.bottom <= b.top + 1,
            name + " overlap",
          );
        }
      }
    });
  }
}

export async function checkAccountRows(until) {
  for (const row of all(".oa-account-result")) {
    const action = row.querySelector("button");
    if (action && rect(action).left > rect(row.querySelector("h2")).right)
      aligned(
        rect(action).top,
        rect(row.firstElementChild).top,
        "Account action",
      );
  }
  find(".oa-account-result > button").click();
  await until(() => find(".oa-account-counts"), "Missing linked records");
  const counts = all(".oa-account-counts dd");
  expect(counts.length === 5, "Missing account count");
  for (const count of counts) {
    fits(count.parentElement, "Account count");
    const first = rect(counts[0]);
    if (rect(count.parentElement).left === rect(counts[0].parentElement).left)
      aligned(rect(count).right, first.right, "Account count edge");
    else aligned(rect(count).top, first.top, "Account count baseline");
  }
  const receipt = find(".oa-receipt");
  const [id, status, details] = receipt.children;
  if (rect(status).left > rect(id).left)
    aligned(line(id), line(status), "Deletion status", 2);
  if (rect(details).left > rect(id).left)
    aligned(line(id), line(details), "Deletion details", 2);
}

const boards = [seed(0), seed(1)];
const data = { ...boards[0], me: "owner" };
const entries = initialEntries(boards);
entries[0].email = "a.long.staff.email.for.layout.testing@college.example";
const directory = syntheticDirectory(
  boards,
  entries,
  () => {},
  () => {},
);
delete directory.preview;
const reports = {
  load: async (days) => ({
    days,
    asOf: Date.now(),
    students: {
      total: 23,
      joined: 5,
      finished: 2,
      completed: 8,
      steps: [{ step: "documents", count: 15 }],
    },
    usage: summarize(
      ["school", "teas", "supplemental"].map((process, i) => ({
        student: "demo0000000" + i,
        process,
        pages: 3,
        credits: 4,
        duration: 600,
        failed: i === 0,
        cleanupFailed: i === 1,
      })),
      { unit: "page", usd: 0.01 },
    ),
  }),
};

function Admin({ tab, history }) {
  const { actions } = useSessionPreview(
    boards[0],
    "Long Beach City College",
    boards,
    "Nursing",
  );
  return (
    <>
      <Workspace
        key={tab}
        startTab={tab}
        preview
        data={data}
        commands={demoCommands(data, () => {})}
        directory={directory}
        accounts={<span />}
        providerCleanup={() => null}
        school="Sample"
        rows={[]}
        programs={programs.map((p) => ({ ...p, ...scopeOf(p.value) }))}
        reports={reports}
        sessions={actions}
      />
      {history && (
        <ExportHistory
          key={history}
          row={
            history === "single"
              ? { id: "example--9", startsAt: Date.now() }
              : undefined
          }
          load={actions.exportHistory}
          close={() => {}}
        />
      )}
    </>
  );
}

async function checkSidebar(until, portal) {
  const side = find(".sw-side");
  const divider = find(".sw-resize");
  const toggle = find(".sw-brand button");
  const mark = find(".sw-wordmark .continua-mark");
  const name = find(".sw-wordmark strong");
  const body = find(".sw-body");
  expect(!find(".sw-brand > span"), portal + " duplicate role badge");
  const picker = find(".admin-mobile-nav");
  const active = find(".sw-side [aria-current=page]");
  const groups = all(".sw-side nav > div").map((group) =>
    [...group.children].map((child) => child.textContent).join("|"),
  );
  const expected =
    portal === "Admin"
      ? [
          "Workspace|Overview|Accounts|Staff|Provider cleanup",
          "Programs|Program rules|Cohorts|Info sessions|Brand kit",
        ]
      : ["Admissions|Applicant pool|Program rules|Cohorts|Session outcomes"];
  expect(groups.join() === expected.join(), portal + " sections");
  expect(
    !side.textContent.includes("Our principles"),
    portal + " retired link",
  );
  if (innerWidth <= 1030) {
    fits(picker, portal + " picker");
    expect(
      !rect(toggle).width && !rect(divider).width && !rect(active).width,
      portal + " hidden controls",
    );
    return;
  }
  expect(!rect(picker).width, portal + " duplicate section picker");
  const storeKey = "continua.sidebar.preview." + portal;
  let saved;
  try {
    saved = localStorage.getItem(storeKey);
  } catch {
    /* storage can be disabled */
  }
  const icons = all(".sw-side nav button svg");
  const positions = icons.map(rect);
  async function size(px) {
    await until(
      () => rect(side).width === px,
      portal + " expected width " + px,
    );
    aligned(
      rect(side).right,
      rect(find(".sw-body")).left,
      portal + " sidebar edge",
    );
    expect(
      divider.getAttribute("aria-valuenow") === String(px),
      portal + " announced width",
    );
    expect(
      active.getAttribute("aria-current") === "page",
      portal + " active page lost",
    );
    fits(find(".sw-brand"), portal + " brand");
    fits(toggle, portal + " sidebar action");
    aligned(
      rect(toggle).right,
      rect(side).right - 14,
      portal + " toggle inset",
    );
    aligned(
      center(rect(toggle)),
      center(rect(find(".sw-brand"))),
      portal + " toggle height",
    );
    expect(
      toggle.getAttribute("aria-expanded") === String(px !== 64),
      portal + " toggle state",
    );
    icons.forEach((icon, i) => {
      aligned(
        rect(icon).left,
        positions[i].left,
        portal + " icon shifted horizontally",
      );
      aligned(
        rect(icon).top,
        positions[i].top,
        portal + " icon shifted vertically",
      );
    });
    aligned(
      rect(mark).left + rect(mark).width / 2,
      rect(side).left + 32,
      portal + " stationary mark",
    );
    aligned(
      rect(body).right,
      rect(find(".sw-shell")).right,
      portal + " workspace edge",
    );
    const compact = px === 64;
    expect(
      getComputedStyle(mark).opacity === "1" &&
        getComputedStyle(name).opacity === (compact ? "0" : "1") &&
        getComputedStyle(toggle.querySelector("svg")).opacity ===
          (compact ? "0" : "1"),
      portal + " wordmark and toggle visibility",
    );
    if (compact) {
      expect(
        document
          .elementFromPoint(rect(mark).left + 13, center(rect(mark)))
          ?.closest("button") === toggle,
        portal + " mark expands sidebar",
      );
    } else {
      expect(
        rect(toggle).left - rect(name).right >= 32,
        portal + " wordmark clearance",
      );
      fits(find(".sw-wordmark"), portal + " wordmark");
      for (const label of all(".sw-side nav button span")) {
        fits(label, portal + " " + label.textContent);
        expect(
          getComputedStyle(label).opacity === "1",
          portal + " faded label",
        );
      }
    }
  }
  const key = (key) =>
    divider.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  const reset = () =>
    divider.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  try {
    reset();
    await size(240);
    const before = rect(find(".sw-body")).width;
    // Synthetic pointer events have no active device for native capture.
    const pointer = (type, x) =>
      divider.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 17,
          isPrimary: true,
          clientX: x,
          bubbles: true,
        }),
      );
    divider.setPointerCapture = () => {};
    try {
      pointer("pointerdown", 240);
      await until(() => side.dataset.resizing, portal + " drag started");
      // Include both sides of the compact threshold, then reverse the drag.
      for (const x of [268, 220, 182, 142, 138, 94, 64, 146, 225]) {
        pointer("pointermove", x);
        aligned(
          rect(divider).left + rect(divider).width / 2,
          x,
          portal + " divider follows pointer",
        );
        aligned(rect(side).right, x, portal + " live sidebar width");
        aligned(rect(body).left, x, portal + " attached workspace");
        aligned(
          rect(body).right,
          rect(find(".sw-shell")).right,
          portal + " fixed right edge",
        );
        aligned(rect(mark).left + 13, 32, portal + " fixed mark");
        expect(
          getComputedStyle(divider).backgroundImage === "none",
          portal + " detached blue guide",
        );
        if (x < 180)
          expect(
            getComputedStyle(name).opacity === "0",
            portal + " title overlaps toggle",
          );
      }
      key("Escape");
      await until(() => !side.dataset.resizing, portal + " drag canceled");
      pointer("pointerup", 225);
      await size(240);
      pointer("pointerdown", 240);
      pointer("pointermove", 265);
      pointer("pointerup", 265);
      await size(265);
      pointer("pointerdown", 265);
      pointer("pointermove", 112);
      pointer("pointerup", 112);
      await size(64);
      toggle.click();
      await size(265);
      pointer("pointerdown", 265);
      pointer("pointermove", 284);
      pointer("pointercancel", 284);
      await size(265);
      reset();
      await size(240);
    } finally {
      delete divider.setPointerCapture;
    }
    toggle.click();
    await size(64);
    aligned(
      rect(find(".sw-body")).width - before,
      176,
      portal + " gained space",
    );
    for (const item of all(".sw-side nav button")) {
      expect(
        item.getAttribute("aria-label") === item.textContent &&
          item.getAttribute("aria-description") &&
          getComputedStyle(item.querySelector("span")).opacity === "0",
        portal + " icon label",
      );
      aligned(
        rect(item.querySelector("svg")).left +
          rect(item.querySelector("svg")).width / 2,
        rect(side).left + 32,
        portal + " icon center",
      );
    }
    // The scrolling nav clips any focus outline painted outside the button.
    active.focus({ preventScroll: true, focusVisible: true });
    const focus = getComputedStyle(active);
    const stroke = parseFloat(focus.outlineWidth);
    expect(
      active.matches(":focus-visible") &&
        stroke >= 2 &&
        parseFloat(focus.outlineOffset) <= -stroke,
      portal + " clipped keyboard focus",
    );
    await until(
      () =>
        document.body.innerText.includes(
          active.getAttribute("aria-description"),
        ),
      portal + " missing page explanation",
    );
    active.blur();
    toggle.click();
    await size(240);
    key("ArrowLeft");
    await size(230);
    key("End");
    await size(300);
    key("Home");
    await size(64);
    key("Enter");
    await size(300);
    key("Home");
    await size(64);
    key("ArrowRight");
    await size(216);
    for (const item of all(".sw-side nav button")) {
      fits(item, portal + " narrow navigation");
      expect(
        rect(item.querySelector("span")).height < 25,
        portal + " navigation label wrapped",
      );
    }
    if (saved !== undefined)
      expect(
        JSON.parse(localStorage.getItem(storeKey))?.width === 216,
        portal + " saved preference",
      );
    reset();
    await size(240);
  } finally {
    if (saved === null) localStorage.removeItem(storeKey);
    else if (saved !== undefined) localStorage.setItem(storeKey, saved);
  }
}

export async function checkAdminTables(root, until) {
  const ready = async (selector) =>
    until(() => find(selector), "Missing " + selector);
  async function visit(tab, selector, history) {
    root.render(<Admin tab={tab} history={history} />);
    await ready(selector);
    await document.fonts.ready;
  }
  await visit("Staff", ".oa-directory tbody tr");
  await checkSidebar(until, "Admin");
  checkTable(find(".oa-directory table"));
  for (const el of all(
    ".oa-directory .ap-controls,.oa-actions button,.oa-directory .ap-pages",
  ))
    fits(el, "Staff controls");
  await visit("Overview", ".ov-cost tbody tr");
  checkTable(find(".ov-cost table"));
  all(".ov-controls [role=radio]")
    .find((el) => el.textContent === "By student")
    .click();
  await ready(".ov-code");
  checkTable(find(".ov-cost table"));
  for (const el of all(".ov-controls,.ov-alert,.ov-steps,.ov-reader"))
    fits(el, el.className);
  find('.ov-alert[data-issue="failed"] button').click();
  await ready(".ov-affected summary");
  const count = find(".ov-issue-line span:last-child");
  for (const el of all(".ov-affected summary b,.ov-issue-line button + span"))
    aligned(rect(count).right, rect(el).right, "Alert totals");
  await visit("Program rules", ".ap-criteria button");
  for (const el of all(".ap-rules,.ap-criteria button,.ap-fields"))
    fits(el, el.className || "Rule");
  const points = all(".ap-criteria button b");
  expect(points.length > 1, "Missing program rule values");
  for (const value of points) {
    aligned(rect(value).right, rect(points[0]).right, "Rule points column");
    aligned(line(value), line(value.parentElement), "Rule points baseline", 2);
  }
  await visit("Cohorts", ".pc-metrics");
  for (const el of all(".pc-metrics,.pc-title,.pc-metrics > div"))
    fits(el, "Cohorts");
  for (const metrics of all(".pc-metrics")) {
    const values = [...metrics.querySelectorAll("dd")];
    for (const value of values) {
      const heading = value.previousElementSibling;
      aligned(rect(value).left, rect(heading).left, "Cohort heading");
      if (rect(value).left > rect(values[0]).left)
        aligned(line(value), line(values[0]), "Cohort values", 2);
    }
  }
  await visit("Info sessions", ".is-expander");
  const view = find(".is-views");
  const actions = find(".is-admin .sw-head .ml-auto button");
  fits(view.parentElement, "Session toolbar");
  fits(actions, "Session menu");
  for (const control of view.querySelectorAll("button")) {
    fits(control, "Session view label");
    expect(
      control.scrollHeight <= control.clientHeight + 1,
      "Clipped session view",
    );
  }
  aligned(center(rect(view)), center(rect(actions)), "Session toolbar", 2);
  for (const row of all(".is-row")) {
    fits(row, "Session row");
    const tools = row.querySelector(".is-row-tools");
    fits(tools, "Session actions");
    if (rect(tools).top < rect(row.querySelector(".is-row-meta")).bottom) {
      aligned(
        center(rect(tools.querySelector("button"))),
        line(row.querySelector("b")),
        "Session actions",
        2,
      );
    }
    const icon = row.querySelector(".is-expander svg");
    if (icon)
      aligned(
        center(rect(icon)),
        line(row.querySelector("b")),
        "Session expander",
        2,
      );
    const count = row.querySelector(".is-row-count strong");
    if (count)
      aligned(line(row.querySelector("b")), line(count), "Session count", 3);
  }
  find(".is-expander").click();
  await ready(".is-roster table tbody tr");
  checkTable(find(".is-roster table"));
  for (const history of ["all", "single"]) {
    const columns = history === "all" ? 5 : 4;
    await visit(
      "Info sessions",
      ".is-log tbody tr td:last-child:nth-child(" + columns + ")",
      history,
    );
    checkTable(find(".is-log table"));
  }
  await visit("Info sessions", ".is-views");
  all(".is-views [role=radio]")
    .find((el) => el.textContent === "Analytics")
    .click();
  await ready(".sa-sessions summary");
  find(".sa-sessions").open = true;
  expect(all(".sa-table").length === 2, "Both analytics tables");
  all(".sa-table").forEach(checkTable);
  const meeting = {
    id: "demo",
    schoolCode: "demo",
    name: "Example session",
    startsAt: Date.now(),
    endsAt: Date.now() + 3600000,
  };
  const people = ["QR", "Manual"].map((source) => ({
    firstName: "Alex",
    lastName: "Example",
    email: "a.long.sample.participant@college.example",
    phone: "555-0100",
    pathway: "Generic ADN",
    cohort: "Fall 2027",
    at: Date.now(),
    source,
  }));
  root.render(
    <main className="cr-page">
      <div className="cr-main">
        <ParticipantList
          meeting={meeting}
          data={{ session: meeting, people }}
        />
      </div>
    </main>,
  );
  await ready(".cr-scroll tbody tr");
  checkTable(find(".cr-scroll table"));
  root.render(
    <Workspace
      preview
      data={boards[0]}
      rows={[]}
      school="Sample"
      programs={programs}
      outcomeReport={<span />}
      commands={demoCommands(boards[0], () => {})}
    />,
  );
  await ready('.sw-shell[data-portal="staff"]');
  await checkSidebar(until, "Staff");
  if (problems.size) throw Error([...problems].join(", "));
}
