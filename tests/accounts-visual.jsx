// Runs only in the offline test build. Never unlock or send traffic to a portal.
import { createRoot } from "react-dom/client";
import "../src/app.css";
import { Workspace } from "../src/staff/Workspace";
import { Accounts } from "../src/staff/Accounts";
import { previewAccounts } from "../src/staff/previewAccounts";
import { seed } from "../src/staff/fixture";

function assert(value, label) {
  if (!value) throw Error(label);
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 25));
async function until(test, label) {
  for (let i = 0; i < 80; i++) {
    if (test()) return;
    await tick();
  }
  throw Error(label);
}

async function check(width) {
  // A real viewport per case exercises both media and container queries.
  const frame = document.createElement("iframe");
  frame.width = width;
  frame.height = 1200;
  frame.title = "Accounts at " + width + "px";
  document.body.append(frame);
  const doc = frame.contentDocument;
  for (const style of document.querySelectorAll("style"))
    doc.head.append(style.cloneNode(true));
  const noMotion = doc.createElement("style");
  noMotion.textContent =
    "*,*::before,*::after {transition:none!important;animation:none!important}";
  doc.head.append(noMotion);
  const find = (selector) => doc.querySelector(selector);
  const host = doc.createElement("div");
  doc.body.append(host);
  const sample = previewAccounts([]);
  let closed = false;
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
    if (op !== "searchAccounts") throw Error("Unexpected account operation");
    const page = await sample(op, args);
    // Both testers share an address. Only the deleted ID may disappear.
    page.rows[1].email = page.rows[0].email;
    if (closed) page.rows.shift();
    else page.rows[0].status = "pending_deletion";
    return page;
  }
  createRoot(host).render(
    <Workspace
      startTab="Accounts"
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
      accounts={<Accounts call={call} canListTesters readOnly />}
    />,
  );
  await until(() => find(".oa-receipt"), "Missing deletion history");
  await doc.fonts.ready;
  const input = find("#oa-query");
  const field = input.parentElement;
  const button = find('form[role="search"] button');
  const style = (el) => doc.defaultView.getComputedStyle(el);
  const rect = (el) => el.getBoundingClientRect();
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
    width < 540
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
  input.focus();
}

async function run() {
  const result = document.createElement("p");
  document.body.prepend(result);
  for (const width of [1440, 768, 390, 320]) {
    try {
      await check(width);
    } catch (error) {
      result.textContent = width + "px: " + error.message;
      result.id = "accounts-failed";
      return;
    }
  }
  result.textContent = "Passed at 1440, 768, 390 and 320px";
  result.id = "accounts-passed";
}
void run();
