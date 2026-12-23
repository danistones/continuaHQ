import type { Reading } from "../../convex/readings.ts";

export function documentHolder(pages: string[]) {
  for (const page of pages) {
    for (const m of page.matchAll(
      /^[ \t]*(?:(?:(?:student|candidate|recipient|learner|participant|individual)(?:'s)?\s+)?(?:full\s+)?name\s*[:\-]|student\s*:|(?:transcript|score report|results) for\b|(?:this (?:is to certify|certifies) that|(?:presented|awarded|issued) to)\b[: ]*)\s*([^\n]+)/gim,
    )) {
      const candidate = m[1]
        .split(
          /\s+(?:has\b|completed\b|date\b|student\b|person\b|id\b|institution\b|address\b|dob\b|birth\b|test\b|assessment\b|\d)|[|;]/i,
        )[0]
        .trim()
        .replace(/,\s*/g, ", ")
        .replace(/\s+/g, " ");
      if (
        candidate.length <= 90 &&
        /^[\p{L}.'’-]+,?(?: [\p{L}.'’-]+){1,5}$/u.test(candidate) &&
        !/\b(?:college|school|university|issued|student|degree|transcript|id|course|exam|report|redacted)\b/i.test(
          candidate,
        )
      )
        return candidate;
    }
  }
}

// History is informational. Never feed a declared plan into the award parser.
export function programHistory(pages: string[]) {
  const entries: NonNullable<Reading["history"]> = [];
  for (const [i, page] of pages.entries()) {
    const lines = page.split("\n");
    const edge = lines.map((l) => l.lastIndexOf("Course ")).find((n) => n > 80);
    let active = false;
    for (const raw of lines) {
      const line = raw
        .slice(0, edge)
        .trim()
        .replace(/,\s*/g, ", ")
        .replace(/\s+/g, " ");
      if (/^(?:academic )?(?:program|major|plan)s? history\b/i.test(line)) {
        active = true;
        continue;
      }
      if (!active || !line) continue;
      if (
        /^(?:degrees?|certificates?|beginning of|end of|course\b|transfer credits?|academic record|test credits?|term\b|(?:fall|spring|summer|winter) \d{4})/i.test(
          line,
        )
      ) {
        active = false;
        continue;
      }
      const m = line.match(
        /^(?:(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})[: ]+|(?:major|plan|program|concentration):\s*)(.+)$/i,
      );
      const prev = entries.at(-1);
      if (m && m[2].length <= 160 && entries.length < 80)
        entries.push({
          title: m[2].trim(),
          page: i + 1,
          ...(m[1] ? { date: m[1] } : {}),
        });
      else if (
        /^(?:associate|bachelor|master|doctor|certificate)\b/i.test(line) &&
        line.length <= 160 &&
        entries.length < 80
      )
        entries.push({ title: line, page: i + 1 });
      else if (
        prev &&
        prev.page === i + 1 &&
        /^(?:concentration|option|emphasis|program|track|specialization)\b/i.test(
          line,
        ) &&
        prev.title.length + line.length < 160
      )
        prev.title += " " + line;
    }
  }
  return entries;
}
