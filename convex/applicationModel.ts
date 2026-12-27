import { v, type Infer } from "convex/values";
import { response } from "./intake.ts";

export const applicationForm = v.object({
  studentNumber: v.string(),
  attendedOn: v.string(),
  extras: v.array(v.string()),
});
export type Form = Infer<typeof applicationForm>;
export const emptyForm: Form = {
  studentNumber: "",
  attendedOn: "",
  extras: [],
};
const condition = v.object({
  title: v.string(),
  detail: v.string(),
  course: v.optional(
    v.object({
      source: v.string(),
      matched: v.boolean(),
      rule: v.string(),
      note: v.string(),
    }),
  ),
  state: v.union(
    v.literal("matched"),
    v.literal("review"),
    v.literal("blocked"),
  ),
});
export type Condition = Infer<typeof condition>;
export const packet = v.object({
  program: v.string(),
  college: v.string(),
  pathway: v.string(),
  cohort: v.string(),
  opens: v.string(),
  closes: v.string(),
  zone: v.string(),
  ruleRevision: v.number(),
  deadlineRevision: v.number(),
  guideDigest: v.optional(v.string()),
  instructionsUrl: v.optional(v.string()),
  applicant: v.object({
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    mailing: v.string(),
  }),
  form: applicationForm,
  sessionRecorded: v.optional(v.literal(true)),
  questions: v.array(v.string()),
  responses: v.array(response),
  conditions: v.array(condition),
  metrics: v.optional(
    v.array(
      v.object({
        title: v.string(),
        value: v.string(),
        points: v.union(v.number(), v.null()),
        maximum: v.number(),
        provisional: v.boolean(),
      }),
    ),
  ),
  notices: v.array(v.string()),
  files: v.array(
    v.object({
      key: v.string(),
      name: v.string(),
      title: v.string(),
      uploadedAt: v.number(),
    }),
  ),
  score: v.union(
    v.null(),
    v.object({
      documented: v.number(),
      projected: v.number(),
      maximum: v.number(),
    }),
  ),
});
export type Packet = Infer<typeof packet>;
export const attestation =
  "I confirm that my information and coursework are complete and accurate. I authorize this program’s admissions staff to review my application and the listed PDFs. A submitted copy stays on file even if I change my profile or remove an upload.";
export function calendarDay(time: number, zone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(time);
}
export function phase(today: string, opens: string, closes: string) {
  return today < opens ? "Upcoming" : today > closes ? "Closed" : "Open";
}
