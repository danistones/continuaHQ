import { phrase, normalizeText } from "../../program-review/evidenceRegions.ts";
// Only mark a single unambiguous text row on the recorded page. No inferred
// coordinates on image scans. Keep word boundaries around grades and numbers.
export type TextRun = {
  str: string;
  transform: number[];
  width: number;
  height: number;
};
export function locateRow(items: TextRun[], query: string, section?: "awards") {
  const re = phrase(query);
  if (!re) return;
  const lines = new Map<number, TextRun[]>();
  for (const item of items) {
    if (!item.str.trim() || item.transform[1] !== 0 || item.transform[2] !== 0)
      continue;
    const y = Math.round(item.transform[5]);
    const key = lines.has(y - 1) ? y - 1 : lines.has(y + 1) ? y + 1 : y;
    const group = lines.get(key) ?? [];
    group.push(item);
    lines.set(key, group);
  }
  const matches: TextRun[] = [];
  const posted: TextRun[] = [];
  let awardHeader: number | undefined;
  // The same degree can appear under declared majors and under posted
  // awards. Only disambiguate within a nearby, explicitly labeled block.
  for (const [y, line] of [...lines].sort(([a], [b]) => b - a)) {
    line.sort((a, b) => a.transform[4] - b.transform[4]);
    const text = normalizeText(line.map((i) => i.str).join(" "));
    if (section === "awards") {
      if (
        /^(?:(?:degrees?|certificates?|credentials?) (?:awarded|conferred)|awards? (?:earned|granted)|conferred degrees?)$/.test(
          text,
        )
      )
        awardHeader = y;
      else if (
        /\b(?:program history|coursework|academic history|transfer credit|in progress|intended major|declared major|program of study|concentration)\b/.test(
          text,
        )
      )
        awardHeader = undefined;
    }
    if (!re.test(text)) continue;
    matches.push(line[0]);
    if (awardHeader !== undefined && awardHeader - y <= line[0].height * 12)
      posted.push(line[0]);
  }
  if (posted.length === 1) return posted[0];
  if (matches.length === 1) return matches[0];
}
