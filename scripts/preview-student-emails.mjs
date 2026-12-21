import { steps } from "../convex/setup.ts";
import { renderStudentEmail } from "../convex/emailTemplates.ts";
import { verificationEmail } from "../emails/verification-code.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const data = (path, mime) =>
  "data:" + mime + ";base64," + readFileSync(path).toString("base64");
const font = data(
  "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  "font/woff2",
);
const mark = data("public/email/continua.png", "image/png");
const art = data("public/email/campus.jpg", "image/jpeg");
// Stand-in values only. Never request a real code for this offline gallery.
const example = (source) =>
  source
    .replaceAll("{{otp_code}}", "038261")
    .replace(/{{#if requested_(at|from)}}|{{\/if}}/g, "")
    .replace("{{requested_at}}", "December 20, 2026 at 10:00 AM PST")
    .replace("{{requested_from}}", "192.0.2.8, Los Angeles, United States")
    .replace("{{> copyright}}", "Copyright © 2026 ContinuaHQ – All rights reserved");
const emails = Object.fromEntries(
  ["welcome", "checklist", ...steps].map((id) => [
    id,
    ["welcome", "checklist"].includes(id)
      ? renderStudentEmail(id)
      : renderStudentEmail("reminder", id),
  ]),
);
emails.verification = {
  subject: example(verificationEmail.subject),
  html: example(verificationEmail.body),
};
const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Continua · Student onboarding emails</title>
    <style>
      @font-face {
        font-family: Geist;
        src: url(${font}) format("woff2");
        font-weight: 100 900;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        background: #f3f7fb;
        color: #172637;
        font:
          15px Geist,
          Arial,
          sans-serif;
      }
      h1,
      h2,
      p {
        margin: 0;
      }
      header {
        background: white;
        border-bottom: 1px solid #dae4ed;
      }
      header > div,
      .wrap {
        max-width: 1090px;
        padding: 0 28px;
        margin: auto;
      }
      header > div {
        height: 72px;
        display: flex;
        align-items: center;
        gap: 9px;
      }
      header b {
        letter-spacing: -1.2px;
        font-size: 24px;
        font-weight: 650;
      }
      header span {
        border-left: 1px solid #dce5ee;
        padding-left: 18px;
        margin-left: 10px;
        color: #54647a;
      }
      header small {
        color: #075ea5;
        margin-left: auto;
        background: #ebf5ff;
        padding: 5px 12px;
        border-radius: 18px;
        font-size: 13px;
      }
      .wrap {
        display: grid;
        grid-template-columns: 292px minmax(0, 1fr);
        gap: 42px;
        margin-top: 38px;
      }
      aside h1 {
        font-weight: 620;
        font-size: 28px;
        letter-spacing: -1.1px;
        margin: 0 0 6px;
      }
      aside > p {
        color: #51647a;
        font-size: 15px;
        line-height: 1.5;
      }
      button,
      select {
        font: inherit;
        color: inherit;
        cursor: pointer;
        border: 1px solid #cddae7;
        border-radius: 10px;
        background: #fff;
      }
      button {
        text-align: left;
      }
      button:hover {
        border-color: #589bda;
      }
      button:focus-visible,
      select:focus-visible {
        outline: 3px solid #88c6ff;
        outline-offset: 2px;
      }
      nav {
        display: grid;
        gap: 12px;
        margin: 24px 0;
      }
      nav button {
        display: grid;
        grid-template-columns: 28px auto;
        gap: 5px 12px;
        padding: 17px 14px;
      }
      nav button[aria-pressed="true"] {
        border-color: #1280d9;
        box-shadow: 0 0 0 2px #008fff18;
      }
      nav b {
        font-weight: 610;
        letter-spacing: -0.3px;
        font-size: 16px;
      }
      nav span {
        grid-row: span 2;
        color: #126ab4;
        background: #eaf5ff;
        display: grid;
        place-items: center;
        height: 28px;
        border-radius: 50%;
        font-size: 13px;
        font-weight: 600;
      }
      nav small {
        font-size: 14px;
        line-height: 1.5;
        color: #51647a;
      }
      #step {
        width: 100%;
        padding: 11px;
        margin-top: 8px;
      }
      label {
        font-weight: 520;
        font-size: 14px;
      }
      .bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .modes {
        display: flex;
        gap: 4px;
        padding: 3px;
        border-radius: 10px;
        background: #e2ebf4;
      }
      .modes button {
        font-size: 13px;
        border: 0;
        padding: 6px 11px;
        background: transparent;
        border-radius: 7px;
      }
      .modes button[aria-pressed="true"] {
        background: white;
        box-shadow: 0 1px 4px #24486d21;
      }
      .bar span {
        font-size: 14px;
        color: #475d71;
      }
      #subject {
        font-size: 20px;
        letter-spacing: -0.55px;
        font-weight: 590;
        margin-top: 10px;
      }
      section {
        min-width: 0;
      }
      iframe,
      pre {
        margin: 0 auto;
        width: 100%;
        border: 0;
        display: block;
      }
      iframe.mobile {
        max-width: 385px;
        margin-top: 24px;
        box-shadow: 0 0 0 1px #dae4ed;
        border-radius: 14px;
      }
      pre {
        white-space: pre-wrap;
        background: white;
        font: 15px/1.6 monospace;
        border-radius: 15px;
        padding: 24px;
        margin: 24px 0;
        overflow-wrap: anywhere;
      }
      [hidden] {
        display: none !important;
      }
      .detail {
        font-size: 13px;
        line-height: 20px;
        color: #586c80;
        margin-top: 14px;
      }
      #explain {
        padding: 14px;
        color: #124e82;
        background: #e4f2ff;
        border-radius: 12px;
      }
      @media (max-width: 860px) {
        .wrap {
          display: block;
          margin: 22px auto;
          padding: 0 12px;
          max-width: 650px;
        }
        header > div {
          height: 60px;
          padding: 0 14px;
        }
        header span {
          display: none;
        }
        aside h1 {
          font-size: 23px;
        }
        nav {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px;
          margin: 16px 0;
        }
        nav button {
          display: flex;
          flex-direction: column;
          gap: 0;
          align-items: center;
          padding: 10px 5px;
          text-align: center;
        }
        nav b {
          font-size: 13px;
        }
        nav small {
          display: none;
        }
        nav span {
          width: 26px;
          height: 26px;
          margin: 0 auto 4px;
        }
        nav button[aria-pressed="true"] span {
          background: #0968bf;
          color: white;
        }
        nav button[aria-pressed="true"] {
          background: #edf7ff;
        }
        aside > p:first-of-type {
          font-size: 13px;
        }
        .detail {
          margin-top: 8px;
        }
        #pick {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        #step {
          padding: 8px;
          margin-top: 0;
        }
        #timing {
          display: block;
          font-size: 14px;
          color: #405064;
          margin-bottom: 12px;
        }
        .bar {
          margin-top: 23px;
        }
        #subject {
          margin: 12px 0 16px;
          font-size: 18px;
        }
        header small {
          font-size: 12px;
        }
      }
      @media (min-width: 861px) {
        #timing {
          display: none;
        }
      }
    </style>
  </head>
  <body>
    <header>
      <div>
        <img width="31" alt="" src="${mark}" />
        <b>Continua</b>
        <span>Student emails</span>
        <small>Preview only</small>
      </div>
    </header>
    <main class="wrap">
      <aside>
        <h1>Account emails</h1>
        <p>Clerk verifies your email. The three onboarding messages are for new students.</p>
        <nav aria-label="Choose an email">
          <button aria-pressed="true" id="verification">
            <span>#</span>
            <b>Verification code</b>
            <small>During sign-in or signup. This sample code can’t be used to sign in.</small>
          </button>
          <button aria-pressed="false" id="welcome">
            <span>1</span>
            <b>Welcome</b>
            <small>Right after signup. Why start planning before you apply?</small>
          </button>
          <button aria-pressed="false" id="checklist">
            <span>2</span>
            <b>Checklist</b>
            <small>Five minutes later, if setup is still open.</small>
          </button>
          <button aria-pressed="false" id="reminder">
            <span>3</span>
            <b>Resume setup</b>
            <small>After 48 hours without changes. Once, with contact permission.</small>
          </button>
        </nav>
        <p id="timing"></p>
        <div id="pick" hidden>
          <label for="step">Student’s saved step</label>
          <select id="step">
            <option value="personal">Personal information</option>
            <option value="schools">Schools of interest</option>
            <option value="pathways">Nursing pathways</option>
            <option selected value="documents">Documents</option>
            <option value="review">Review</option>
          </select>
        </div>
        <p class="detail" id="hint">Try a button inside an email to see where it leads.</p>
        <p class="detail" id="explain" role="status" hidden>
          After sign-in, Continua opens the student’s latest saved step, or their profile if
          setup is complete. This preview stays offline.
        </p>
      </aside>
      <section>
        <div class="bar">
          <span>Email subject</span>
          <div class="modes" role="group" aria-label="Display">
            <button aria-pressed="true">Desktop</button>
            <button aria-pressed="false">Phone</button>
            <button aria-pressed="false">Plain text</button>
          </div>
        </div>
        <h2 id="subject" aria-live="polite"></h2>
        <iframe sandbox="allow-same-origin" title="Student email"></iframe>
        <pre hidden></pre>
      </section>
    </main>
    <script>
      const messages = ${JSON.stringify(emails)},
        byId = (id) => document.getElementById(id),
        frame = document.querySelector("iframe"),
        plain = document.querySelector("pre"),
        modes = [...document.querySelectorAll(".modes button")],
        options = [...document.querySelectorAll("nav button")];
      let mode = 0,
        selected = 0;
      function size() {
        if (frame.contentDocument?.body && mode !== 2)
          frame.style.height = frame.contentDocument.body.offsetHeight + 3 + "px";
      }
      function update() {
        byId("explain").hidden = true;
        const id = options[selected].id;
        const msg = messages[id === "reminder" ? byId("step").value : id];
        byId("pick").hidden = id !== "reminder";
        byId("hint").hidden = id === "verification";
        modes[2].hidden = !msg.text;
        if (!msg.text && mode === 2) mode = 0;
        byId("timing").textContent = options[selected].querySelector("small").textContent;
        byId("subject").textContent = msg.subject;
        plain.textContent = msg.text ?? "";
        plain.hidden = mode !== 2;
        frame.hidden = mode === 2;
        frame.className = mode === 1 ? "mobile" : "";
        modes.forEach((b, i) => b.setAttribute("aria-pressed", String(i === mode)));
        options.forEach((b, i) => b.setAttribute("aria-pressed", String(i === selected)));
        frame.srcdoc = msg.html
          .replaceAll(
            "https://continua.sh/email/continua.png",
            document.querySelector("header img").src,
          )
          .replaceAll("https://continua.sh/email/campus.jpg", "${art}")
          .replace('href="https://continua.sh/student"', 'href="#preview"');
      }
      frame.onload = () => {
        size();
        frame.contentDocument?.querySelector("a")?.addEventListener("click", (e) => {
          e.preventDefault();
          byId("explain").hidden = false;
          byId("explain").scrollIntoView({ block: "nearest" });
        });
      };
      options.forEach(
        (b, i) =>
          (b.onclick = () => {
            selected = i;
            update();
          }),
      );
      modes.forEach(
        (b, i) =>
          (b.onclick = () => {
            mode = i;
            update();
          }),
      );
      byId("step").onchange = update;
      window.addEventListener("resize", size);
      update();
    </script>
  </body>
</html>
`;
if (!process.argv[2]) mkdirSync(".email-preview", { recursive: true });
writeFileSync(
  process.argv[2] ?? ".email-preview/Continua-Student-Emails.html",
  html +
    "\n<!-- " +
    readFileSync("public/licenses/geist.txt", "utf8").replaceAll("--", "—") +
    " -->",
);
