/** A student may read or change only an application they own. */
export function ownsApplication(ownerId: string, viewerId: string): boolean {
  return ownerId === viewerId;
}

export const ALLOWED_DOCUMENT_TYPES = ["application/pdf", "image/png", "image/jpeg", "text/plain"] as const;
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const MAX_CONTENT_CHARS = 700_000;

export function rejectDocument(input: { mimeType: string; size: number; kind: string }): string | null {
  if (!input.kind.trim()) return "Choose a document kind.";
  if (!ALLOWED_DOCUMENT_TYPES.includes(input.mimeType as (typeof ALLOWED_DOCUMENT_TYPES)[number])) {
    return "Upload a PDF, PNG, JPEG, or plain text file.";
  }
  if (input.size <= 0) return "The file is empty.";
  if (input.size > MAX_DOCUMENT_BYTES) return "The file is larger than 5 MB.";
  return null;
}
