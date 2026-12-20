import { v, type Infer } from "convex/values";

export const steps = ["personal", "schools", "pathways", "documents"] as const;
export type Step = (typeof steps)[number];
export const step = v.union(
  v.literal("personal"),
  v.literal("schools"),
  v.literal("pathways"),
  v.literal("documents"),
);
export const address = v.object({
  street: v.string(),
  city: v.string(),
  state: v.string(),
  zip: v.string(),
});
export const personalFields = {
  givenName: v.string(),
  familyName: v.string(),
  preferredName: v.string(),
  phone: v.string(),
  dateOfBirth: v.string(),
  mailing: address,
  // null means the physical address follows the mailing address.
  physical: v.union(v.null(), address),
};
export const draftValidator = v.object({
  ...personalFields,
  schools: v.array(v.string()),
  pathways: v.array(v.string()),
});
export type Draft = Infer<typeof draftValidator>;
export const blankAddress = () => ({
  street: "",
  city: "",
  state: "",
  zip: "",
});
// Temporary catalog IDs keep these fictional interests independent of admissions policies.
export const schools = [
  { id: "pacific-grove", name: "Pacific Grove College" },
  { id: "canyon-hills", name: "Canyon Hills College" },
  { id: "juniper-valley", name: "Juniper Valley College" },
  { id: "bayview", name: "Bayview College" },
  { id: "mesa-verde", name: "Mesa Verde College" },
  { id: "redwood-coast", name: "Redwood Coast College" },
];
export const pathways = [
  {
    id: "adn",
    name: "Generic ADN",
    description: "Associate Degree in Nursing",
  },
  {
    id: "lvn-rn",
    name: "LVN to RN",
    description: "Licensed Vocational Nurse to Registered Nurse",
  },
];
export const maxBytes = 5 * 1024 * 1024;
export function validateDraft(
  data: Draft,
  requirePersonal: boolean,
  today: string,
) {
  const validList = (ids: string[], options: { id: string }[]) =>
    ids.length <= options.length &&
    new Set(ids).size === ids.length &&
    ids.every((id) => options.some((o) => o.id === id));
  if (!validList(data.schools, schools) || !validList(data.pathways, pathways))
    return "Check your school and pathway choices.";
  const lines = [data.mailing, ...(data.physical ? [data.physical] : [])];
  if (
    [
      data.givenName,
      data.familyName,
      data.preferredName,
      ...lines.flatMap((a) => Object.values(a)),
    ].some((s) => s.length > 160) ||
    data.phone.length > 32 ||
    data.dateOfBirth.length > 10
  )
    return "One or more fields are too long.";
  if (!requirePersonal) return null;
  if (!data.givenName.trim() || !data.familyName.trim())
    return "Enter your legal first and last names.";
  if (
    !/^[0-9 ()+.-]+$/.test(data.phone) ||
    !/^\d{7,15}$/.test(data.phone.replace(/\D/g, ""))
  )
    return "Enter a valid phone number.";
  const dob = new Date(data.dateOfBirth + "T00:00:00Z");
  if (
    !Number.isFinite(dob.valueOf()) ||
    dob.toISOString().slice(0, 10) !== data.dateOfBirth ||
    data.dateOfBirth >= today
  )
    return "Enter a valid date of birth in the past.";
  for (const a of lines) {
    if (!a.street.trim() || !a.city.trim() || !a.state.trim() || !a.zip.trim())
      return "Complete each address.";
    if (!/^\d{5}(-\d{4})?$/.test(a.zip.trim()))
      return "Enter a five-digit ZIP code or ZIP+4.";
  }
  return null;
}
