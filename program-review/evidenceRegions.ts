import type { Reading } from "../convex/readings.ts";

// Search keys come only from structured observations. Do not persist OCR text,
// document identifiers, or arbitrary text snippets from unrelated blocks.
export const clueTerms: Record<string, string> = {
  financial: "FAFSA",
  veteran: "honorable",
  language: "fluent",
  certificate: "certified",
  disability: "DSPS",
  foster: "foster",
  repeat: "application receipt",
  dependent: "Cal Vet",
};
export function normalizeText(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\.(?=\D|$)/g, " ")
    .replace(/[^\p{L}\p{N}.]+/gu, " ")
    .trim();
}
export function phrase(query: string) {
  const needle = normalizeText(query);
  if (!needle) return;
  const escaped = needle.replaceAll(".", "\\.").replaceAll(" ", "\\s*");
  return new RegExp(
    "(?:^| )" +
      escaped +
      (/^\d+$/.test(needle) ? "(?:\\.0+)?" : "") +
      "(?: |$)",
  );
}
type Box = {
  page: number;
  top: number;
  left: number;
  width: number;
  height: number;
};
type Chunk = { blocks: { type: string; content: string; bbox?: Box }[] };
export function evidenceRegions(read: Reading, chunks: Chunk[]) {
  const candidates = [
    ...(read.record?.courses ?? []).map((c) => ({
      page: c.page,
      term: c.code,
    })),
    ...(read.record?.exams ?? []).map((c) => ({
      page: c.page,
      term: String(c.score),
    })),
    ...(read.record?.awards ?? []).map((a) => ({
      page: a.page,
      term: a.title,
    })),
    ...read.clues.map((c) => ({
      page: c.page,
      term: c.hours !== undefined ? String(c.hours) : clueTerms[c.kind],
    })),
  ];
  const blocks = chunks
    .flatMap((c) => c.blocks)
    .filter((b) => b.type !== "Figure" && b.bbox)
    .map((b) => ({ box: b.bbox!, text: normalizeText(b.content) }));
  const regions: NonNullable<Reading["regions"]> = [];
  for (const { page, term } of candidates) {
    const re = term && phrase(term);
    if (
      !re ||
      term.length > 100 ||
      regions.some((r) => r.page === page && r.term === term)
    )
      continue;
    const matches = blocks.filter(
      (b) => b.box.page === page && re.test(b.text),
    );
    if (matches.length !== 1) continue;
    const { top, left, width, height } = matches[0].box;
    if (!(
      top >= 0 &&
      left >= 0 &&
      width > 0 &&
      height > 0 &&
      height < 0.38 &&
      top + height <= 1 &&
      left + width <= 1
    ))
      continue;
    regions.push({ page, term, top, left, width, height });
    if (regions.length === 100) break;
  }
  return regions;
}
