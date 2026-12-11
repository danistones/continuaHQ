/** Date helpers. A missing date stays missing. */

export function parseDay(value: string | null): number | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const time = Date.UTC(year, month - 1, day);
  const check = new Date(time);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return time;
}

export function yearsBetween(fromDay: string, toDay: string): number | null {
  const from = parseDay(fromDay);
  const to = parseDay(toDay);
  if (from === null || to === null) return null;
  return (to - from) / (365.25 * 24 * 60 * 60 * 1000);
}

export function isAfter(left: string, right: string): boolean | null {
  const a = parseDay(left);
  const b = parseDay(right);
  if (a === null || b === null) return null;
  return a > b;
}

/** Display helper. Unknown dates stay the word Unknown. */
export function displayDate(value: string | null | undefined): string {
  if (!value) return "Unknown";
  return parseDay(value) === null ? "Unknown" : value;
}
