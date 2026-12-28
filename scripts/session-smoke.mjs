// Signed-in Mac integration check. Use a synthetic student and the project's
// real development inbox. No credentials in argv, logs, history or files.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const dev = "abundant-crocodile-963";
const origin = "http://localhost:3016";
const endpoint = "https://" + dev + ".convex.site/admin";
const pending = ".staff-preview/manual-test.json",
  proof = ".staff-preview/session-smoke.json";
const dataFile = (path) => JSON.parse(readFileSync(path, "utf8"));
const save = (path, data) =>
  writeFileSync(path, JSON.stringify(data), { mode: 0o600 });
function ensure(condition, reason) {
  if (!condition) throw Error(reason);
}
async function secret(prompt) {
  const stream = new Writable({
    write(chunk, encoding, done) {
      done();
    },
  });
  const rl = createInterface({
    input: process.stdin,
    output: stream,
    terminal: true,
    historySize: 0,
  });
  process.stdout.write(prompt);
  try {
    return (await rl.question("")).trim();
  } finally {
    rl.close();
    process.stdout.write("\n");
  }
}
function packet(email, token) {
  const args = [
    "node_modules/convex/bin/main.js",
    "run",
    "applications:manualTestPacket",
    JSON.stringify({ email, token }),
    "--deployment",
    dev,
  ];
  try {
    const out = execFileSync(process.execPath, args, {
      encoding: "utf8",
      stdio: "pipe",
      env: { ...process.env, CONVEX_DEPLOYMENT: "dev:" + dev },
    }).trim();
    return out ? JSON.parse(out) : null;
  } catch {
    throw Error(
      "Development packet query failed. Check the cohort and attendance mapping.",
    );
  }
}
async function api(op, session, args, code) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    redirect: "error",
    body: JSON.stringify({ op, session, args, code }),
    signal: AbortSignal.timeout(60000),
  });
  ensure(
    res.headers.get("access-control-allow-origin") === origin,
    "Development origin was not accepted.",
  );
  if (!res.ok) {
    const issue = res.status === 409 ? (await res.json()).message : "";
    throw Error(
      op +
        " failed (HTTP " +
        res.status +
        "). " +
        (issue || "Check the development connection and admin sign-in."),
    );
  }
  return res.json();
}
async function run() {
  ensure(
    process.stdin.isTTY && process.stdout.isTTY,
    "Use a private Terminal.",
  );
  const local = async (path) =>
    (
      await fetch("http://127.0.0.1:3016" + path, {
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      })
    ).text();
  ensure(
    (await local("/admin")).includes("/src/entry.ts") &&
      (await local("/src/entry.ts")).includes("OwnerPortal") &&
      (await local("/src/staff/OwnerPortal.tsx")).includes(endpoint),
    "Start the current session studio on localhost port 3016.",
  );
  const tree = () =>
    execFileSync("git", ["rev-parse", "HEAD:convex"], {
      encoding: "utf8",
    }).trim();
  const revision = tree();
  const clean = () =>
    !execFileSync(
      "git",
      ["status", "--porcelain", "--", "convex", "program-review", "src"],
      { encoding: "utf8" },
    ).trim();
  ensure(clean(), "The application has uncommitted changes.");
  rmSync(proof, { force: true });
  const sync = (...flags) =>
    execFileSync(process.execPath, ["scripts/info-session-dev.mjs", ...flags], {
      stdio: "inherit",
    });
  sync("--sync-only");
  const path = ".staff-preview/phone-ready.json";
  if (!existsSync(path) || dataFile(path).closes <= Date.now()) sync();
  const { date, token, cohort } = dataFile(path);
  const { email } =
    existsSync(pending) && dataFile(pending).date === date
      ? dataFile(pending)
      : {
          email:
            "continua-session-" +
            randomBytes(6).toString("hex") +
            "+clerk_test@example.com",
        };
  ensure(
    /^continua-session-[a-f0-9]{12}\+clerk_test@example\.com$/.test(email),
    "Invalid synthetic identity.",
  );
  const code = (
    await secret(
      "Enter your development admin code once (hidden) and press Return > ",
    )
  )
    .replace(/[\s\p{Dash_Punctuation}\u2212\u200B]/gu, "")
    .toUpperCase();
  ensure(/^[A-HJ-NP-Z2-9]{16}$/.test(code), "Expected 16 characters.");
  const { session } = await api("open", undefined, undefined, code);
  try {
    const { programs } = await api("directory", session);
    const programId = programs.find(
      (p) => p.schoolCode === "long-beach-city-college" && p.code === "adn",
    )?.id;
    ensure(programId, "LBCC ADN unavailable.");
    const row = (await api("infoSessions", session, { programId })).find(
      (s) => s.token === token,
    );
    ensure(
      row &&
        row.details.date === date &&
        row.details.place === "Development test · LBCC ADN",
      "Check the development test session.",
    );
    const input = {
      programId,
      interestProgramId: programId,
      sessionId: row.id,
      revision: row.revision,
      email,
      firstName: "Mira",
      lastName: "Example",
      phone: "3105550142",
    };
    const roster = async () =>
      (
        await api("sessionRoster", session, { programId, sessionId: row.id })
      ).filter((p) => p.email === email);
    const prior = await roster();
    if (!prior.length) {
      ensure(!packet(email, token), "Unexpected prior application data.");
      save(pending, { email, date });
      const { id, nonce, test } = await api("beginAttendance", session, input);
      ensure(
        test === true && nonce && id,
        "Expected a development attendance challenge.",
      );
      console.log(
        "Sent to the configured development inbox. Look for [Development] Confirm your information session attendance.",
      );
      let saved;
      for (let attempt = 0; attempt < 3 && !saved; attempt++) {
        const otp = (
          await secret(
            "Enter the six-digit attendance code from the email (hidden) > ",
          )
        ).replace(/\s/g, "");
        if (!/^\d{6}$/.test(otp)) continue;
        try {
          saved = await api("confirmAttendance", session, {
            id,
            nonce,
            otp,
            input,
          });
        } catch (e) {
          if (!e.message.includes("Incorrect verification code")) throw e;
          console.log("Incorrect code. Check the newest message.");
        }
      }
      ensure(
        saved?.person?.email === email && !saved.duplicate,
        "Email verification did not create the attendance record.",
      );
    }
    const rows = await roster();
    ensure(
      rows.length === 1 && rows[0].source === "Manual" && rows[0].code,
      "Check manual roster uniqueness.",
    );
    const match = await api("findSessionCode", session, { code: rows[0].code });
    ensure(
      match?.event.date === date &&
        match.person.email === email &&
        match.event.source === "Manual",
      "Receipt lookup mismatch.",
    );
    const packetCheck = packet(email, token);
    ensure(
      packetCheck?.recorded &&
        packetCheck.date === date &&
        packetCheck.cohort === cohort &&
        packetCheck.matches,
      "The actual application packet does not match attendance.",
    );
    ensure(clean() && revision === tree(), "Source changed during the test.");
    save(proof, {
      target: dev,
      time: Date.now(),
      revision,
      verified: true,
      roster: true,
      prefill: true,
      date,
    });
    rmSync(pending, { force: true });
    console.log(
      "PASS · Email verified, one manual roster entry, receipt lookup and application prefill matched " +
        date +
        ". No application submitted.",
    );
  } finally {
    await api("lock", session);
  }
}
run().catch((e) => {
  console.error(e.message.split("\n")[0]);
  process.exitCode = 1;
});
