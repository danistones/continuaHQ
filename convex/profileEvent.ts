import { v, type Infer } from "convex/values";

// Coordinates are relative to the rendered PDF page, independent of zoom.
export const filePurpose = v.union(
  v.literal("preview"),
  v.literal("original"),
  v.literal("annotated"),
);
export type FilePurpose = Infer<typeof filePurpose>;
export const undoPeriod = 90_000;
export const documentEvent = v.object({
  key: v.string(),
  action: v.union(
    v.literal("comment"),
    v.literal("resolve"),
    v.literal("reopenNote"),
    v.literal("removeHighlight"),
    v.literal("restoreHighlight"),
    v.literal("resizeHighlight"),
    v.literal("highlight"),
    v.literal("deleteAnnotation"),
    v.literal("cancelDelete"),
    v.literal("deleted"),
    v.literal("redacted"),
    v.literal("approve"),
    v.literal("decline"),
    v.literal("clear"),
  ),
  noteRevision: v.optional(v.number()),
  message: v.optional(v.string()),
  area: v.optional(
    v.object({
      page: v.number(),
      left: v.number(),
      top: v.number(),
      width: v.number(),
      height: v.number(),
    }),
  ),
});
export type DocumentEvent = Infer<typeof documentEvent>;
export const eventTitles = {
  approve: "Pre-approved",
  decline: "Pre-declined",
  clear: "Reopened",
  comment: "Commented on",
  resolve: "Resolved a highlight on",
  reopenNote: "Reopened a highlight on",
  removeHighlight: "Removed a highlight from",
  restoreHighlight: "Restored a highlight on",
  resizeHighlight: "Resized a highlight on",
  highlight: "Highlighted",
  deleteAnnotation: "Scheduled removal on",
  cancelDelete: "Canceled removal on",
  deleted: "Deleted an annotation on",
  redacted: "Removed content on",
};
export function validEvent(e: DocumentEvent, pages: number) {
  if (e.action === "deleted" || e.action === "redacted") return false;
  if (e.action === "highlight" && !e.area) return false;
  if (
    e.action === "deleteAnnotation" ||
    e.action === "cancelDelete" ||
    e.action === "resolve" ||
    e.action === "reopenNote" ||
    e.action === "removeHighlight" ||
    e.action === "restoreHighlight"
  )
    return (
      Number.isSafeInteger(e.noteRevision) &&
      (e.noteRevision ?? 0) > 0 &&
      !e.area &&
      e.message === undefined
    );
  if (e.action === "resizeHighlight") {
    if (
      !Number.isSafeInteger(e.noteRevision) ||
      (e.noteRevision ?? 0) <= 0 ||
      !e.area ||
      e.message !== undefined
    )
      return false;
  } else if (e.noteRevision !== undefined) return false;
  const a = e.area;
  if (
    (e.message?.length ?? 0) > 1000 ||
    (["comment", "decline"].includes(e.action) && !e.message?.trim())
  )
    return false;
  if (e.action === "clear" && e.message) return false;
  return (
    !a ||
    ((e.action === "comment" ||
      e.action === "highlight" ||
      e.action === "resizeHighlight") &&
      Number.isSafeInteger(a.page) &&
      a.page >= 1 &&
      a.page <= pages &&
      [a.left, a.top, a.width, a.height].every(Number.isFinite) &&
      a.left >= 0 &&
      a.top >= 0 &&
      a.width > 0 &&
      a.height > 0 &&
      a.top + a.height <= 1 &&
      a.left + a.width <= 1)
  );
}
