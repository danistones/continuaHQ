// Only inspect the issuing header. A transfer table or addressee may name a
// different institution. A labelled issuer takes precedence over a masthead.
const boundary =
  /\b(?:transfer(?:red)?\s+(?:credit|course|institution|work|totals?)|credit(?:s)?\s+(?:transferred|from)|other (?:institutions|colleges)|previous (?:institutions|colleges)|institutions attended|course\s+college\s+title|beginning of (?:undergraduate |graduate )?credit record|issued to|send to|recipient|course history|academic program history)\b/i;
const label =
  /^(?:(?:issuing institution|institution(?:al)? (?:name|info(?:rmation)?)|college name|school name|university name)(?:\s*[:–-]\s*|\s+|$)|institution\s*:\s*)/i;
const strip = (s: string) =>
  s
    .replace(/\s+page\s+\d+.*$/i, "")
    .replace(
      /\b(?:office of (?:the )?(?:registrar|admissions (?:and|&) records)|registrar's office|(?:unofficial |official |academic |student )*transcript(?: of records)?(?: for)?)\b/gi,
      "",
    )
    .replace(/\s+\d+\s+.*$/, "")
    .replace(/^[\s|:–—-]+|[\s|:–—-]+$/g, "")
    .trim();

export function issuerHeadings(page: string) {
  const header = page
    .split(boundary, 1)[0]
    .split("\n")
    .map((s) => s.replace(/[#*_]/g, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 80);
  const explicit: string[] = [],
    candidates: string[] = [];
  for (const [i, line] of header.entries()) {
    const tagged = label.test(line);
    if (!tagged && i >= 20) continue;
    const start = tagged ? line.replace(label, "") : line;
    const dest = tagged ? explicit : candidates;
    const next = header[i + 1];
    if (start) dest.push(strip(start));
    if (next && !label.test(next)) {
      dest.push(strip(start + " " + next));
      if (!start && header[i + 2]) dest.push(strip(next + " " + header[i + 2]));
    }
  }
  return (explicit.length ? explicit : candidates).filter(Boolean);
}
