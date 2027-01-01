import { zipArchive } from "../archive.ts";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";

export type Roster = FunctionReturnType<typeof api.collegeAttendance.roster>;
export type IssuedRoster = FunctionReturnType<
  typeof api.collegeAttendance.staffExport
>;
export type ConfirmExport = (
  sessionId: Meeting["id"],
  exportId: IssuedRoster["exportId"],
) => Promise<unknown>;
export type Meeting = Roster["session"];
export type Participant = Roster["people"][number];
const mime =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pkg = "http://schemas.openxmlformats.org/package/2006/relationships";
const header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
// Never interpret student-supplied text as numbers, formulas, links or Excel escape sequences.
const xml = (s: string) =>
  s
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, "")
    .replace(/_x[0-9a-f]{4}_/gi, (t) => "_x005F_" + t.slice(1))
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const timeZone = "America/Los_Angeles";
const pacific = new Intl.DateTimeFormat("sv-SE", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
function serial(time: number) {
  const p = Object.fromEntries(
    pacific.formatToParts(time).map(({ type, value }) => [type, Number(value)]),
  );
  return (
    Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) /
      86400000 +
    25569
  );
}
const clock = (t: number) =>
  new Date(t).toLocaleTimeString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
const headers = [
  "Legal first name",
  "Legal last name",
  "Email",
  "Phone",
  "Pathway of interest",
  "Cohort of interest",
  "Source",
  "Recorded (Pacific)",
  "Contact details",
];
const widths = [23, 24, 41, 23, 29, 24, 13, 28, 24];
const column = (i: number) => String.fromCharCode(65 + i);
function cell(row: number, col: number, value: string | number, style: number) {
  const attrs = `r="${column(col)}${row}" s="${style}"`;
  return typeof value === "number"
    ? `<c ${attrs}><v>${value}</v></c>`
    : `<c ${attrs} t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
}
function sheet({ session: s, people }: Roster) {
  const end = people.length + 5;
  const merged = [
    s.school + "   /   Information session attendance",
    s.name + (s.name === s.program ? "" : "   ·   " + s.program),
    [
      s.date,
      clock(s.startsAt) + " – " + clock(s.endsAt) + " PT",
      s.mode,
      s.place,
    ]
      .filter(Boolean)
      .join("   ·   "),
    people.length +
      (people.length === 1 ? " participant" : " participants") +
      "   ·   " +
      people.filter((p) => p.source === "QR").length +
      " QR   ·   " +
      people.filter((p) => p.source === "Manual").length +
      " manual",
  ];
  const top = merged
    .map(
      (title, i) =>
        `<row r="${i + 1}" ht="${[32, 26, 22, 22][i]}" customHeight="1">${cell(i + 1, 0, title, [1, 2, 3, 3][i])}</row>`,
    )
    .join("");
  const body = people
    .map((p, i) => {
      const row = i + 6;
      const values = [
        p.firstName,
        p.lastName,
        p.email,
        p.phone,
        p.pathway,
        p.cohort,
        p.source,
        serial(p.at),
        p.snapshot ? "At attendance" : "Current profile",
      ];
      return `<row r="${row}" ht="24" customHeight="1">${values.map((v, j) => cell(row, j, v, (j === 7 ? 7 : 5) + (i % 2))).join("")}</row>`;
    })
    .join("");
  return `<worksheet xmlns="${ns}"><dimension ref="A1:I${end}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="5" topLeftCell="A6" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
 <cols>${widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join("")}</cols>
 <sheetData>${top}<row r="5" ht="29" customHeight="1">${headers.map((v, j) => cell(5, j, v, 4)).join("")}</row>${body}</sheetData>
 <autoFilter ref="A5:I${end}"/><mergeCells count="4">${merged.map((_, i) => `<mergeCell ref="A${i + 1}:I${i + 1}"/>`).join("")}</mergeCells>
 <printOptions horizontalCentered="1"/><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape" paperSize="1" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
function styles(lbcc: boolean) {
  const font = (size: number, color: string, bold = false) =>
    `<font>${bold ? "<b/>" : ""}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/></font>`;
  const fill = (c: string) =>
    `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf = (f: number, b: number, n = 0) =>
    `<xf fontId="${f}" fillId="${b}" borderId="0" numFmtId="${n}" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" horizontal="left" indent="1"/></xf>`;
  return `<styleSheet xmlns="${ns}"><numFmts count="1"><numFmt numFmtId="164" formatCode="mmm d, yyyy h:mm AM/PM"/></numFmts>
 <fonts count="5">${font(11, "202832")}${font(15, "FFFFFF", true)}${font(13, "161A22", true)}${font(11, "485363")}${font(11, "FFFFFF", true)}</fonts>
 <fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("171C23")}${fill(lbcc ? "B8231D" : "165998")}${fill("F1F4F7")}${fill("FFFFFF")}</fills>
 <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
 <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
 <cellXfs count="9">${xf(0, 0)}${xf(1, 2)}${xf(2, 4)}${xf(3, 4)}${xf(4, 3)}${xf(0, 5, 49)}${xf(0, 4, 49)}${xf(0, 5, 164)}${xf(0, 4, 164)}</cellXfs>
 <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}

export async function attendanceWorkbook(data: Roster) {
  const files: Record<string, string> = {
    "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${mime}.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="Attendance" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles(
      data.session.schoolCode === "long-beach-city-college",
    ),
    "xl/worksheets/sheet1.xml": sheet(data),
  };
  const names = Object.keys(files);
  const file = await zipArchive(
    names.map((name) => ({ name, at: data.session.startsAt })),
    async (i) => new TextEncoder().encode(header + files[names[i]]).buffer,
    (k) => names.some((n) => n.toLowerCase() === k),
  );
  return new Blob([file], { type: mime });
}
export async function downloadAttendance(
  data: IssuedRoster,
  confirm: ConfirmExport,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  if (!data.exportId) throw Error("Missing export receipt");
  const { session: s } = data;
  const a = document.createElement("a");
  const title = s.name.replace(/[^a-z0-9]+/gi, "-").slice(0, 60);
  a.download =
    [
      s.schoolCode === "long-beach-city-college" ? "LBCC" : s.schoolCode,
      title,
      s.date,
      clock(s.startsAt).replace(/[: ]/g, ""),
      "attendance",
    ].join("-") + ".xlsx";
  const workbook = await attendanceWorkbook(data);
  signal?.throwIfAborted();
  const url = URL.createObjectURL(workbook);
  a.href = url;
  document.body.append(a);
  try {
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  // A network failure after the click must never launch a second download.
  try {
    await confirm(s.id, data.exportId);
    return true;
  } catch {
    return false;
  }
}
