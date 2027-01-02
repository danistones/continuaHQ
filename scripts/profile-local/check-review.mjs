import { createRequire } from "node:module";
import { homedir } from "node:os";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { readFile, writeFile } from "node:fs/promises";
export async function checkReview(home) {
  assert(home.startsWith("http://127.0.0.1:"));
  const require = createRequire(import.meta.url);
  const { chromium } = require(
    homedir() +
      "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright",
  );
  const browser = await chromium.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  let step = "start",
    p;
  try {
    p = await browser.newPage({
      viewport: { width: 1360, height: 870 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on("dialog", async (dialog) => {
      errors.push("Unexpected confirmation dialog");
      await dialog.dismiss();
    });
    p.on("pageerror", () => errors.push("Unexpected browser error"));
    await p.route("**/*", (r) =>
      new URL(r.request().url()).origin === new URL(home).origin
        ? r.continue()
        : r.abort(),
    );
    const tab = (name) => {
      step = "tab " + name;
      return p.getByRole("tab", { name }).click();
    };
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const hit = async (name) => {
      step = "click " + name;
      const button = btn(name);
      await button.click();
      step = "after " + name;
    };
    const pdf = "Long Beach City College";
    const view = "View PDF for " + pdf;
    const originalCopy = "Download original PDF for " + pdf;
    const staffCopy = "Download annotated PDF for " + pdf;
    const reader = p.getByRole("dialog");
    const docRow = p.getByRole("row").filter({ has: btn(view) });
    const download = async (scope, annotated) => {
      step =
        "download " +
        (annotated ? "staff copy" : "original") +
        (scope === p ? " in table" : " in reader");
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        scope
          .getByRole("button", {
            name: annotated ? staffCopy : originalCopy,
            exact: true,
          })
          .click(),
      ]);
      if (scope === p)
        assert.equal(
          await reader.count(),
          0,
          "Downloading from a row must not open the reader",
        );
      assert.equal(await file.failure(), null);
      const bytes = await readFile(await file.path());
      assert.equal(
        (await PDFDocument.load(bytes)).getPageCount(),
        annotated ? 2 : 1,
      );
      assert.equal(
        file.suggestedFilename().endsWith(" - Staff annotations.pdf"),
        annotated,
      );
      return bytes;
    };

    step = "QR form reload";
    await p.goto(home + "?qr=waiting");
    await p.getByLabel("Legal first name").fill("Jordan");
    await p.getByLabel("Legal last name").fill("Example");
    await p.getByLabel("Phone number").fill("5625550123");
    await p.getByRole("combobox", { name: "Pathway of interest" }).click();
    await p.getByRole("option", { name: "Path two" }).click();
    await p.reload();
    assert.equal(await p.getByLabel("Legal first name").inputValue(), "Jordan");
    assert.equal(await p.getByLabel("Legal last name").inputValue(), "Example");
    assert.equal(
      (await p.getByLabel("Phone number").inputValue()).replace(/\D/g, ""),
      "5625550123",
    );
    await p
      .getByRole("combobox", { name: "Pathway of interest" })
      .filter({ hasText: "Path two" })
      .waitFor();
    await p.goto(home + "?qr=open");
    await hit("Submit info");
    await p.getByText("Check-in saved").waitFor();
    await p.reload();
    assert.equal(await p.getByLabel("Legal first name").inputValue(), "");
    console.log("QR reload, opening and cleanup passed.");
    step = "save a private comment";
    await p.goto(home);
    await tab(/^Documents/);
    await docRow.waitFor();
    assert.equal(await p.getByRole("tab", { name: /History/ }).count(), 0);
    assert.equal(await docRow.getByText("Open", { exact: true }).count(), 0);
    assert.equal(await btn(staffCopy).count(), 0);
    await docRow.getByText("Transcript", { exact: true }).click();
    await hit("Comment");
    await p
      .getByRole("textbox", { name: "Private comment" })
      .fill("Check final grade.");
    await hit("Save comment");
    await p
      .getByRole("button", { name: "Check final grade.", exact: true })
      .waitFor();
    assert.equal(
      await p
        .getByRole("button", { name: /^(Resolve |Reopen |Outstanding)/ })
        .count(),
      0,
    );
    await download(reader, true);
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await btn(view).waitFor();
    await btn("View PDF for Harbor College").waitFor();
    assert.equal(await p.getByText(/Outstanding corrections/).count(), 0);
    step = "reopen annotated file with motion";
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await btn(view).press("Enter");
    await btn("Check final grade.").waitFor();
    assert.equal(
      await reader.evaluate((el) => getComputedStyle(el).transitionProperty),
      "translate",
    );
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await hit("Highlight " + pdf);
    const layer = reader.locator(".ar-draw").first();
    const field = reader.getByRole("textbox", { name: "Comment (optional)" });
    const drag = async (top) => {
      step = "drag highlighted area";
      await layer.waitFor();
      await reader.locator("canvas[data-painted]").first().waitFor();
      const b = await layer.boundingBox();
      assert(b && b.width > 100);
      await p.mouse.move(b.x + b.width * 0.1, b.y + b.height * top);
      await p.mouse.down();
      await p.mouse.move(b.x + b.width * 0.7, b.y + b.height * (top + 0.025), {
        steps: 8,
      });
      await p.mouse.up();
      await field.waitFor();
    };
    const grip = btn("Resize highlight bottom right");
    const resize = async (target, dx, dy) => {
      step = "resize " + target;
      await grip.waitFor();
      const b = await grip.boundingBox();
      assert(b);
      const x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + dx, y + dy, { steps: 9 });
      await p.mouse.up();
      await grip.waitFor();
      const moved = await grip.boundingBox();
      assert(
        moved &&
          Math.abs(moved.x - b.x - dx) < 3 &&
          Math.abs(moved.y - b.y - dy) < 3,
        "Resize did not follow the pointer",
      );
    };
    await drag(0.19);
    await field.fill("Discard me");
    await hit("Cancel");
    await layer.waitFor();
    assert.equal(await reader.locator("[data-mark]").count(), 0);
    await drag(0.19);
    await hit("Undo highlight");
    await layer.waitFor();
    await drag(0.23);
    await field.fill("First marked line.");
    await resize("draft highlight", 25, 12);
    assert.equal(await field.inputValue(), "First marked line.");
    await hit("Save highlight");
    await btn("Delete highlight 2").waitFor();
    await drag(0.32);
    assert.equal(await field.inputValue(), "");
    await field.press("Enter");
    await btn("Delete highlight 3").waitFor();
    await layer.waitFor();
    assert.equal(await reader.locator("[data-mark]").count(), 2);
    await hit("Undo last highlight");
    await btn("Undo deletion 3").waitFor();
    await layer.waitFor();
    await hit("Stop highlighting");
    await layer.waitFor({ state: "detached" });
    await hit("Undo deletion 3");
    await btn("Delete highlight 3").waitFor();
    await reader.locator('[data-mark="2"]').hover();
    await hit("Delete highlight 2 from PDF");
    await btn("Undo deletion 2").waitFor();
    assert.equal(await reader.locator("[data-mark]").count(), 1);
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await p.reload();
    await tab(/^Documents/);
    await hit(view);
    assert.equal(await p.getByText("First marked line.").count(), 0);
    await hit("Undo deletion 2");
    await btn("Go to highlight 2. First marked line.").waitFor();
    await btn("Go to highlight 3").waitFor();
    assert.equal(await btn("Go to highlight 3").textContent(), "");
    assert.equal(await reader.locator("[data-mark]").count(), 2);
    await reader.locator('[data-mark="2"]').hover();
    await hit("Resize highlight 2");
    const box = reader.locator(".ar-resize");
    const before = await box.evaluate((el) => el.style.width);
    await resize("saved highlight", -40, 7);
    await hit("Cancel placement");
    assert.equal(await box.evaluate((el) => el.style.width), before);
    await resize("saved highlight", -40, 7);
    step = "move saved highlight";
    const mark = reader.locator('[data-mark="2"]');
    const pos = await mark.boundingBox();
    const x = pos.x + pos.width / 2,
      y = pos.y + pos.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + 25, y - 18, { steps: 6 });
    await p.mouse.up();
    const moved = await mark.boundingBox();
    assert(
      Math.abs(moved.x - pos.x - 25) < 3 && Math.abs(moved.y - pos.y + 18) < 3,
    );
    assert(Math.abs(moved.width - pos.width) < 1);
    const savedLeft = await box.evaluate((el) => el.style.left);
    await hit("Save highlight placement");
    await reader.getByText("Highlight saved", { exact: true }).waitFor();
    const savedWidth = await reader
      .locator(".ar-resize")
      .evaluate((el) => el.style.width);
    await hit("Resolve highlight 2");
    await btn("Reopen highlight 2").waitFor();
    await reader.getByText("Resolved by Maya Chen").waitFor();
    assert.equal(await grip.count(), 0);
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await p.reload();
    await tab(/^Documents/);
    await hit(view);
    await hit("Reopen highlight 2");
    await grip.waitFor();
    assert.equal(await box.evaluate((el) => el.style.left), savedLeft);
    assert.equal(
      await reader.locator(".ar-resize").evaluate((el) => el.style.width),
      savedWidth,
    );
    await hit("Pre-approve");
    await reader
      .getByRole("button", { name: /^Pre-approved document · Maya Chen · / })
      .waitFor();
    assert.equal(await reader.getByRole("tab", { name: /History/ }).count(), 0);
    assert.equal(await reader.getByRole("tab").count(), 2);
    await reader.getByRole("tab", { name: /^Comments/ }).click();
    await btn("Check final grade.").waitFor();
    assert.equal(await reader.locator("[data-note]").count(), 1);
    await hit("Delete comment 1");
    await btn("Undo deletion 1").waitFor();
    assert.equal(await reader.locator("[data-note]").count(), 0);
    await hit("Undo deletion 1");
    await btn("Check final grade.").waitFor();
    const original = await download(reader, false);
    await download(reader, true);
    await hit("Undo");
    await btn("Pre-approve").waitFor();
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    for (const width of [1360, 1024, 900, 828, 390, 340]) {
      await p.setViewportSize({ width, height: 870 });
      const fit = await docRow.evaluate((el) => {
        const tools = el.querySelector(".ar-tools");
        const container = el.closest(".ar-scroll");
        return (
          getComputedStyle(el).cursor === "pointer" &&
          tools.clientHeight <= 36 &&
          tools.scrollWidth <= tools.clientWidth + 1 &&
          container.scrollWidth <= container.clientWidth + 1
        );
      });
      assert(fit, "Document actions must stay on one line at " + width + "px");
    }
    await p.setViewportSize({ width: 1360, height: 870 });
    assert.deepEqual(await download(p, false), original);
    await download(p, true);
    await docRow.getByRole("button", { name: /View 3 annotations/ }).click();
    await reader.locator("[data-mark][data-current=true]").first().waitFor();
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    console.log(
      "Row clicks, keyboard access and direct original and annotated PDF downloads verified from reader and table.",
    );
    console.log(
      "Standalone highlights, comment deletion, Enter to save, cancel, move, resize, resolve, reopen, decision timestamp, undo and reload passed.",
    );
    step = "course match";
    await tab(/^Courses/);
    const row = p.getByRole("row").filter({ hasText: "ANATOMY 1" });
    step = "check anatomy equivalency";
    await row.getByRole("button", { name: "Check equivalency" }).click();
    await p
      .getByRole("dialog")
      .getByRole("textbox")
      .fill("Example program guide");
    await p.getByRole("dialog").getByRole("checkbox").click();
    await hit("Confirm equivalency");
    await row.getByRole("button", { name: "Confirmed" }).waitFor();
    await p.reload();
    await tab(/^Courses/);
    await row.getByRole("button", { name: "Confirmed" }).waitFor();
    assert.equal(await p.getByRole("tab", { name: /History/ }).count(), 0);
    await hit("Student view");
    await p.getByText("Equivalent to Human Anatomy").waitFor();
    assert.equal(await p.getByText("Example program guide").count(), 0);
    assert.equal(await p.getByText("Check final grade.").count(), 0);
    assert.equal(await p.getByText(/marked line\./).count(), 0);
    step = "mobile layout";
    await p.setViewportSize({ width: 390, height: 844 });
    await hit("Staff profile");
    await tab(/^Documents/);
    await docRow.waitFor();
    assert(
      await docRow.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
      "Mobile document row overflow",
    );
    await download(p, true);
    await docRow.getByText("Transcript", { exact: true }).click();
    await download(reader, true);
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await hit("Highlight " + pdf);
    await layer.waitFor();
    assert(
      await reader.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
      "Mobile viewer overflow",
    );
    await hit("Stop highlighting");
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await tab(/^Courses/);
    await row.getByRole("button", { name: "Confirmed" }).click();
    await p.getByRole("dialog").waitFor();
    assert(
      await p
        .getByRole("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Comment persistence, drawer motion, course matching, privacy and mobile layout passed.",
    );
  } catch (e) {
    // These artifacts are from the isolated synthetic browser only.
    const detail = String(e.message);
    await writeFile(".staff-preview/review-check.txt", step + "\n" + detail, {
      mode: 0o600,
    }).catch(() => {});
    await p
      ?.screenshot({ path: ".staff-preview/review-check.png", timeout: 3000 })
      .catch(() => {});
    console.error(
      "Browser check stopped at",
      step,
      detail.split("\n")[0].slice(0, 105),
    );
    throw Error("Synthetic browser check failed.");
  } finally {
    await browser.close();
  }
}
