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
      if (name === "Resolve note" || name === "Reopen") {
        await button.scrollIntoViewIfNeeded();
        await button.click({ trial: true });
        assert(
          await button.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(
                r.left + r.width / 2,
                r.top + r.height / 2,
              ),
            );
          }),
          "Note control is covered",
        );
      }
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
    await hit("Resolve note");
    await btn("Reopen").waitFor();
    await p.getByText(/Resolved by/).waitFor();
    await hit("Close");
    await hit("Outstanding corrections (0)");
    await p
      .getByText("No outstanding corrections match these filters.")
      .waitFor();
    await hit("Outstanding corrections (0)");
    await hit("Open " + pdf);
    await hit("Reopen");
    await btn("Resolve note").waitFor();
    assert.equal(await p.getByText(/Resolved by/).count(), 0);
    await hit("Close");
    await hit("Outstanding corrections (1)");
    await btn("Open " + pdf).waitFor();
    assert.equal(await btn("Open Harbor College").count(), 0);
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
    step = "mobile layout";
    await p.setViewportSize({ width: 390, height: 844 });
    await hit("Staff profile");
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
      "Note resolution, filters, course matching, privacy and mobile layout passed.",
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
