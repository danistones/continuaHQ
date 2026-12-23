import { candidateCodes, focus } from "./transfer.ts";

const term = /\b(20\d\d) (Spring|Summer|Fall|Winter)\b/;
const code = (subject, number) =>
  subject.trim().replace(/\s+/g, " ") + " " + number;
const known = new Set([
  "ANATOMY 1",
  "PHYSIOLOGY 1",
  "BIOLOGY 2",
  "ENGL 1",
  "ENGL C1000",
  "MATH 45",
  "STAT 1",
  "STAT C1000",
  "STAT C1000H",
  "STAT C1000E",
  "ANATOMY 001",
  "MICRO 020",
  "PHYSIOL 001",
  "BIOLOGY 033",
  "READ 84",
]);
function row(doc, page, campus, course, when, units, grade, rules = [], title) {
  const listed = rules.some(
    (rule) =>
      rule.institution === campus &&
      rule.fromCodes.some(
        (s) => s.trim().replace(/\s+/g, " ").toUpperCase() === course,
      ),
  );
  if (
    !when ||
    (!title && doc.kind !== "schedule" && !known.has(course) && !listed)
  )
    return;
  doc.courses.push({
    campus,
    code: course,
    ...(title ? { title: title.slice(0, 150) } : {}),
    term: when[2] + " " + when[1],
    units: Number(units),
    page,
    ...(grade ? { grade } : {}),
  });
}
function totals(doc, page, units, points, gpa) {
  if (
    !(+units > 0) ||
    !(+points >= 0) ||
    Math.abs(+points / +units - +gpa) > 0.0051 ||
    +gpa > 4
  )
    throw Error("Transcript totals do not reconcile.");
  doc.total = { units: +units, points: +points, page };
}
const make = (kind) => ({ kind, courses: [] });
function award(doc, page, raw, date, cert = false) {
  const fullDate = date.length === 7 ? date + "-01" : date;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(fullDate) ||
    !Number.isFinite(Date.parse(fullDate)) ||
    !new Date(fullDate).toISOString().startsWith(fullDate)
  ) {
    doc.checkAwardPage = page;
    return;
  }
  const title = raw.trim().replace(/\s+/g, " ");
  if (
    !/^[A-Za-z][A-Za-z .,&()'/-]{2,125}$/.test(title) ||
    /\b(expected|pending|anticipated|candidate|progress|pre[- ]?(?:nursing|health)|prerequisites?|preparation|not awarded|intent)\b/i.test(
      title,
    )
  ) {
    doc.checkAwardPage = page;
    return;
  }
  const level = cert
    ? "certificate"
    : /^(?:Associate (?:in|of) Science|A\.?S\.?(?:\s|,|-|$))/i.test(title)
      ? "AS"
      : /^(?:Bachelor of Science|B\.?S\.?N?\.?(?:\s|,|-|$))/i.test(title)
        ? "BS"
        : /^(?:Master of Science|M\.?S\.?N?\.?(?:\s|,|-|$))/i.test(title)
          ? "MS"
          : "other";
  const field =
    /\b(Nursing|BSN|MSN|CNA|EMT|Respiratory (?:Care|Therapy)|Radiologic Technology|Dental Hygiene|Medical Assisting|Medical Assistant|Paramedic|Phlebotomy|Emergency Medical Technician|Physical Therapist Assistant|Licensed Vocational Nurse)\b/i.test(
      title,
    )
      ? "healthcare"
      : /\b(Mathematics|IGETC|Business Administration)\b/i.test(title)
        ? "other"
        : "unknown";
  (doc.awards ??= []).push({ level, title, field, date, page });
}
// Narrow, explicit award lines only. Do not infer credentials from a major,
// earned units, transfer summary, candidacy or expected graduation date.
function postedAwards(doc, page, block) {
  if (!block.trim()) return;
  if (/^\s*None Awarded\s*$/i.test(block)) {
    doc.noAwardPage = page;
    return;
  }
  const lines = block
    .trim()
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].match(
      /^(?:(Degree|Certificate|Certification):\s*(.+)|((?:Associate|Bachelor|Master|Doctor|Certificate)\b.+))$/i,
    );
    if (!line) {
      doc.checkAwardPage = page;
      continue;
    }
    let title = line[2] ?? line[3];
    const plan = /^(?:Major|Plan|Field of Study):\s*(.+)$/i;
    let field = lines[i + 1]?.match(plan)?.[1];
    if (field) i++;
    const dated = lines[i + 1]?.match(
      /^(?:Confer Date|Date Conferred|Award Date|Date Awarded|Conferred|Awarded|Issued|Date Issued):\s*(\d{1,2})\/(\d{1,2})\/(\d{4})$/i,
    );
    if (!dated) {
      doc.checkAwardPage = page;
      continue;
    }
    i++;
    if (
      !field &&
      /^(?:Associate (?:in|of) Science|Bachelor of Science|Master of Science|A\.?S\.?|B\.?S\.?|M\.?S\.?)$/i.test(
        title,
      ) &&
      lines[i + 1]?.match(plan)
    )
      field = lines[++i].match(plan)[1];
    if (field && !title.includes(field)) title += ", " + field;
    award(
      doc,
      page,
      title,
      dated[3] +
        "-" +
        dated[1].padStart(2, "0") +
        "-" +
        dated[2].padStart(2, "0"),
      /^certificat/i.test(line[1] || title),
    );
  }
}
function university(pages, full) {
  const doc = make("ucla");
  doc.campuses = ["UCLA"];
  doc.unitSystem = "quarter";
  let when;
  for (const [i, page] of pages.entries()) {
    // Only graded attempts. A dropped class still prints units but has no grade.
    if (full)
      for (const raw of page.split("\n")) {
        const line = raw.trim().replace(/\s+/g, " ");
        const season = line.match(
          /^(Spring|Summer|Fall|Winter) (?:Quarter|Sessions) (20\d\d)$/i,
        );
        if (season) when = [null, season[2], season[1]];
        if (/^(UNDERGRADUATE Totals|Memorandum)/i.test(line)) when = undefined;
        const m = line.match(
          /^(.+?) ([A-Z]{2,}) ([A-Z]?\d+[A-Z]*) (\d+\.\d+) \d+\.\d+ ([ABCDF][+-]?|P|NP|I)$/,
        );
        if (m && when)
          row(
            doc,
            i + 1,
            "UCLA",
            code(m[2], m[3]),
            when,
            m[4],
            m[5],
            [],
            m[1].replace(
              / (Repeated: Excluded from GPA|Repeat of Course Previously Taken)$/i,
              "",
            ),
          );
      }
    const t = page.match(
      /UNDERGRADUATE Totals[\s\S]*?Graded Total\s+([\d.]+)[\s\S]*?Cumulative Total\s+[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/i,
    );
    if (t) totals(doc, i + 1, t[1], t[2], t[3]);
    // Receiving-school transfer totals cannot substitute for original grades.
    const transfers =
      page
        .split(/Transfer Credit\s+Institution\s+Psd/i)[1]
        ?.split(/\n\s*\n/)[0] ?? "";
    for (const m of transfers.matchAll(
      /^\s*([A-Z][A-Z .&'-]{3,78}?)\s+\d+\s+Terms? to \d{2}\/\d{4}\s+[\d.]+/gm,
    )) {
      const name = m[1].trim().replace(/\s+/g, " ");
      const campus =
        name === "LONG BEACH CITY COLLEGE"
          ? "LBCC"
          : name
              .replace(/\bCOL$/, "COLLEGE")
              .split(" ")
              .map((w) =>
                ["SUNY", "CUNY", "UC", "CSU"].includes(w)
                  ? w
                  : w[0] + w.slice(1).toLowerCase(),
              )
              .join(" ");
      (doc.transfers ??= []).push({ campus, page: i + 1 });
    }
    // This format distinguishes an active major from a degree conferred.
    const block =
      page
        .split(/Degrees \| Certificates Awarded/)[1]
        ?.split(/Transfer Credit|Quarter \d{4}/)[0] ?? "";
    if (/^\s*None Awarded\b/i.test(block)) doc.noAwardPage = i + 1;
    else postedAwards(doc, i + 1, block);
    if (/Repeated:\s*Excluded from GPA/i.test(page)) doc.repeatPage = i + 1;
  }
  return doc;
}
function lbcc(pages, full) {
  const doc = make("lbcc");
  doc.campuses = ["LBCC"];
  for (const [i, page] of pages.entries()) {
    const lines = page.split("\n");
    // These transcripts print two independent columns, sometimes on the same line.
    const edge = lines.map((l) => l.lastIndexOf("Course ")).find((n) => n > 80);
    const columns = edge
      ? [lines.map((l) => l.slice(0, edge)), lines.map((l) => l.slice(edge))]
      : [lines];
    for (const column of columns) {
      let when;
      for (const [index, line] of column.entries()) {
        const l = line.trim().replace(/\s+/g, " ");
        if (/^20\d\d (Spring|Summer|Fall|Winter)$/.test(l))
          when = l.match(term);
        const m = l.match(
          /^([A-Z]+) ([A-Z]?\d+[A-Z]?) (.+?) (\d+\.\d+) \d+\.\d+ ([A-Z][+-]?) \d+\.\d+$/,
        );
        if (m) {
          // LBCC wraps long titles under the description, aligned with its
          // first character. Never join the adjacent column or a totals line.
          const next =
            column.slice(index + 1, index + 4).find((s) => s.trim()) ?? "";
          const start = line.indexOf(
            m[3].split(" ")[0],
            line.indexOf(m[2]) + m[2].length,
          );
          const wrap =
            start > 5 &&
            Math.abs(next.search(/\S/) - start) <= 1 &&
            /^[A-Za-z][\w &'+/-]{0,48}$/.test(next.trim());
          const title = wrap
            ? m[3] + " " + next.trim().replace(/\s+/g, " ")
            : m[3];
          row(
            doc,
            i + 1,
            "LBCC",
            code(m[1], m[2]),
            when,
            m[4],
            m[5],
            [],
            full ? title : undefined,
          );
        }
      }
    }
    const t = page.match(
      /Undergraduate Career Totals\s+Cum GPA:\s*([\d.]+)\s+Cum Totals:\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/,
    );
    // The printed LBCC totals omit GPA units. Use attempted units only
    // for this all-graded layout, and require reconciliation to printed GPA.
    if (t && +t[2] === +t[3]) totals(doc, i + 1, t[2], t[4], t[1]);
    // Only award blocks can create a credential. Ignore majors and program history.
    const left = columns[0].join("\n");
    const degrees =
      left
        .split("Degrees Awarded")[1]
        ?.split(/Certificates Awarded|Beginning of Undergraduate/)[0] ?? "";
    for (const part of degrees.split(/^\s*Degree:\s*/m).slice(1)) {
      const conf = part.match(/^\s*Confer Date:\s*(\d{2})\/(\d{2})\/(\d{4})/m);
      const degree = part.split("\n")[0].trim();
      const field = part.match(/(?:Plan|Major):[ \t]*([^\r\n]+)/)?.[1].trim();
      const plan =
        !field || degree.includes(field)
          ? degree
          : field.includes(degree)
            ? field
            : degree + ", " + field;
      if (conf)
        award(doc, i + 1, plan, conf[3] + "-" + conf[1] + "-" + conf[2]);
      else doc.checkAwardPage = i + 1;
    }
    const certs =
      left
        .split("Certificates Awarded")[1]
        ?.split("Beginning of Undergraduate")[0] ?? "";
    for (const m of certs.matchAll(
      /^\s*Certificat(?:e|ion):[ \t]*([^\n]+)\s+(?:Date|Date Awarded|Date Issued):\s*(\d{2})\/(?:(\d{2})\/)?(\d{4})/gm,
    )) {
      award(
        doc,
        i + 1,
        m[1],
        m[4] + "-" + m[2] + (m[3] ? "-" + m[3] : ""),
        true,
      );
    }
  }
  return doc;
}
function district(pages, rules, catalog, full) {
  // Only carry attempts that can be evaluated by this program into a preview.
  const campusRules = new Map();
  function eligible(campus) {
    if (!catalog) return rules;
    if (!campusRules.has(campus)) {
      const codes = [
        ...new Set(
          Object.keys(focus).flatMap((k) => candidateCodes(catalog, campus, k)),
        ),
      ];
      campusRules.set(campus, [
        ...rules,
        { institution: campus, fromCodes: codes },
      ]);
    }
    return campusRules.get(campus);
  }
  const doc = make("district");
  const campuses = new Set();
  let when;
  for (const [i, page] of pages.entries()) {
    const credit = page.split("Beginning of Non Credit Record")[0];
    const blocks = credit
      .split(
        /^\s*(?:Degrees(?: and Certificates)? Awarded|Degrees \| Certificates Awarded|Certificates Awarded|Certifications Awarded)\s*$/im,
      )
      .slice(1);
    for (const part of blocks) {
      const block = part.split(
        /Beginning of Credit Record|Credit Career Totals|^\s*20\d{2} (?:Spring|Summer|Winter|Fall)/m,
      )[0];
      if (block) postedAwards(doc, i + 1, block);
    }
    for (const l of credit.split("\n")) {
      const t = l.match(term);
      if (t) when = t;
      const m = l
        .trim()
        .match(
          /^([A-Z]+(?:\s*&[A-Z]+)?)\s+([A-Z]?\d+[A-Z]*)\s+(ELAC|LACC|LAHC|LAVC|LAPC|LAMC|WLAC|LASC|LATTC)\s+(.+?)\s+(\d+\.\d+)\s+\d+\.\d+\s+(?:([A-Z][+-]?)\s+)?[\d.]+(?:\s+.*)?$/,
        );
      if (m) {
        campuses.add(m[3]);
        row(
          doc,
          i + 1,
          m[3],
          code(m[1], m[2]),
          when,
          m[5],
          m[6],
          eligible(m[3]),
          full ? m[4].trim().replace(/\s+/g, " ") : undefined,
        );
      }
    }
    const t = credit.match(
      /Credit Career Totals[\s\S]*?Cum GPA:\s*([\d.]+)\s+Cum Totals\s+[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/,
    );
    if (t) totals(doc, i + 1, t[2], t[3], t[1]);
    if (credit !== page) break;
  }
  doc.campuses = [...campuses];
  return doc;
}
function schedule(pages) {
  const doc = make("schedule");
  for (const [i, page] of pages.entries()) {
    const offset = page
      .match(/^.*?\bClass\s+Description\s+Term\s+Units\s+Status/m)?.[0]
      .lastIndexOf("Class");
    if (offset === undefined) continue;
    let group = [];
    for (const line of page.split("\n")) {
      const part = line.slice(offset).trim();
      if (/^[A-Z]{2,}\b/.test(part)) group = [part];
      else group.push(part);
      if (!part.includes("In Prog")) continue;
      const block = group.join(" ").replace(/\s+/g, " ");
      const m = block.match(
        /^([A-Z]+) .*?\b(20\d\d).*?\s+(\d+\.\d+).*?\b(\d{3})\s+(Spring|Summer|Fall|Winter) In Prog/,
      );
      if (m)
        row(doc, i + 1, "LACCD", code(m[1], m[4]), [null, m[2], m[5]], m[3]);
      group = [];
    }
  }
  return doc;
}
function teas(pages) {
  const doc = make("teas");
  doc.exams = [];
  for (const [i, page] of pages.entries()) {
    const result = page.split(/Practice Assessment/i)[0];
    for (const m of result.matchAll(
      /^\s*ATI TEAS Version 7\s+(\d{1,2})\/(\d{1,2})\/(20\d\d)\s+(?:\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?\s+)?(\d+(?:\.\d+)?)%/gm,
    )) {
      const date =
        m[3] + "-" + m[1].padStart(2, "0") + "-" + m[2].padStart(2, "0");
      if (
        +m[4] <= 100 &&
        Number.isFinite(Date.parse(date)) &&
        new Date(date).toISOString().startsWith(date)
      )
        doc.exams.push({ date, score: +m[4], page: i + 1 });
    }
    if (result !== page) break;
  }
  return doc;
}
export function parseLayout(text, rules = [], catalog, full = false) {
  const pages = text.split("\f");
  if (
    /University of California, Los Angeles/i.test(text) &&
    /Quarter 20\d\d/.test(text)
  )
    return university(pages, full);
  if (
    /Long Beach City College/.test(text) &&
    /Unofficial Transcript/.test(text)
  )
    return lbcc(pages, full);
  if (
    /Beginning of Credit Record/.test(text) &&
    /Course\s+College\s+Title/.test(text)
  )
    return district(pages, rules, catalog, full);
  if (/Class\s+Description\s+Term\s+Units\s+Status/.test(text))
    return schedule(pages);
  if (/ATI TEAS Version 7/.test(text)) return teas(pages);
  throw Error(
    "Unrecognized layout or scan. A human needs to check the document.",
  );
}
