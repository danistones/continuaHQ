// Stored ZIP entries with UTF-8 filenames and CRC32 for packets and Excel workbooks.
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export async function zipArchive(
  files: { name: string; at: number }[],
  read: (i: number) => Promise<ArrayBuffer>,
  validName: (key: string) => boolean,
) {
  if (!files.length || files.length > 65535)
    throw Error("Check the document count.");
  const names = new Set<string>(),
    parts: BlobPart[] = [],
    directory: BlobPart[] = [];
  let offset = 0,
    length = 0;
  for (const [i, file] of files.entries()) {
    const key = file.name.normalize("NFKC").toLowerCase();
    const name = new TextEncoder().encode(file.name);
    if (
      names.has(key) ||
      name.length > 255 ||
      !validName(key) ||
      key.split("/").some((segment) => segment === "." || segment === "..")
    )
      throw Error("Check document names.");
    names.add(key);
    const bytes = new Uint8Array(await read(i));
    if (
      !bytes.length ||
      offset + length + bytes.length + 76 + name.length * 2 > 0xffffffff
    )
      throw Error("Check document sizes.");
    let crc = 0xffffffff;
    for (const byte of bytes) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
    const date = new Date(file.at);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x800, true);
    local.setUint16(
      10,
      (date.getUTCHours() << 11) |
        (date.getUTCMinutes() << 5) |
        (date.getUTCSeconds() >> 1),
      true,
    );
    local.setUint16(
      12,
      (Math.max(0, date.getUTCFullYear() - 1980) << 9) |
        ((date.getUTCMonth() + 1) << 5) |
        date.getUTCDate(),
      true,
    );
    local.setUint32(14, ~crc, true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, name.length, true);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer, 4), 6);
    entry.setUint32(42, offset, true);
    parts.push(local.buffer, name, new Blob([bytes]));
    directory.push(entry.buffer, name);
    offset += 30 + name.length + bytes.length;
    length += 46 + name.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, length, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end.buffer], {
    type: "application/zip",
  });
}
