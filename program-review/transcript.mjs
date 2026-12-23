import { issuerHeadings } from "./issuer.ts";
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
export const healthcareStudy =
  /\b(Nursing|Allied Health|Health Sciences?|Healthcare|Occupational Therapy|Radiography|BSN|MSN|CNA|EMT|Respiratory (?:Care|Therapy)|Radiologic Technology|Dental Hygiene|Medical Assisting|Medical Assistant|Paramedic|Phlebotomy|Emergency Medical Technician|Physical Therapist Assistant|Licensed Vocational Nurse)\b/i;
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
    !/^\p{L}[\p{L}\p{M} .,:&()'’/–-]{2,149}$/u.test(title) ||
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
  const field = healthcareStudy.test(title)
    ? "healthcare"
    : /\b(Mathematics|IGETC|Business Administration|Accounting|Computer Science|English Literature|Fine Arts|Economics|Engineering)\b/i.test(
          title,
        )
      ? "other"
      : "unknown";
  (doc.awards ??= []).push({ level, title, field, date, page });
}
// Narrow, explicit award lines only. Do not infer credentials from a major,
// earned units, transfer summary, candidacy or expected graduation date.
function postedAwards(doc, page, block) {
  block = block.split(
    /^\s*(?:Academic Program History|Program History|Majors? History|Academic Plans?|Intended Majors?|Transfer Credit)\b/im,
  )[0];
  if (!block.trim()) return;
  if (/^\s*None Awarded\s*$/i.test(block)) {
    doc.noAwardPage = page;
    return;
  }
  const lines = block
    .trim()
    .split(/\n/)
    .map((line) =>
      line
        .trim()
        .replace(
          /^(Confer Date|Date Conferred|Award Date|Date Awarded|Conferred|Awarded|Issued|Date Issued):?\s+([A-Za-z]{3,9} \d{1,2},? \d{4}|\d{4}-\d{2}-\d{2})$/i,
          (raw, key, value) => {
            const d = new Date(value + " 00:00:00 UTC");
            const day = value.includes("-")
              ? value.split("-")[2]
              : value.split(" ")[1].replace(",", "");
            return Number.isNaN(d.getTime()) || d.getUTCDate() !== Number(day)
              ? raw
              : key +
                  ": " +
                  (d.getUTCMonth() + 1) +
                  "/" +
                  d.getUTCDate() +
                  "/" +
                  d.getUTCFullYear();
          },
        ),
    )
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
        .split(/Degrees (?:\| )?Certificates Awarded/)[1]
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
        .split(/Degrees? (?:Awarded|Conferred)/i)[1]
        ?.split(
          /Certificates? (?:Awarded|Conferred)|Academic Program History|Beginning of Undergraduate/i,
        )[0] ?? "";
    for (const part of degrees.split(/^\s*Degree:\s*/im).slice(1)) {
      const conf = part.match(
        /^\s*(?:Confer Date|Date Conferred|Date Awarded):\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\b/im,
      );
      const degree = part.split("\n")[0].trim();
      const field = part
        .match(/^\s*(?:Plan|Major):[ \t]*([^\r\n]+)/im)?.[1]
        .trim();
      const plan =
        !field || degree.includes(field)
          ? degree
          : field.includes(degree)
            ? field
            : degree + ", " + field;
      if (conf)
        award(
          doc,
          i + 1,
          plan,
          conf[3] +
            "-" +
            conf[1].padStart(2, "0") +
            "-" +
            conf[2].padStart(2, "0"),
        );
      else doc.checkAwardPage = i + 1;
    }
    const certs =
      left
        .split(/Certificates? (?:Awarded|Conferred)/i)[1]
        ?.split(/Academic Program History|Beginning of Undergraduate/)[0] ?? "";
    for (const m of certs.matchAll(
      /^\s*Certificat(?:e|ion):[ \t]*([^\n]+)\s+(?:Date|Date Awarded|Date Issued|Confer Date):\s*(\d{1,2})\/(?:(\d{1,2})\/)?(\d{4})\b/gim,
    )) {
      award(
        doc,
        i + 1,
        m[1],
        m[4] +
          "-" +
          m[2].padStart(2, "0") +
          (m[3] ? "-" + m[3].padStart(2, "0") : ""),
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
        /^\s*(?:Degrees(?: (?:and |\| )?Certificates)? Awarded|Certificates Awarded|Certifications Awarded)\s*$/im,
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
// A report can also contain navigation links to an unofficial transcript.
// Only rows in a class table with an explicit enrollment status count.
export const scheduleHeader =
  /\b(?:Class|Course)\s+(?:Description|Title)\s+Term\s+(?:Units|Credits)\s+Status\b/i;
function schedule(pages) {
  const doc = make("schedule");
  const header = pages[0].split(scheduleHeader)[0];
  const institution = header
    .split("\n")
    .map((l) => l.trim())
    .find((l) => /^([\p{L}&.' -]{2,80}) (College|University)$/iu.test(l));
  const campus = /\bLACCD\b|Los Angeles Community College District/i.test(
    header,
  )
    ? "LACCD"
    : (institution ?? "Schedule");
  for (const [i, page] of pages.entries()) {
    const heading = page.split("\n").find((line) => scheduleHeader.test(line));
    if (!heading) continue;
    const offset = heading.search(scheduleHeader);
    let group = [];
    for (const line of page
      .slice(page.indexOf(heading) + heading.length)
      .split("\n")) {
      const part = line.slice(offset).trim();
      if (/^[A-Z]{2,}\b/.test(part)) group = [part];
      else group.push(part);
      if (!/\bIn Prog(?:ress)?\b/i.test(part)) continue;
      const block = group.join(" ").replace(/\s+/g, " ").trim();
      group = [];
      const flat = block.match(
        /^([A-Z][A-Z &]{1,20}?) ([A-Z]?\d{1,4}[A-Z]*) (.+?) (?:(20\d\d) (Spring|Summer|Fall|Winter)|(Spring|Summer|Fall|Winter) (20\d\d)) (\d+(?:\.\d+)?) In Prog(?:ress)?\b/i,
      );
      if (flat) {
        const season = (flat[5] ?? flat[6]).toLowerCase();
        row(
          doc,
          i + 1,
          campus,
          code(flat[1], flat[2]).toUpperCase(),
          [null, flat[4] ?? flat[7], season[0].toUpperCase() + season.slice(1)],
          flat[8],
          undefined,
          [],
          flat[3],
        );
        continue;
      }
      // Some student portals wrap the course number and season to a second line.
      const m = block.match(
        /^([A-Z]+) (.*?)\b(20\d\d) (.*?)(\d+\.\d+) (.*?)\b(\d{1,4}[A-Z]?) (Spring|Summer|Fall|Winter) In Prog/,
      );
      if (m)
        row(
          doc,
          i + 1,
          campus,
          code(m[1], m[7]),
          [null, m[3], m[8]],
          m[5],
          undefined,
          [],
          [m[2], m[4], m[6]].join(" ").replace(/\s+/g, " ").trim(),
        );
    }
  }
  return doc;
}

// Parse conventional transcript tables by their printed column labels. Avoid
// using a student's name, selected college, or individual course list as hints.
function collegeRecord(pages) {
  const doc = make("college");
  const school = issuerHeadings(pages[0]).find((l) =>
    /^(?=.{3,125}$)(?=.*\b(?:university|college|institute)\b)[\p{L},&.' -]+$/iu.test(
      l,
    ),
  );
  if (!school) throw Error("Missing college heading");
  doc.campuses = [school];
  if (/\bquarter (?:credits|units)\b/i.test(pages.join("\n")))
    doc.unitSystem = "quarter";
  let when, columns;
  for (const [i, page] of pages.entries()) {
    const lines = page.split("\n").map((l) => l.trim().replace(/\s+/g, " "));
    for (const line of lines) {
      const season = line.match(
        /^(?:(Spring|Summer|Fall|Winter)(?: Quarter| Semester)? (20\d\d)|(20\d\d) (Spring|Summer|Fall|Winter))(?: Semester| Quarter)?$/i,
      );
      if (season) {
        const name = (season[1] ?? season[4]).toLowerCase();
        when = [
          null,
          season[2] ?? season[3],
          name[0].toUpperCase() + name.slice(1),
        ];
        continue;
      }
      if (
        /transfer credit|other institutions|degrees? awarded|program history|end of (?:academic )?record/i.test(
          line,
        )
      ) {
        columns = undefined;
        when = undefined;
        continue;
      }
      if (
        /\b(?:course|subject|class)\b/i.test(line) &&
        /\b(?:title|description)\b/i.test(line)
      ) {
        const tail = line
          .split(/\b(?:title|description)\b/i)
          .pop()
          .toLowerCase()
          .trim();
        columns =
          /^attempted earned (?:grade|grd) (?:grade |quality )?points$/.test(
            tail,
          )
            ? "attempted"
            : /^(?:units?|credits?|hours?|credit hours) (?:grade|grd)$/.test(
                  tail,
                )
              ? "units"
              : /^(?:grade|grd) (?:units?|credits?|hours?|credit hours)$/.test(
                    tail,
                  )
                ? "grade"
                : undefined;
        continue;
      }
      if (!when || !columns) continue;
      if (columns === "attempted") {
        // Distinguish attempted units, earned units, grade and quality points.
        // An empty grade column is not a failing or passing grade.
        const course = line.match(
          /^([A-Z][A-Z &]{1,15}?)\s*([A-Z]?\d{1,4}[A-Z]*) (.+?) (\d+(?:\.\d+)?) (\d+(?:\.\d+)?) (?:([ABCDF][+-]?|P|NP|I|IP|W|CR|NC) )?\d+(?:\.\d+)?$/,
        );
        if (course)
          row(
            doc,
            i + 1,
            school,
            code(course[1], course[2]),
            when,
            course[4],
            course[6] === "IP" ? undefined : course[6],
            [],
            course[3],
          );
        continue;
      }
      const m = line.match(
        /^([A-Z][A-Z &]{1,15}?)\s*([A-Z]?\d{1,4}[A-Z]*) (.+?) (\S+) (\S+)$/,
      );
      if (!m) continue;
      const units = m[columns === "units" ? 4 : 5],
        grade = m[columns === "units" ? 5 : 4];
      if (
        !/^\d+(?:\.\d+)?$/.test(units) ||
        !/^(?:[ABCDF][+-]?|P|NP|I|IP|W|CR|NC)$/.test(grade)
      )
        continue;
      row(
        doc,
        i + 1,
        school,
        code(m[1], m[2]),
        when,
        units,
        grade === "IP" ? undefined : grade,
        [],
        m[3],
      );
    }
    // Use institutional GPA units only, excluding transfer and combined totals.
    const career = page.match(
      /Undergraduate Career Totals\s+Cum GPA:?\s*([\d.]+)\s+Cum Totals:?\s+[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/i,
    );
    if (career && +career[2])
      totals(doc, i + 1, career[2], career[3], career[1]);
    const cumulative = page.match(
      /Cumulative GPA:?\s*([\d.]+)\s+GPA (?:Units|Hours|Credits):?\s*([\d.]+)\s+(?:Quality|Grade) Points:?\s*([\d.]+)/i,
    );
    if (cumulative)
      totals(doc, i + 1, cumulative[2], cumulative[3], cumulative[1]);
    for (const part of lines
      .join("\n")
      .split(
        /^(?:Degrees?|Certificates?|Degrees? (?:and |\| )?Certificates?) (?:Awarded|Conferred)\s*$/im,
      )
      .slice(1)) {
      postedAwards(
        doc,
        i + 1,
        part.split(
          /Academic Program History|Major History|Transfer Credit|Beginning of |^\s*(?:20\d\d )?(?:Spring|Winter|Fall|Summer)\b/im,
        )[0],
      );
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
  const heading = pages[0].split(
    /transfer credit|other colleges|previous institutions/i,
  )[0];
  if (
    /University of California, Los Angeles/i.test(heading) &&
    /Quarter 20\d\d/.test(text)
  )
    return university(pages, full);
  if (
    /Long Beach City College/.test(heading) &&
    /Unofficial Transcript/.test(text)
  )
    return lbcc(pages, full);
  if (
    /Beginning of Credit Record/.test(text) &&
    /Course\s+College\s+Title/.test(text)
  )
    return district(pages, rules, catalog, full);
  if (scheduleHeader.test(text)) return schedule(pages);
  if (/ATI TEAS Version 7/.test(text)) return teas(pages);
  if (full && /\btranscript\b/i.test(text)) return collegeRecord(pages);
  throw Error(
    "Unrecognized layout or scan. A human needs to check the document.",
  );
}
