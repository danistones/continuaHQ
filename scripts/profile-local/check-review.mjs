import { createRequire } from "node:module";
import { homedir } from "node:os";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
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
    step = "save a private note";
    await p.goto(home);
    await tab(/^Documents/);
    await hit("Open " + pdf);
    await hit("Note");
    await p
      .getByRole("textbox", { name: "Private note" })
      .fill("Check final grade.");
    await hit("Save note");
    await p
      .getByRole("button", { name: "Check final grade.", exact: true })
      .waitFor();
    assert.equal(
      await p
        .getByRole("button", { name: /^(Resolve note|Reopen|Outstanding)/ })
        .count(),
      0,
    );
    await hit("Close");
    const reader = p.getByRole("dialog");
    await reader.waitFor({ state: "detached" });
    await btn("Open " + pdf).waitFor();
    await btn("Open Harbor College").waitFor();
    assert.equal(await p.getByText(/Outstanding corrections/).count(), 0);
    step = "reopen annotated file with motion";
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await hit("Open " + pdf);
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
    const field = reader.getByRole("textbox", { name: "Private note" });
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
    await drag(0.19);
    await hit("Undo highlight");
    await layer.waitFor();
    await drag(0.23);
    await field.fill("First marked line.");
    await hit("Save note");
    await btn("Remove highlight 2").waitFor();
    await drag(0.32);
    await field.fill("Second marked line.");
    await field.press("Control+Enter");
    await btn("Remove highlight 3").waitFor();
    await layer.waitFor();
    assert.equal(await reader.locator("[data-mark]").count(), 2);
    await hit("Undo last highlight");
    await btn("Restore highlight 3").waitFor();
    await layer.waitFor();
    await hit("Stop highlighting");
    await layer.waitFor({ state: "detached" });
    await hit("Restore highlight 3");
    await btn("Remove highlight 3").waitFor();
    await hit("Remove highlight 2");
    await btn("Restore highlight 2").waitFor();
    assert.equal(await reader.locator("[data-mark]").count(), 1);
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    await p.reload();
    await tab(/^Documents/);
    await hit("Open " + pdf);
    await btn("First marked line.").waitFor();
    await btn("Go to highlight 3. Second marked line.").waitFor();
    await hit("Restore highlight 2");
    await btn("Go to highlight 2. First marked line.").waitFor();
    assert.equal(await reader.locator("[data-mark]").count(), 2);
    await hit("Close");
    await reader.waitFor({ state: "detached" });
    console.log(
      "Continuous highlighting, undo, note preservation and restore after reload passed.",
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
    await tab(/^History/);
    await p
      .getByText(/Confirmed and saved equivalency/)
      .first()
      .waitFor();
    await hit("Student view");
    await p.getByText("Equivalent to Human Anatomy").waitFor();
    assert.equal(await p.getByText("Example program guide").count(), 0);
    assert.equal(await p.getByText("Check final grade.").count(), 0);
    assert.equal(await p.getByText(/marked line\./).count(), 0);
    step = "mobile layout";
    await p.setViewportSize({ width: 390, height: 844 });
    await hit("Staff profile");
    await tab(/^Documents/);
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
      "Note persistence, drawer motion, course matching, privacy and mobile layout passed.",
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
