// Keep unfinished contact information in the same tab only. The storage key
// contains neither the QR token nor an email. Never cache a verification code.
export async function checkInKey(sessionId: string, token: string) {
  const bytes = new TextEncoder().encode(JSON.stringify([sessionId, token]));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return (
    "continua:check-in:" +
    Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("")
  );
}
type Draft = {
  firstName: string;
  lastName: string;
  phone: string;
  programId: string;
  cohort?: string;
  revision: number;
  expires: number;
};
export function clearCheckIn(key?: string) {
  try {
    if (key) sessionStorage.removeItem(key);
  } catch {
    /* Storage is optional. */
  }
}
export function saveCheckIn(key: string | undefined, draft: Draft) {
  if (!key) return;
  if (draft.expires <= Date.now()) return clearCheckIn(key);
  try {
    sessionStorage.setItem(key, JSON.stringify(draft));
  } catch {
    /* Allow check-in even if storage is blocked. */
  }
}
export function readCheckIn(
  key: string | undefined,
  revision: number,
): Draft | undefined {
  if (!key) return;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (
      d.revision === revision &&
      Number.isSafeInteger(d.expires) &&
      d.expires > Date.now() &&
      [d.firstName, d.lastName, d.programId].every(
        (x) => typeof x === "string" && x.length <= 160,
      ) &&
      typeof d.phone === "string" &&
      d.phone.length <= 32 &&
      (d.cohort === undefined || typeof d.cohort === "string")
    )
      return d;
  } catch {
    /* Treat damaged entries as empty. */
  }
  clearCheckIn(key);
}
