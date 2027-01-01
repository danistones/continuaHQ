// Runs only in the offline test build. Never unlock or send traffic to a portal.
import { createRoot } from "react-dom/client";
import "../src/app.css";
import { Workspace } from "../src/staff/Workspace";
import { ProviderCleanup } from "../src/staff/ProviderCleanup";
import { Accounts } from "../src/staff/Accounts";
import { previewAccounts } from "../src/staff/previewAccounts";
import { checkAdminTables, checkAccountRows } from "./admin-tables";
import { seed } from "../src/staff/fixture";

function assert(value, label) {
  if (!value) throw Error(label);
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 25));
async function until(test, label, limit = 80) {
  for (let i = 0; i < limit; i++) {
    if (test()) return;
    await tick();
  }
  throw Error(label);
}

// Run the app in each viewport's own document so portalled dialogs, fonts
// and responsive hooks all use the same width as the tables.
const widths = [
  1440, 1200, 1100, 1031, 1030, 900, 821, 791, 790, 768, 720, 540, 480, 390,
  320,
];
const bundle = document.currentScript.textContent;
async function checkFrame(width) {
  const frame = document.createElement("iframe");
  frame.width = width;
  frame.height = 1200;
  frame.title = "Admin at " + width + "px";
  frame.dataset.adminCheck = "true";
  document.body.append(frame);
  const doc = frame.contentDocument;
  for (const style of document.querySelectorAll("style"))
    doc.head.append(style.cloneNode(true));
  const noMotion = doc.createElement("style");
  noMotion.textContent =
    "*,*::before,*::after {transition:none!important;animation:none!important}";
  doc.head.append(noMotion);
  const script = doc.createElement("script");
  script.textContent = bundle;
  doc.body.append(script);
  const status = doc.documentElement.dataset;
  await until(() => status.done, "Admin checks timed out", 280);
  frame.remove();
  if (status.error) throw Error(status.error);
}

async function check(width) {
  const doc = document;
  const find = (selector) => doc.querySelector(selector);
  const host = doc.createElement("div");
  doc.body.append(host);
  const sample = previewAccounts([]);
  let closed = false;
  let refreshMode = "normal";
  async function queue(op, args) {
    if (op !== "providerCleanup") throw Error("Unexpected provider operation");
    if (refreshMode === "failure") throw Error("Offline");
    const data = await sample(op, args);
    if (refreshMode === "empty") return { ...data, rows: [] };
    return args.cursor === null
      ? { ...data, rows: data.rows.slice(0, 8), next: "page2" }
      : { ...data, rows: data.rows.slice(8) };
  }
  async function call(op, args) {
    if (op === "recentDeletions")
      return [
        {
          receipt: "sample02",
          created: 1000,
          state: closed ? "closed" : "pending",
          clerkGone: closed,
          provider: closed ? "review" : "checking",
        },
      ];
    if (op === "previewDeletion")
      return { ...(await sample(op, args)), email: args.email };
    if (op !== "searchAccounts") throw Error("Unexpected account operation");
    const page = await sample(op, args);
    // Both testers share an address. Only the deleted ID may disappear.
    page.rows[1].email = page.rows[0].email;
    if (closed) page.rows.shift();
    else page.rows[0].status = "pending_deletion";
    return page;
  }
  let recovered = false;
  const at = Date.now();
  const pdfHealth = async () => ({
    asOf: at,
    checkedAt: at,
    lastPassedAt: recovered ? at : at - 900000,
    incident: {
      since: at - 600000,
      lastFailedAt: at - 300000,
      count: 2,
      failed: ["pdfJs"],
      recoveredAt: recovered ? at : undefined,
    },
  });
  const root = createRoot(host);
  root.render(
    <Workspace
      startTab="Accounts"
      pdfHealth={pdfHealth}
      preview
      data={{ ...seed(0), me: "owner" }}
      directory={{
        programs: [
          {
            id: "adn",
            name: "ADN",
            school: "Sample",
            institutionId: "school",
            department: "Nursing",
          },
        ],
        canSend: false,
        rows: [],
      }}
      school="Sample"
      rows={[]}
      programs={[]}
      accounts={(openCleanup) => (
        <Accounts
          call={call}
          openCleanup={openCleanup}
          canListTesters
          readOnly
        />
      )}
      providerCleanup={(receipt) => (
        <ProviderCleanup call={queue} receipt={receipt} />
      )}
    />,
  );
  await until(() => find(".oa-receipt"), "Missing deletion history");
  await doc.fonts.ready;
  const input = find("#oa-query");
  const field = input.parentElement;
  const button = find('form[role="search"] button');
  const style = (el) => doc.defaultView.getComputedStyle(el);
  const rect = (el) => el.getBoundingClientRect();
  await until(() => find('[data-health="Degraded"]'), "Missing PDF warning");
  find(".pdf-toggle").click();
  await until(
    () => find('.pdf-toggle[aria-expanded="true"]'),
    "PDF checks did not expand",
  );
  assert(
    doc.querySelectorAll('.pdf-detail li[data-failed="true"]').length === 1,
    "Incorrect failed check count",
  );
  for (const el of doc.querySelectorAll(
    ".pdf-health,.pdf-toggle,.pdf-detail,.pdf-detail li,.pdf-incident,.pdf-content",
  )) {
    assert(
      el.scrollWidth <= el.clientWidth + 1 && rect(el).right <= width + 1,
      "PDF status overflow",
    );
  }
  recovered = true;
  window.dispatchEvent(new Event("online"));
  await until(
    () => find('[data-health="Recovered"]'),
    "Recovery did not refresh",
  );
  assert(
    find('.pdf-toggle[aria-expanded="true"]') &&
      !find('.pdf-detail li[data-failed="true"]'),
    "Recovery lost details or retained active failures",
  );
  const metrics = [...doc.querySelectorAll(".pdf-incident dl > div")];
  assert(metrics.length === 3, "Missing PDF incident metrics");
  for (const metric of metrics) {
    const [heading, value] = metric.children;
    assert(
      Math.abs(rect(heading).left - rect(value).left) <= 1,
      "PDF metric inset",
    );
    if (rect(metric).top === rect(metrics[0]).top)
      assert(
        Math.abs(rect(value).top - rect(metrics[0].lastElementChild).top) <= 1,
        "PDF metric alignment",
      );
  }
  find(".pdf-toggle").click();
  await tick();
  const before = rect(field);
  const idle = style(field).borderColor;
  input.focus();
  assert(doc.activeElement === input, "Search did not receive focus");
  assert(
    style(field).borderColor !== idle && style(field).boxShadow !== "none",
    "Missing outer focus indicator",
  );
  assert(
    style(input).outlineStyle === "none" &&
      style(input).boxShadow === "none" &&
      style(input).borderWidth === "0px",
    "Double focus ring inside search",
  );
  const box = rect(field),
    action = rect(button);
  assert(
    box.x === before.x &&
      box.y === before.y &&
      box.width === before.width &&
      box.height === before.height,
    "Field moves on focus",
  );
  assert(
    box.left < rect(field.querySelector("svg")).left &&
      rect(field.querySelector("svg")).right <= rect(input).left,
    "Search icon overlaps text or border",
  );
  assert(
    rect(find(".oa-accounts")).width <= 540
      ? action.top >= box.bottom + 4
      : action.left >= box.right + 4 && Math.abs(action.top - box.top) < 1,
    "Search button alignment or spacing",
  );
  find('[role="switch"]').click();
  await until(
    () => doc.querySelectorAll(".oa-account-result").length === 2,
    "Missing testers",
  );
  assert(
    host.textContent.includes("Pending deletion"),
    "Missing pending status",
  );
  closed = true;
  find(".oa-request-head button").click();
  await until(
    () =>
      find(".oa-receipt").textContent.includes("Account deleted") &&
      doc.querySelectorAll(".oa-account-result").length === 1,
    "Stale tester or receipt",
  );
  assert(
    host.textContent.includes("Alex Rivera") &&
      !host.textContent.includes("Pending deletion") &&
      host.textContent.includes("1 tester") &&
      find(".oa-receipt").textContent.includes("Reducto"),
    "Wrong tester, count or cleanup message",
  );
  for (const item of doc.querySelectorAll(
    ".oa-accounts, .oa-account-lookup, .oa-account-result, .oa-request-head, .oa-receipt",
  )) {
    assert(
      item.scrollWidth <= item.clientWidth + 1 && rect(item).right <= width + 1,
      "Overflow in " + item.className,
    );
  }
  await checkAccountRows(until);
  find(".oa-open-cleanup").click();
  await until(() => find(".pcq summary"), "Missing provider cleanup queue");
  const queueSearch = find("#pcq-query");
  assert(
    queueSearch.value === "#sample02" &&
      find(".pcq-metrics strong").textContent === "12",
    "Unscoped cleanup queue",
  );
  queueSearch.focus();
  assert(
    style(queueSearch).boxShadow === "none" &&
      style(queueSearch).outlineStyle === "none" &&
      style(queueSearch.parentElement).boxShadow !== "none",
    "Provider search focus ring",
  );
  find(".pcq-metrics button:last-child").click();
  await until(
    () => doc.querySelectorAll(".pcq summary").length === 1,
    "Missing reference filter",
  );
  find(".pcq summary").click();
  await until(() => find(".pcq details[open]"), "Task does not expand");
  assert(
    find(".pcq-more").textContent.includes("no saved Reducto ID"),
    "Missing reference guidance",
  );
  for (const item of doc.querySelectorAll(
    ".pcq,.pcq-tools,.pcq-metrics,.pcq-row,.pcq-more,.pcq-footer",
  )) {
    assert(
      item.scrollWidth <= item.clientWidth + 1 && rect(item).right <= width + 1,
      "Overflow in " + item.className,
    );
  }
  find(".pcq-tools button:last-child[data-fu-button]").click();
  await until(
    () =>
      find(".pcq-metrics strong").textContent === "15" &&
      queueSearch.value === "",
    "Queue reset failed",
  );
  // Short and two-line cells must share the same first line. Check both
  // linked and unlinked tasks, including the narrowest desktop layout.
  const header = find(".pcq-head");
  const center = (el) => rect(el).top + rect(el).height / 2;
  const aligned = (a, b) => Math.abs(a - b) <= 1;
  for (const row of doc.querySelectorAll(".pcq summary")) {
    const title = row.querySelector(".pcq-identity strong");
    const badge = row.querySelector(".pcq-state > span");
    const firstLine = rect(title).top + parseFloat(style(title).lineHeight) / 2;
    assert(aligned(firstLine, center(badge)), "Task and status are misaligned");
    if (!rect(header).width) continue;
    const request = row.querySelector(".pcq-request > :first-child");
    const result = row.querySelector(".pcq-reason");
    const created = row.querySelector(".pcq-created");
    [title, request, badge, result, created].forEach((cell, i) => {
      const label = header.children[i];
      assert(
        aligned(rect(cell).left, rect(label).left),
        label.textContent + " column shifted",
      );
      const middle =
        cell === badge
          ? center(cell)
          : rect(cell).top + parseFloat(style(cell).lineHeight) / 2;
      assert(
        aligned(firstLine, middle),
        label.textContent + " baseline shifted",
      );
    });
    assert(
      aligned(firstLine, center(row.querySelector(".pcq-expand svg"))),
      "Expansion icon shifted",
    );
    const taskId = row.querySelector(".pcq-identity small");
    const accountStatus = row.querySelector(".pcq-request small");
    if (request !== accountStatus)
      assert(
        aligned(center(taskId), center(accountStatus)),
        "Secondary details shifted",
      );
  }
  find(".pcq-footer button:last-child").click();
  await until(
    () => doc.querySelectorAll(".pcq summary").length === 5,
    "Provider queue pagination failed",
  );
  refreshMode = "failure";
  find(".pcq-heading button").click();
  await until(() => find(".pcq [role=alert]"), "No refresh warning");
  assert(
    doc.querySelectorAll(".pcq summary").length === 5,
    "Failed refresh lost prior tasks",
  );
  refreshMode = "empty";
  find(".pcq-heading button").click();
  await until(
    () => find(".pcq-empty") && !find(".pcq [role=alert]"),
    "Stale tasks after confirmation",
  );
  assert(
    !find(".pcq summary") && find(".pcq-metrics strong").textContent === "0",
    "Empty queue miscount",
  );
  await checkAdminTables(root, until);
  root.unmount();
}

async function run() {
  const result = document.createElement("p");
  document.body.prepend(result);
  const errors = [];
  for (const width of widths) {
    try {
      await checkFrame(width);
    } catch (error) {
      errors.push(width + "px: " + error.message);
    }
  }
  if (errors.length) {
    result.textContent = errors.join(" | ");
    result.id = "accounts-failed";
    return;
  }
  result.textContent = "Admin passed at " + widths.join(", ") + "px";
  result.id = "accounts-passed";
}
if (window.frameElement?.dataset.adminCheck) {
  const status = document.documentElement.dataset;
  check(window.innerWidth)
    .catch((error) => {
      status.error = error.message || String(error);
    })
    .finally(() => {
      status.done = "true";
    });
} else void run();
