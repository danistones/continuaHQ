import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { mkdir, writeFile, rename, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);

export async function capture(home) {
  if (home !== "http://127.0.0.1:3040/applicants/sample-1")
    throw Error("Synthetic loopback fixture required.");
  const { chromium } = require(
    homedir() +
      "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright",
  );
  const browser = await chromium.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const dir = ".staff-preview/recording-" + Date.now();
  await mkdir(dir, { recursive: true });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 860 },
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(7000);
    await p.route("**/*", (route) =>
      new URL(route.request().url()).origin === new URL(home).origin
        ? route.continue()
        : route.abort(),
    );
    p.on("pageerror", (e) =>
      console.warn("Browser check", e.message.slice(0, 160)),
    );
    let step = 0,
      clip = 1;
    const names = [
      "",
      "Continua-Courses-and-Scores",
      "Continua-Highlights-and-Notes",
    ];
    const shot = async (title, body, hold = 43) => {
      await p.waitForTimeout(440);
      const img = await loadImage(
        await p.screenshot({ type: "png", animations: "disabled" }),
      );
      const canvas = createCanvas(1440, 960),
        c = canvas.getContext("2d");
      c.drawImage(img, 0, 0);
      c.fillStyle = "#101d32";
      c.fillRect(0, 860, 1440, 100);
      c.fillStyle = "#6bb9ff";
      c.fillRect(0, 860, 1440 * ((step + 1) / (clip === 1 ? 9 : 10)), 3);
      c.font = "bold 16px Arial";
      c.fillText(
        "CONTINUA    /    0" +
          clip +
          "    ·    " +
          String(++step).padStart(2, "0"),
        34,
        918,
      );
      c.fillStyle = "white";
      c.font = "bold 23px Arial";
      c.fillText(title, 260, 901);
      c.fillStyle = "#d3dfec";
      c.font = "19px Arial";
      c.fillText(body, 260, 933, 1140);
      await mkdir(dir + "/" + clip, { recursive: true });
      await writeFile(
        dir +
          "/" +
          clip +
          "/" +
          String(step).padStart(3, "0") +
          "-" +
          hold +
          ".jpg",
        canvas.toBuffer("image/jpeg", 95),
      );
    };
    const button = (name) => p.getByRole("button", { name, exact: true });
    const tab = (name) => p.getByRole("tab", { name }).click();
    const item = (name) =>
      p.getByRole("menuitem", { name, exact: true }).click();
    const select = async (label, name) => {
      const c = p.getByRole("combobox", { name: label, exact: true });
      await c.click();
      await p.waitForTimeout(230);
      const option = p.getByRole("option", { name });
      if (!(await option.isVisible())) await c.click();
      await option.click();
      await p.waitForTimeout(450);
    };
    const ready = async () => {
      await p.goto(home + "?workflow=" + Date.now());
      await button("Student view").waitFor();
      await p.evaluate(() => document.fonts.ready);
    };
    const record = async () => {
      await ready();
      await tab(/^Courses/);
      await shot(
        "Start with the student’s record",
        "The staff profile separates coursework review from decisions on signed applications.",
      );
      await select("Course group", /^Science GPA/);
      assert.equal(await p.locator(".ar-scroll tbody tr").count(), 2);
      await shot(
        "Two selected science courses",
        "Both attempts come from one uploaded transcript. The course count and document count answer different questions.",
      );
      await tab(/^Documents/);
      await p.locator('[aria-label="Selection criteria section"]').click();
      await shot(
        "Read the evidence counts",
        "Each section counts unique linked files. Checking a transcript for a match does not make it supporting evidence.",
      );
      await p.getByRole("option", { name: /Science GPA/ }).click();
      await p.waitForTimeout(400);
      assert.equal(await p.locator(".ar-doc-table tbody tr").count(), 1);
      await shot(
        "Follow the exact source",
        "Only Long Beach City College supports these two science selections.",
      );
      await ready();
      await tab(/^Documents/);
      await p
        .getByRole("combobox", { name: "Selection criteria section" })
        .click();
      await p.getByRole("option", { name: /Health degree/ }).click();
      await p.waitForTimeout(400);
      assert.equal(await p.locator(".ar-doc-table tbody tr").count(), 1);
      await shot(
        "Verify the award transcript",
        "The health degree filter returns the one college marked for award evidence.",
      );
      await tab(/^Courses/);
      await button("Review GPAs").click();
      const box = p
        .getByRole("row")
        .filter({ hasText: "BIOLOGY 2" })
        .getByRole("checkbox")
        .last();
      await box.click();
      await shot(
        "Adjust relevant coursework",
        "For this exercise, remove one course from the relevant GPA. The transcript remains intact.",
      );
      await button("Actions").click();
      await item("Save review");
      await button("Confirm review").waitFor();
      await shot(
        "Check the change before saving",
        "Review the before and after values and the single removed course.",
      );
      await button("Confirm review").click();
      await p.getByText(/GPAs saved/).waitFor();
      await shot(
        "One score across staff views",
        "The program estimate and pool now show 65 of 100, up from 62.",
      );
      await button("Student view").click();
      await p.locator(".pf-gpas summary").last().click();
      await p.getByText("65 / 100", { exact: true }).first().waitFor();
      await shot(
        "Confirm the student sees it",
        "The student’s relevant GPA and program estimate reflect the staff selection.",
      );
    };
    const second = async () => {
      clip = 2;
      step = 0;
      await ready();
      await tab(/^Documents/);
      const pdf = "Long Beach City College",
        opening = "Open " + pdf,
        dl = "Download " + pdf;
      const drawer = p.getByRole("dialog");
      const hit = (name) =>
        drawer.getByRole("button", { name, exact: true }).click();
      const close = async () => {
        await hit("Close");
        await drawer.waitFor({ state: "hidden" });
      };
      const mark = async (top, message) => {
        const layer = p.locator(".ar-draw").first();
        await layer.waitFor();
        await p.waitForFunction(
          () => document.querySelector(".pt-sheet canvas")?.width > 300,
        );
        assert.equal(
          await layer.evaluate((el) => getComputedStyle(el).cursor),
          "crosshair",
        );
        const b = await layer.boundingBox();
        await p.mouse.move(b.x + b.width * 0.064, b.y + b.height * top);
        await p.mouse.down();
        await p.mouse.move(
          b.x + b.width * 0.931,
          b.y + b.height * (top + 0.034),
          { steps: 14 },
        );
        await p.mouse.up();
        const input = drawer.getByRole("textbox", {
          name: "Comment (optional)",
        });
        await input.waitFor();
        assert.ok(await input.evaluate((el) => document.activeElement === el));
        await input.fill(message);
      };
      assert.equal(await button("Pre-approve").count(), 0);
      await shot(
        "Start on the document row",
        "Open the PDF, use the pencil to highlight immediately, or download the original.",
      );
      const original = p.waitForEvent("download");
      await button(dl).click();
      const bytes = await readFile(await (await original).path());
      assert.equal((await PDFDocument.load(bytes)).getPageCount(), 1);
      await button("Highlight " + pdf).click();
      await drawer.locator(".ar-draw").waitFor();
      await shot(
        "Highlight in one click",
        "The crosshair covers the PDF page. Drag over the course or grade you want to review.",
      );
      await mark(0.251, "Anatomy and the lab are listed together.");
      await shot(
        "Write directly after drawing",
        "Add an optional comment, then press Command + Enter or select Save highlight. Only authorized staff can see it.",
      );
      await p.keyboard.press("Meta+Enter");
      await drawer.locator("[data-note]").first().waitFor();
      await button("Stop highlighting").waitFor();
      await mark(
        0.299,
        "Physiology verified against the original grade and four semester units.",
      );
      await hit("Save highlight");
      await drawer.locator("[data-note]").nth(1).waitFor();
      await close();
      await ready();
      await tab(/^Documents/);
      await button(opening).click();
      const notes = drawer.locator("[data-note]");
      await drawer.locator("[data-mark]").nth(1).waitFor();
      const firstID = await notes.nth(1).getAttribute("data-note");
      const mark1 = drawer.locator('[data-mark="' + firstID + '"]');
      await notes.nth(1).hover();
      await drawer
        .locator('[data-mark="' + firstID + '"][data-current=true]')
        .waitFor();
      await shot(
        "Match a highlight to its source",
        "The same numbered pin lights up on the transcript. Hover over the clock to see when it was saved.",
      );
      await drawer.locator("[data-mark]").first().hover();
      assert.equal(await notes.first().getAttribute("data-current"), "true");
      await hit(dl);
      await shot(
        "Choose a PDF copy",
        "The original stays intact. The staff copy adds numbered highlights and a private appendix.",
      );
      const copy = p.waitForEvent("download");
      await item("Staff copy with highlights and comments");
      const file = await copy;
      assert.match(file.suggestedFilename(), /Staff annotations.pdf/i);
      assert.equal(
        (
          await PDFDocument.load(await readFile(await file.path()))
        ).getPageCount(),
        2,
      );
      await hit("Pre-decline");
      await drawer
        .getByRole("textbox", { name: "Reason for student" })
        .fill(
          "Please provide the transcript with all terms and the final grade legend.",
        );
      await hit("Pre-decline");
      await drawer.getByText("Pre-declined", { exact: true }).waitFor();
      await shot(
        "Request a correction",
        "Pre-declining requires a reason. The student's estimate updates and the original stays available to review.",
      );
      await close();
      await button("Student view").click();
      await p.locator(".pf-file").waitFor();
      assert.doesNotMatch(
        await p.locator("body").innerText(),
        /Physiology verified/,
      );
      await shot(
        "Keep staff comments private",
        "The student sees the reason and revised estimate. Staff highlights and comments stay private.",
      );
      await button("Staff profile").click();
      await tab(/^Documents/);
      await button(opening).click();
      await hit("Undo");
      await hit("Pre-approve");
      await drawer.getByText("Pre-approved", { exact: true }).waitFor();
      await close();
      await p.getByRole("img", { name: "Pre-approved" }).waitFor();
      await shot(
        "Scan the document list",
        "The check means pre-approved. The circle counts two saved highlights on that specific upload.",
      );
      await tab(/^History/);
      await shot(
        "Follow the history",
        "Each action names the document. The arrow takes you straight back to the file or saved annotation.",
      );
      const openNote = button("Show annotation in " + pdf);
      while (!(await openNote.count()) && (await button("Next").isEnabled()))
        await button("Next").click();
      await openNote.first().click();
      await drawer.locator("[data-mark][data-current=true]").waitFor();
      await shot(
        "Return to the exact correction",
        "The comment and its region are selected together even after you close and reopen the PDF.",
      );
      await close();
      await tab(/^Documents/);
      await p.setViewportSize({ width: 828, height: 895 });
      await button(opening).click();
      await drawer.locator(".ar-mark").first().waitFor();
      assert.ok(await drawer.locator(".ar-sidebar").isVisible());
      await close();
      await p.setViewportSize({ width: 390, height: 844 });
      await button("Highlight " + pdf).click();
      await drawer.locator(".ar-draw").first().waitFor();
      assert.ok(
        await drawer.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
        "Mobile drawer overflow",
      );
      await hit("Stop highlighting");
      await close();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 2,
        ),
        "Mobile overflow",
      );
      console.log("Desktop and phone-width checks passed.");
    };
    for (const workflow of process.argv.includes("--all-workflows")
      ? [record, second]
      : [second])
      try {
        await workflow();
      } catch (e) {
        await p.screenshot({ path: ".staff-preview/browser-check.png" });
        await writeFile(
          dir + "/failure" + clip + ".txt",
          String(e.stack).slice(0, 1800),
        );
        console.warn("Check stopped at", clip, step, e.message.slice(0, 300));
      }
    if (!(await stat(dir + "/2/010-43.jpg").catch(() => null))) return;
    execFileSync("/usr/bin/swiftc", [
      "scripts/profile-local/frames.swift",
      "-o",
      dir + "/encoder",
    ]);
    for (const n of [1, 2]) {
      if (!(await stat(dir + "/" + n).catch(() => null))) continue;
      const dest = names[n] + ".mp4";
      execFileSync(dir + "/encoder", [dir + "/" + dest, dir + "/" + n], {
        stdio: "inherit",
      });
      console.log("Walkthrough ready in " + dir + "/" + dest);
    }
  } finally {
    await browser.close();
  }
}
