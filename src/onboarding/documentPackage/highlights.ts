import type { PDFPageProxy } from "pdfjs-dist";

type Course = {
  code: string;
  page: number;
  title?: string;
  term: string;
  grade?: string;
  campus: string;
  units: number;
};
type Box = { left: number; top: number; width: number; height: number };
type Region = Box & { page: number; term: string };
export type Selection = {
  course: Course;
  region?: Region;
  repeat?: boolean;
  requirement: string;
};
type Word = { text: string; left: number; right: number; y: number; h: number };
type Line = { words: Word[]; y: number };
type Candidate = { box: Box; words: string; term?: string };
const plain = (v: string) =>
  v
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
const codeKey = (v: string) =>
  plain(v)
    .replaceAll(" ", "")
    .replace(/([A-Z])0+(?=\d)/g, "$1");
const escapeCode = (v: string) => {
  const groups = codeKey(v).match(/[A-Z]+|\d+/g);
  if (
    !groups?.some((p) => /^\d/.test(p)) ||
    !groups.some((p) => /^[A-Z]/.test(p))
  )
    return;
  return new RegExp(
    "(?:^| )" +
      groups.map((p) => (/^\d/.test(p) ? "0*" + p : p)).join(" *") +
      "(?= |$)",
    "g",
  );
};
function valid(box: Box) {
  return (
    box.width > 0 &&
    box.height > 0 &&
    box.left >= 0 &&
    box.top >= 0 &&
    box.left + box.width <= 1.00001 &&
    box.top + box.height <= 1.00001
  );
}
export function selection(
  course: Course,
  requirement: string,
  reading: { regions?: Region[]; record?: { courses: Course[] } },
): Selection {
  const repeat =
    (reading.record?.courses ?? []).filter(
      (c) => c.page === course.page && codeKey(c.code) === codeKey(course.code),
    ).length > 1;
  const regions = (reading.regions ?? []).filter(
    (r) =>
      r.page === course.page &&
      codeKey(r.term) === codeKey(course.code) &&
      valid(r),
  );
  // A large OCR table region can't identify a single course.
  const region =
    !repeat && regions.length === 1 && regions[0].height <= 0.038
      ? regions[0]
      : undefined;
  return { course, requirement, repeat, region };
}
function groupLines(words: Word[]) {
  const lines: Line[] = [];
  for (const word of words.sort((a, b) => a.y - b.y || a.left - b.left)) {
    const line = lines.at(-1);
    if (
      !line ||
      Math.abs(line.y - word.y) > Math.min(word.h, line.words[0].h) * 0.32
    )
      lines.push({ words: [word], y: word.y });
    else line.words.push(word);
  }
  return lines;
}

function candidates(
  lines: Line[],
  pick: Selection,
  width: number,
  height: number,
) {
  const pattern = escapeCode(pick.course.code);
  if (!pattern) return [];
  const found: Candidate[] = [];
  const termHeaders: { x: number; term: string }[] = [];
  for (const line of lines) {
    const words = line.words.sort((a, b) => a.left - b.left);
    const full = plain(words.map((w) => w.text).join(" "));
    const term = full.match(
      /\b(?:FALL|SPRING|SUMMER|WINTER)\s*20\d\d\b|\b20\d\d\s*(?:FALL|SPRING|SUMMER|WINTER)\b/g,
    );
    if (term?.length === 1)
      termHeaders.push({ x: words[0].left, term: term[0] });
    // Locate the span of the code first. A second transcript column must never
    // be highlighted simply because it shares a baseline with the first one.
    for (const m of full.matchAll(pattern)) {
      const start = m.index! + m[0].length - m[0].trimStart().length;
      let offset = 0,
        first = 0;
      for (let i = 0; i < words.length; i++) {
        const token = plain(words[i].text);
        if (!token) continue;
        if (offset + token.length > start) {
          first = i;
          break;
        }
        offset += token.length + 1;
      }
      const head = words[first],
        end = Math.min(width, head.left + width * 0.94);
      let last = first;
      for (let i = first + 1; i < words.length; i++) {
        const w = words[i];
        if (
          w.left >= end ||
          (w.left > width * 0.49 &&
            head.left < width * 0.42 &&
            /^[A-Z]{2,}(?:\s*[-.]?\s*\d|$)/.test(w.text.trim()) &&
            /\d/.test(w.text + (words[i + 1]?.text ?? "")) &&
            w.left - words[i - 1].right > head.h * 1.4)
        )
          break;
        last = i;
      }
      const label = plain(
        words
          .slice(first, last + 1)
          .map((w) => w.text)
          .join(" "),
      );
      if (!label.match(pattern)) continue;
      // A code in a transfer note, legend or prerequisite description is not a grade row.
      if (
        /\b(?:PREREQUISITE|EQUIVALENT TO|EQUIVALENCY FOR|SEE ALSO)\b/.test(
          full.slice(0, start),
        )
      )
        continue;
      const h = head.h,
        top = Math.max(0, line.y - 1.04 * h),
        left = Math.max(0, head.left - h * 0.45);
      const right = Math.min(width, words[last].right + h * 0.55);
      const box = {
        left: left / width,
        top: top / height,
        width: (right - left) / width,
        height: (Math.min(height, line.y + h * 0.32) - top) / height,
      };
      if (!valid(box) || box.height > 0.055) continue;
      const header = termHeaders.findLast(
        (t) => t.x <= head.left + width * 0.16,
      );
      found.push({ box, words: label, term: header?.term });
    }
  }
  return found;
}

const termKey = (s: string) =>
  plain(s)
    .replace(/20\d\d/g, "")
    .trim() + s.match(/20\d\d/)?.[0];
export function locateRows(
  words: Word[],
  width: number,
  height: number,
  picks: Selection[],
) {
  const lines = groupLines(words);
  return picks.map((pick) => {
    const matches = candidates(lines, pick, width, height);
    let match = matches.length === 1 && !pick.repeat ? matches[0] : undefined;
    if (!match && pick.course.term) {
      const byTerm = matches.filter(
        (m) => m.term && termKey(m.term) === termKey(pick.course.term),
      );
      if (byTerm.length === 1) match = byTerm[0];
    }
    if (!match && matches.length > 1 && pick.course.title) {
      const title = plain(pick.course.title);
      const byTitle = matches.filter(
        (m) => title.length >= 7 && m.words.includes(title),
      );
      if (byTitle.length === 1) match = byTitle[0];
    }
    const box = match?.box ?? (matches.length === 0 ? pick.region : undefined);
    return { pick, box };
  });
}
export async function pageMarks(page: PDFPageProxy, picks: Selection[]) {
  const mine = picks.filter((p) => p.course.page === page.pageNumber);
  if (!mine.length) return [];
  const viewport = page.getViewport({ scale: 1 });
  const words: Word[] = [];
  try {
    const { items } = await page.getTextContent();
    const [a, b, c, d] = viewport.transform;
    for (const item of items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const [xx, xy, , , x, y] = item.transform;
      const [left, baseline] = viewport.convertToViewportPoint(x, y);
      if (
        a * xx + c * xy <= 0 ||
        Math.abs(b * xx + d * xy) > 0.2 ||
        item.height <= 0
      )
        continue;
      words.push({
        text: item.str,
        left,
        right: left + item.width * viewport.scale,
        y: baseline,
        h: item.height * viewport.scale,
      });
    }
  } catch {
    /* Scans may have only Reducto's row coordinates. */
  }
  return locateRows(words, viewport.width, viewport.height, mine);
}
