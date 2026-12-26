import { courses } from "./scenario";

// Only fixed ASCII fixture text goes into these one-page PDFs. The tracker
// opens the same bytes for page review and matching evidence highlights.
export async function samplePaper(index: number): Promise<ArrayBuffer> {
  const [heading, ...lines] = [
    [
      "College transcript",
      "Long Beach City College    /    Fall 2026",
      "Course                                              Units    Grade",
      ...courses.map(
        (c) =>
          (c.code + "  " + c.title).padEnd(53) + c.units + "       " + c.grade,
      ),
      "20 semester units   /   72 grade points",
    ],
    [
      "ATI TEAS 7",
      "Example testing center",
      "Attempt date    2026-11-01",
      "Total score     88%",
    ],
    [
      "Harbor Community Clinic",
      "Volunteer services    /    Harbor community site",
      "Service dates   January to October 2026",
      "Amelia Brooks completed 240 volunteer hours.",
      "Site eligibility requires program review.",
    ],
  ][index];
  const line = (font: string, y: number, t: string) =>
    "BT /" + font + " Tf 44 " + y + " Td (" + t + ") Tj ET";
  const stream = [
    "0.04 0.36 0.68 rg 0 652 612 140 re f",
    "1 1 1 rg",
    line("F 12", 749, "CONTINUA    /    FICTIONAL DOCUMENT"),
    line("F 24", 698, heading),
    "0.1 0.17 0.25 rg",
    line("F 17", 597, "Amelia Brooks"),
    ...lines.map((x, i) => line("M 13", 545 - i * 39, x)),
    line(
      "F 11",
      54,
      "For demonstration only    /    No official student information",
    ),
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F 4 0 R /M 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.7\n",
    xref = "xref\n0 7\n0000000000 65535 f \n";
  objects.forEach((obj, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  return new TextEncoder().encode(
    pdf +
      xref +
      "trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n" +
      pdf.length +
      "\n%%EOF",
  ).buffer;
}
