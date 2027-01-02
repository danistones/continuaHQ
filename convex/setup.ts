import { v, type Infer } from "convex/values";
import {
  offerings,
  response,
  selectedPlans,
  validResponses,
  type ProgramRules,
} from "./intake.ts";
import { duplicateNameRows } from "./names.ts";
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
  // A missing override follows the student's current legal name.
  boxName: v.optional(v.string()),
  boxStreet: v.optional(v.string()),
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
  sciencePicks: v.optional(
    v.array(
      v.object({
        program: v.string(),
        key: v.string(),
        release: v.string(),
        source: v.optional(
          v.object({
            collegeId: v.string(),
            fileKey: v.optional(v.string()),
            uploadedAt: v.number(),
            index: v.number(),
          }),
        ),
      }),
    ),
  ),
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

// An empty string keeps an unfinished box selected when the draft resumes.
// A regular street has no box number at all.
export function poBoxNumber(line: string): string | null {
  const prefix =
    /^\s*(?:p\.?\s*o\.?|post\s+office)\s*box(?=\s|#|\d|$)\s*#?\s*/i;
  return prefix.test(line) ? line.replace(prefix, "") : null;
}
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
type Recipient = {
  firstName?: string;
  lastName?: string;
  preferredFirstName?: string;
  otherNames?: Draft["otherNames"];
};
export function legalName(person: Recipient) {
  return cleanText((person.firstName ?? "") + " " + (person.lastName ?? ""));
}
export function recipientNames(person: Recipient) {
  const names = [legalName(person)];
  if (person.preferredFirstName?.trim() && person.lastName?.trim())
    names.push(
      legalName({
        firstName: person.preferredFirstName,
        lastName: person.lastName,
      }),
    );
  for (const pair of person.otherNames ?? [])
    if (pair.firstName.trim() && pair.lastName.trim())
      names.push(legalName(pair));
  return [...new Set(names)];
}

export function addressLines(value: Draft["mailing"], person: Recipient) {
  const a = normalizeAddress(value);
  const box = poBoxNumber(a.street);
  const recipient = box === null ? "" : a.boxName || legalName(person);
  const street =
    box !== null && a.boxStreet ? a.boxStreet + " UNIT " + box : a.street;
  return [
    recipient,
    [street, a.unit].filter(Boolean).join(", "),
    [a.city, [a.state, a.zip].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", "),
  ].filter(Boolean);
}

export function normalizeAddress(value: Infer<typeof address>) {
  const unit = cleanText(value.unit ?? "");
  const box = poBoxNumber(value.street);
  const boxName = box === null ? "" : cleanText(value.boxName ?? "");
  const boxStreet = box === null ? "" : cleanText(value.boxStreet ?? "");
  return {
    ...(boxName ? { boxName } : {}),
    ...(boxStreet ? { boxStreet } : {}),
    street: cleanText(box === null ? value.street : "PO Box " + box),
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
  const errors = personalErrors(input, today, requireConsent, requirePersonal);
  return Object.values(errors)[0] ?? null;
}

// The client uses these keys to connect each error to the field. Check raw
// name indexes before normalization removes empty optional rows.
export function personalErrors(
  input: Draft,
  today: string,
  requireConsent = true,
  requirePersonal = true,
) {
  const errors: Record<string, string> = {};
  const data = normalizeDraft(input);
  const checkLength = (id: string, value: string, limit = 160) => {
    if (value.length > limit)
      errors[id] = "Use " + limit + " characters or fewer.";
  };
  for (const field of ["firstName", "lastName", "preferredFirstName"] as const)
    checkLength(field, data[field]);
  if (requirePersonal && !data.firstName)
    errors.firstName = "Enter your legal first name.";
  if (requirePersonal && !data.lastName)
    errors.lastName = "Enter your legal last name.";
  const repeats = new Set(duplicateNameRows(input));
  input.otherNames?.forEach((name, i) => {
    const first = cleanText(name.firstName),
      last = cleanText(name.lastName);
    checkLength("other-first-" + i, first);
    checkLength("other-last-" + i, last);
    if (!requirePersonal || (!first && !last)) return;
    if (!first || !last)
      errors[(first ? "other-last-" : "other-first-") + i] =
        "Enter both parts of this name or remove the row.";
    else if (repeats.has(i))
      errors["other-first-" + i] =
        "List each name once. This name is already included.";
  });
  checkLength("phone", data.phone, 32);
  if (requirePersonal && !validPhone(data.phone))
    errors.phone = data.phone
      ? "Use 10 digits or include an international country code."
      : "Enter your phone number.";
  checkLength("dateOfBirth", data.dateOfBirth, 10);
  const dob = new Date(data.dateOfBirth + "T00:00:00Z");
  if (
    requirePersonal &&
    (!Number.isFinite(dob.valueOf()) ||
      dob.toISOString().slice(0, 10) !== data.dateOfBirth ||
      data.dateOfBirth >= today)
  )
    errors.dateOfBirth = data.dateOfBirth
      ? "Enter a valid date of birth before today."
      : "Enter your date of birth.";
  for (const key of ["mailing", "physical"] as const) {
    const a = data[key];
    if (!a) continue;
    for (const [field, value] of Object.entries(a))
      checkLength(key + "-" + field, value, field === "boxName" ? 321 : 160);
    if (!requirePersonal) continue;
    const box = poBoxNumber(a.street);
    if (!a.street)
      errors[key + "-street"] =
        key === "mailing"
          ? "Enter your street address or PO Box."
          : "Enter your street address.";
    if (box !== null) {
      if (!/^(?=.*[0-9])[a-z0-9-]+$/i.test(box))
        errors[key + "-street"] =
          "Enter the PO Box number for your " + key + " address.";
      if (a.boxName && !recipientNames(data).includes(a.boxName))
        errors[key + "-boxName"] = "Choose a name listed on your profile.";
      if (a.boxStreet && poBoxNumber(a.boxStreet) !== null)
        errors[key + "-boxStreet"] =
          "Enter the post office street address without the box number.";
    }
    if (!a.city) errors[key + "-city"] = "Enter the city.";
    if (!states.has(a.state))
      errors[key + "-state"] = a.state
        ? "Use a two-letter state or territory code."
        : "Enter the state.";
    if (!/^\d{5}(-\d{4})?$/.test(a.zip))
      errors[key + "-zip"] = a.zip
        ? "Enter a five-digit ZIP code or ZIP+4."
        : "Enter the ZIP code.";
  }
  if (requirePersonal && requireConsent) {
    if (!data.contactConsent)
      errors.contactConsent = "Confirm contact permission to continue.";
    if (!data.documentConsent)
      errors.documentConsent =
        "Confirm document processing permission to continue.";
  }
  return errors;
}
