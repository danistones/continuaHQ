import { v, type Infer } from "convex/values";
import { ConvexError } from "convex/values";

// Student-provided observations, never an official admissions decision.
// Keep structured facts and a holder name when labeled, never raw OCR or ID numbers.
const page = v.number(),
  optionalPage = v.optional(page);
const academic = v.object({
  kind: v.union(
    v.literal("college"),
    v.literal("lbcc"),
    v.literal("district"),
    v.literal("ucla"),
    v.literal("schedule"),
    v.literal("teas"),
  ),
  courses: v.array(
    v.object({
      campus: v.string(),
      code: v.string(),
      title: v.optional(v.string()),
      term: v.string(),
      units: v.number(),
      grade: v.optional(v.string()),
      inProgress: v.optional(v.boolean()),
      page,
    }),
  ),
  campuses: v.optional(v.array(v.string())),
  total: v.optional(v.object({ points: v.number(), units: v.number(), page })),
  unitSystem: v.optional(v.union(v.literal("quarter"), v.literal("semester"))),
  transfers: v.optional(v.array(v.object({ campus: v.string(), page }))),
  noAwardPage: optionalPage,
  checkAwardPage: optionalPage,
  repeatPage: optionalPage,
  awards: v.optional(
    v.array(
      v.object({
        title: v.string(),
        date: v.string(),
        page,
        level: v.union(
          v.literal("MS"),
          v.literal("AS"),
          v.literal("BS"),
          v.literal("certificate"),
          v.literal("other"),
        ),
        field: v.union(
          v.literal("healthcare"),
          v.literal("unknown"),
          v.literal("other"),
        ),
      }),
    ),
  ),
  exams: v.optional(
    v.array(v.object({ date: v.string(), score: v.number(), page })),
  ),
});
export const reading = v.object({
  consent: v.optional(
    v.object({
      version: v.union(v.literal("reducto-v1"), v.literal("account-v2")),
      at: v.number(),
    }),
  ),
  method: v.union(
    v.literal("reducto"),
    v.literal("text"),
    v.literal("ocr"),
    v.literal("unreadable"),
  ),
  pages: v.number(),
  issuer: v.optional(v.string()),
  regions: v.optional(
    v.array(
      v.object({
        page,
        term: v.string(),
        top: v.number(),
        left: v.number(),
        width: v.number(),
        height: v.number(),
      }),
    ),
  ),
  holder: v.optional(v.string()),
  alternateName: v.optional(v.boolean()),
  history: v.optional(
    v.array(
      v.object({ title: v.string(), page, date: v.optional(v.string()) }),
    ),
  ),
  completion: v.optional(
    v.object({
      page,
      provider: v.optional(v.string()),
      title: v.optional(v.string()),
    }),
  ),
  // Course certificates are distinct from an awarded healthcare credential.
  certificates: v.optional(v.array(v.object({ course: v.string(), page }))),
  record: v.optional(academic),
  clues: v.array(
    v.object({
      kind: v.union(
        v.literal("veteran"),
        v.literal("hours"),
        v.literal("foster"),
        v.literal("certificate"),
        v.literal("financial"),
        v.literal("language"),
        v.literal("disability"),
        v.literal("dependent"),
        v.literal("repeat"),
        v.literal("school"),
        v.literal("license"),
      ),
      page,
      hours: v.optional(v.number()),
    }),
  ),
});
export type Reading = Infer<typeof reading>;
export function validateReading(r: Reading, slot: string) {
  const a = r.record;
  const invalid = () => {
    throw new ConvexError("Check this file and upload it again.");
  };
  if (
    !Number.isInteger(r.pages) ||
    r.pages < 0 ||
    r.pages > 40 ||
    r.clues.length > 24 ||
    (r.certificates &&
      (slot !== "supplemental" || r.certificates.length > 8)) ||
    (r.method === "unreadable" ? a || r.clues.length || r.pages : !r.pages) ||
    (a &&
      ((a.kind === "schedule") !== (slot === "supplemental") ||
        (a.kind === "schedule" &&
          (!a.courses.length ||
            a.total ||
            a.awards ||
            a.exams ||
            r.clues.length ||
            r.certificates ||
            a.courses.some((c) => c.grade || !c.units))) ||
        (a.kind === "teas") !== (slot === "teas") ||
        a.courses.length > 300)) ||
    (slot !== "supplemental" && r.clues.length)
  )
    invalid();
  const inRange = (x: number, max: number) =>
    Number.isFinite(x) && x >= 0 && x <= max;
  const check = (obj: unknown): void => {
    if (
      typeof obj === "string" &&
      (obj.length > 160 || /[\u0000-\u001f]/.test(obj))
    )
      invalid();
    if (typeof obj === "number" && !inRange(obj, 100000)) invalid();
    if (obj && typeof obj === "object")
      for (const [key, value] of Object.entries(obj)) {
        if (
          /page$/i.test(key) &&
          (!Number.isInteger(value) || value < 1 || value > r.pages)
        )
          invalid();
        check(value);
      }
  };
  const { consent, ...observations } = r;
  if (
    (r.method === "reducto") !== !!consent ||
    (consent && (!Number.isSafeInteger(consent.at) || consent.at <= 0))
  )
    invalid();
  check(observations);
  if (
    JSON.stringify(r).length > 60000 ||
    (r.regions &&
      (r.regions.length > 100 ||
        r.regions.some(
          (b) =>
            !(
              b.height > 0 &&
              b.height < 0.38 &&
              b.width > 0 &&
              b.top + b.height <= 1 &&
              b.left + b.width <= 1
            ),
        ))) ||
    a?.courses.some(
      (c) =>
        !inRange(c.units, 50) ||
        c.code.length > 40 ||
        (c.grade && !/^[A-Z]{1,3}[+-]?$/.test(c.grade)),
    ) ||
    a?.exams?.some((e) => !inRange(e.score, 100)) ||
    (a?.total && (!a.total.units || a.total.points > a.total.units * 4.5)) ||
    r.clues.some(
      (c) =>
        c.hours !== undefined &&
        (c.kind !== "hours" || !Number.isInteger(c.hours)),
    )
  )
    invalid();
}
