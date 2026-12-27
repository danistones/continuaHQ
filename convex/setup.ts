import { v, type Infer } from "convex/values";
import {
  offerings,
  response,
  selectedPlans,
  validResponses,
  type ProgramRules,
} from "./intake.ts";
import { duplicateName } from "./names.ts";
import { schools } from "./adnSchools.ts";

export const steps = [
  "personal-information",
  "colleges",
  "pathways",
  "documents",
  "review",
] as const;
export type Step = (typeof steps)[number];
export function canonicalStep(
  value: Step | "personal" | "schools" | undefined,
): Step {
  return value === "schools"
    ? "colleges"
    : !value || value === "personal"
      ? "personal-information"
      : value;
}
export const step = v.union(
  v.literal("personal-information"),
  v.literal("colleges"),
  v.literal("personal"),
  v.literal("schools"),
  v.literal("pathways"),
  v.literal("documents"),
  v.literal("review"),
);
export const address = v.object({
  street: v.string(),
  unit: v.optional(v.string()),
  city: v.string(),
  state: v.string(),
  zip: v.string(),
});
export const personalFields = {
  contactConsent: v.boolean(),
  documentConsent: v.optional(v.boolean()),
  firstName: v.string(),
  lastName: v.string(),
  preferredFirstName: v.string(),
  otherNames: v.optional(
    v.array(v.object({ firstName: v.string(), lastName: v.string() })),
  ),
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
  cohorts: v.optional(
    v.array(v.object({ program: v.string(), name: v.string() })),
  ),
  responses: v.optional(v.array(response)),
});
export type Draft = Infer<typeof draftValidator>;
export const blankAddress = () => ({
  street: "",
  city: "",
  state: "",
  zip: "",
});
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

export const cleanText = (s: string) =>
  s.normalize("NFC").trim().replace(/\s+/gu, " ");
// Preserve intentional capitalization, including names like de la Cruz
// and McDonald. Only suggest casing for uniformly typed names.
export function formatLegalName(value: string) {
  const name = cleanText(value);
  if (name !== name.toLowerCase() && name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s'’\p{Pd}])\p{L}/gu, (start) => start.toUpperCase());
}

export function formatPhoneInput(value: string) {
  // Do not reinterpret a partial country code or discard extra digits.
  if (!/^[\d ().-]+$/.test(value)) return displayPhone(value);
  const digits = value.replace(/\D/g, "");
  if (digits.length > 10 || digits.startsWith("1")) return displayPhone(value);
  if (digits.length <= 3) return digits;
  const area = "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6);
  return digits.length > 6 ? area + "-" + digits.slice(6) : area;
}
export const formatZip = (s: string) =>
  cleanText(s).replace(/^(\d{5})[ -]?(\d{4})$/, "$1-$2");
const states = new Set(
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP FM MH PW".split(
    " ",
  ),
);

// Keep incomplete numbers editable. Store complete numbers with the country code.
export function canonicalPhone(input: string) {
  const value = cleanText(input);
  if (!/^\+?[\d .()-]+$/.test(value)) return value;
  const digits = value.replace(/\D/g, "");
  if (value.startsWith("+")) return "+" + digits;
  if (digits.length === 10) return "+1" + digits;
  if (digits.length === 11 && digits[0] === "1") return "+" + digits;
  return value;
}
export const validPhone = (phone: string) =>
  /^\+(?:1\d{10}|[2-9]\d{7,14})$/.test(phone);
export function displayPhone(input: string) {
  return canonicalPhone(input).replace(
    /^\+1(\d{3})(\d{3})(\d{4})$/,
    "($1) $2-$3",
  );
}
export function normalizeAddress(value: Infer<typeof address>) {
  const unit = cleanText(value.unit ?? "");
  return {
    street: cleanText(value.street),
    ...(unit ? { unit } : {}),
    city: cleanText(value.city),
    state: cleanText(value.state).toUpperCase(),
    zip: formatZip(value.zip),
  };
}
export function normalizeDraft(data: Draft): Draft {
  return {
    ...data,
    firstName: cleanText(data.firstName),
    lastName: cleanText(data.lastName),
    preferredFirstName: cleanText(data.preferredFirstName),
    ...(data.otherNames !== undefined
      ? {
          otherNames: data.otherNames
            .map((n) => ({
              firstName: cleanText(n.firstName),
              lastName: cleanText(n.lastName),
            }))
            .filter((n) => n.firstName || n.lastName),
        }
      : {}),
    phone: canonicalPhone(data.phone),
    dateOfBirth: data.dateOfBirth.trim(),
    mailing: normalizeAddress(data.mailing),
    physical: data.physical ? normalizeAddress(data.physical) : null,
  };
}
export function validateDraft(
  input: Draft,
  requirePersonal: boolean,
  today: string,
  requireConsent = requirePersonal,
  rules?: ProgramRules,
) {
  const data = normalizeDraft(input);
  const validList = (ids: string[], options: { id: string }[]) =>
    ids.length <= options.length &&
    new Set(ids).size === ids.length &&
    ids.every((id) => options.some((o) => o.id === id));
  if (
    !validList(data.schools, schools) ||
    (data.responses === undefined
      ? !validList(data.pathways, pathways)
      : !validList(data.pathways, offerings(data.schools)) ||
        !validResponses(selectedPlans(data, rules), data.responses))
  )
    return "Check your school and pathway choices.";
  if (
    data.cohorts &&
    (!validList(
      data.cohorts.map((c) => c.program),
      data.pathways.map((id) => ({ id })),
    ) ||
      data.cohorts.some(
        (c) => !c.name.trim() || c.name.length > 80 || !c.program.includes(":"),
      ))
  )
    return "Choose one cohort for each selected pathway.";
  const lines = [data.mailing, ...(data.physical ? [data.physical] : [])];
  if (
    [
      data.firstName,
      data.lastName,
      data.preferredFirstName,
      ...(data.otherNames ?? []).flatMap((n) => [n.firstName, n.lastName]),
      ...lines.flatMap((a) => Object.values(a)),
    ].some((s) => s.length > 160) ||
    data.phone.length > 32 ||
    data.dateOfBirth.length > 10
  )
    return "One or more fields are too long.";
  if (!requirePersonal) return null;
  if (!data.firstName || !data.lastName)
    return "Enter your legal first and last names.";
  if (data.otherNames?.some((n) => !n.firstName || !n.lastName))
    return "Enter both parts of each other name or remove the unused row.";
  if (duplicateName(data))
    return "List each name once. Your legal and preferred names are already checked.";
  if (!validPhone(data.phone))
    return "Enter a 10-digit phone number or include an international country code.";
  const dob = new Date(data.dateOfBirth + "T00:00:00Z");
  if (
    !Number.isFinite(dob.valueOf()) ||
    dob.toISOString().slice(0, 10) !== data.dateOfBirth ||
    data.dateOfBirth >= today
  )
    return "Enter a valid date of birth in the past.";
  for (const a of lines) {
    if (!a.street || !a.city || !a.state || !a.zip)
      return "Complete each address.";
    if (!states.has(a.state))
      return "Enter the two-letter state or territory code.";
    if (!/^\d{5}(-\d{4})?$/.test(a.zip))
      return "Enter a five-digit ZIP code or ZIP+4.";
  }
  if (requireConsent && !data.contactConsent)
    return "Confirm that Continua may contact you by email or phone to continue.";
  if (requireConsent && !data.documentConsent)
    return "Please accept the document processing terms in Personal information.";
  return null;
}
