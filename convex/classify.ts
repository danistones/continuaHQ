import { ConvexError } from "convex/values";
import type { Reading } from "./readings.ts";

// Match content independently of the selected slot. A layout can identify a
// transcript even when we cannot safely calculate individual course grades.
export function classify(pages: string[], reading: Reading, slot: string) {
  const text = pages.join("\n").replace(/\s+/g, " ");
  if (!text.trim() || reading.method === "unreadable")
    throw new ConvexError("We couldn’t read this PDF. Try a clearer copy.");
  const report =
    /\bATI\s+TEAS\b|\bTEAS\s+(?:Version\s*)?7\b/i.test(text) &&
    /\b(?:score report|individual performance profile|assessment date|adjusted individual total score|total score|test date)\b|\d(?:\.\d+)?\s*%/i.test(
      text,
    );
  const highSchool =
    /\b(?:high school|secondary school)\s+(?:(?:unofficial|official|academic)\s+)?transcript\b/i.test(
      text,
    );
  const academic =
    !!reading.record &&
    ["lbcc", "district", "ucla", "college"].includes(reading.record.kind);
  const hasTitle =
    /\btranscript\b|beginning of credit record|university of california, los angeles/i.test(
      text.replace(
        /\b(?:view (?:unofficial |official )?transcript|(?:official )?transcript requests?)\b/gi,
        "",
      ),
    );
  const hasCourse = /\b[A-Z]{2,} [A-Z]?\d{1,4}[A-Z]?\b/.test(text);
  const hasTerm = /\b(?:fall|spring|summer|winter|semester|quarter)\b/i.test(
    text,
  );
  const hasTotals =
    /\b(?:GPA|grade points?|quality points?|cum totals?)\b\s*:?\s*\d/i.test(
      text,
    );
  const transcript =
    (academic && !highSchool) ||
    (!highSchool &&
      hasTitle &&
      ((hasCourse &&
        hasTerm &&
        /\b(?:college|university|district)\b/i.test(text)) ||
        (hasTotals &&
          /\b(?:units?|credits?|semester|quarter|undergraduate|course|cum totals?)\b/i.test(
            text,
          ))));
  if (report && transcript)
    throw new ConvexError(
      "Upload the transcript and TEAS report as separate PDFs.",
    );
  if (
    slot === "teas" &&
    (!report ||
      reading.record?.kind !== "teas" ||
      !reading.record.exams?.length)
  )
    throw new ConvexError(
      "Choose an ATI TEAS score report showing the test date and score.",
    );
  if (
    slot === "school" &&
    (!transcript || report || reading.record?.kind === "schedule")
  )
    throw new ConvexError(
      "Choose a college transcript showing academic credit. Schedules and test reports don’t count.",
    );
  if (slot === "supplemental" && (report || transcript))
    throw new ConvexError(
      report
        ? "Use the TEAS report upload above."
        : "Add this PDF under College transcripts.",
    );
  return reading;
}
