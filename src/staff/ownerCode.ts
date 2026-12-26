// Accept common separators from mobile keyboards, notes and password managers.
// A misplaced character stays visible for correction instead of being silently
// substituted or discarded. The generator omits I, O, 0 and 1.
const separators = /[\s\p{Dash_Punctuation}\u2212\u200B]/gu;
const compact = (value: string) =>
  value.replace(separators, "").replace(/[a-z]/g, (c) => c.toUpperCase());

export function ownerCodeError(code: string) {
  const raw = compact(code);
  if (/[^A-HJ-NP-Z2-9]/.test(raw))
    return "Use letters and digits 2–9. Owner codes never contain I, O, 0 or 1.";
  return raw.length === 16 ? "" : "Enter 16 characters in four groups of four.";
}

export function editOwnerCode(
  previous: string,
  next: string,
  cursor: number,
  inputType: string,
) {
  let raw = compact(next);
  let offset = compact(next.slice(0, cursor)).length;
  // Deleting a generated dash also removes the adjacent character in the
  // direction of the edit. Otherwise the dash just keeps reappearing.
  if (
    previous.length === next.length + 1 &&
    previous[cursor] === "-" &&
    previous.slice(0, cursor) + previous.slice(cursor + 1) === next &&
    (inputType === "deleteContentBackward" ||
      inputType === "deleteContentForward")
  ) {
    if (inputType === "deleteContentBackward") offset--;
    raw = raw.slice(0, offset) + raw.slice(offset + 1);
  }
  const value = raw.match(/.{1,4}/gu)?.join("-") ?? "";
  const caret = offset + Math.max(0, Math.floor((offset - 1) / 4));
  return { value, caret };
}
