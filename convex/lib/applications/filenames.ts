/**
 * Deterministic export filenames. Original uploads stay unchanged.
 * Unknown name or document kind blocks the export instead of guessing.
 */

export type FilenameCase = "preserve" | "upper" | "lower";

export type FilenamePolicy = {
  template: string;
  caseStyle: FilenameCase;
  maxLength: number;
};

export type FilenameResult =
  | { ok: true; filename: string }
  | { ok: false; reason: string };

const RESERVED = new Set([
  "con",
  "prn",
  "aux",
  "nul",
  "com1",
  "com2",
  "com3",
  "com4",
  "lpt1",
  "lpt2",
  "lpt3",
]);

export function splitDisplayName(displayName: string): { firstName: string; lastName: string } | null {
  const parts = displayName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) return null;
  if (parts.length === 1) return { firstName: parts[0], lastName: parts[0] };
  return { firstName: parts[0], lastName: parts[parts.length - 1] };
}

export function sanitizeFilenamePart(value: string): string {
  const cleaned = value
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[\\/]/g, "")
    .replace(/\.\./g, "")
    .replace(/[<>:"|?*]/g, "")
    .replace(/\s+/g, "")
    .trim();
  return cleaned;
}

function applyCase(value: string, caseStyle: FilenameCase): string {
  if (caseStyle === "upper") return value.toLocaleUpperCase("en-US");
  if (caseStyle === "lower") return value.toLocaleLowerCase("en-US");
  return value;
}

function extensionOf(originalName: string): string | null {
  const base = originalName.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return null;
  const ext = sanitizeFilenamePart(base.slice(dot + 1)).toLowerCase();
  return ext.length > 0 ? ext : null;
}

export function buildExportFilename(input: {
  displayName: string;
  documentKind: string;
  originalName: string;
  policy: FilenamePolicy;
  existingNames?: string[];
}): FilenameResult {
  const names = splitDisplayName(input.displayName);
  if (!names) {
    return { ok: false, reason: "A name is required before an export filename can be made." };
  }
  const kind = sanitizeFilenamePart(input.documentKind);
  if (!kind) {
    return { ok: false, reason: "The document kind is unknown, so the filename is blocked." };
  }
  const lastName = sanitizeFilenamePart(names.lastName);
  const first = sanitizeFilenamePart(names.firstName);
  const firstInitial = first.slice(0, 1);
  if (!lastName || !firstInitial) {
    return { ok: false, reason: "The name cannot be used in a filename after sanitizing." };
  }
  const extension = extensionOf(input.originalName);
  if (!extension) {
    return { ok: false, reason: "The uploaded file needs an extension before it can be named." };
  }

  let filename = input.policy.template
    .replaceAll("{lastName}", lastName)
    .replaceAll("{firstInitial}", firstInitial)
    .replaceAll("{firstName}", first)
    .replaceAll("{documentKind}", kind)
    .replaceAll("{extension}", extension);

  filename = applyCase(filename, input.policy.caseStyle);
  filename = filename.replace(/[\\/]/g, "").replace(/\.\./g, "");
  if (!filename || filename.startsWith(".")) {
    return { ok: false, reason: "The filename template produced an unsafe name." };
  }

  const stem = filename.includes(".") ? filename.slice(0, filename.lastIndexOf(".")) : filename;
  if (RESERVED.has(stem.toLowerCase())) {
    filename = `file_${filename}`;
  }

  if (filename.length > input.policy.maxLength) {
    const ext = `.${extension}`;
    const keep = Math.max(1, input.policy.maxLength - ext.length);
    filename = `${filename.slice(0, keep)}${ext}`.slice(0, input.policy.maxLength);
  }

  const taken = new Set((input.existingNames ?? []).map((name) => name.toLowerCase()));
  if (taken.has(filename.toLowerCase())) {
    const extIndex = filename.lastIndexOf(".");
    const base = extIndex >= 0 ? filename.slice(0, extIndex) : filename;
    const ext = extIndex >= 0 ? filename.slice(extIndex) : "";
    let n = 2;
    let candidate = `${base}_${n}${ext}`;
    while (taken.has(candidate.toLowerCase())) {
      n += 1;
      candidate = `${base}_${n}${ext}`;
    }
    filename = candidate;
  }

  if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return { ok: false, reason: "The filename was rejected because it could leave the pack folder." };
  }

  return { ok: true, filename };
}

export function packEntryName(filename: string): FilenameResult {
  const safe = filename.replace(/\\/g, "/");
  if (safe.includes("..") || safe.startsWith("/") || safe.includes("/")) {
    return { ok: false, reason: "Pack entries cannot include a path." };
  }
  return { ok: true, filename: safe };
}
