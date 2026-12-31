import { zipArchive } from "../archive.ts";
// PDF streams are already compressed. Store each file without recompression
// and assemble the archive as Blob parts to avoid a second full-size buffer.
export async function zipPacket(
  files: { name: string; at: number }[],
  read: (i: number) => Promise<ArrayBuffer>,
) {
  return zipArchive(
    files,
    read,
    (key) => key.endsWith(".pdf") && !/[\\/:\x00-\x1f]/.test(key),
  );
}
