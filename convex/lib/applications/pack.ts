import { buildExportFilename, packEntryName, type FilenameCase } from "./filenames";

export type PackDocument = {
  kind: string;
  originalName: string;
  content: string;
  contentHash: string;
};

export type PackEntry = {
  kind: string;
  originalName: string;
  exportName: string;
  contentHash: string;
  content: string;
};

export type PackPreview =
  | {
      ok: true;
      bundleKind: "zip" | "separate";
      entries: PackEntry[];
      blocked: string[];
    }
  | { ok: false; reason: string };

export function previewPack(input: {
  displayName: string;
  documents: PackDocument[];
  template: string;
  caseStyle: FilenameCase;
  bundleKind: "zip" | "separate";
}): PackPreview {
  if (input.documents.length === 0) {
    return { ok: true, bundleKind: input.bundleKind, entries: [], blocked: [] };
  }
  const entries: PackEntry[] = [];
  const blocked: string[] = [];
  const used: string[] = [];
  for (const document of input.documents) {
    const named = buildExportFilename({
      displayName: input.displayName,
      documentKind: document.kind,
      originalName: document.originalName,
      policy: { template: input.template, caseStyle: input.caseStyle, maxLength: 80 },
      existingNames: used,
    });
    if (!named.ok) {
      blocked.push(`${document.originalName}: ${named.reason}`);
      continue;
    }
    const safe = packEntryName(named.filename);
    if (!safe.ok) {
      blocked.push(`${document.originalName}: ${safe.reason}`);
      continue;
    }
    used.push(safe.filename);
    entries.push({
      kind: document.kind,
      originalName: document.originalName,
      exportName: safe.filename,
      contentHash: document.contentHash,
      content: document.content,
    });
  }
  return { ok: true, bundleKind: input.bundleKind, entries, blocked };
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value: number): Uint8Array {
  return new Uint8Array([value & 255, (value >>> 8) & 255]);
}

function u32(value: number): Uint8Array {
  return new Uint8Array([value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Uncompressed ZIP. Names are already sanitized pack entries. */
export function buildZip(entries: PackEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.exportName);
    const data = encoder.encode(entry.content);
    const crc = crc32(data);
    const local = concat([
      new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      name,
      data,
    ]);
    const central = concat([
      new Uint8Array([0x50, 0x4b, 0x01, 0x02]),
      u16(20),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      name,
    ]);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralDir = concat(centrals);
  const end = concat([
    new Uint8Array([0x50, 0x4b, 0x05, 0x06]),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(centralDir.length),
    u32(offset),
    u16(0),
  ]);
  return concat([...locals, centralDir, end]);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
