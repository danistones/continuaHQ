import { qrMatrix } from "./qr.ts";
import { sessionName, type Details } from "../../convex/sessionModel.ts";

export type Flyer = {
  school: string;
  program: string;
  details: Details;
  href?: string;
  sample?: boolean;
};
export const paper = { width: 1680, height: 1188 };
export function wallTime(value: string) {
  if (!/^\d\d:\d\d$/.test(value)) return "";
  const hour = Number(value.slice(0, 2));
  return (hour % 12 || 12) + value.slice(2) + (hour < 12 ? " AM" : " PM");
}
export function drawFlyer(
  c: CanvasRenderingContext2D,
  { school, program, details: d, href, sample }: Flyer,
) {
  const ink = "#12283d",
    blue = "#126caf",
    muted = "#405c71";
  const label = (
    text: string,
    x: number,
    y: number,
    size: number,
    weight: number,
    color: string,
    width: number,
    lines = 1,
  ) => {
    c.fillStyle = color;
    c.font = weight + " " + size + "px Geist, Arial, sans-serif";
    let line = "",
      offset = 0;
    for (const word of text.split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (line && c.measureText(next).width > width && offset < lines - 1) {
        c.fillText(line, x, y + offset * size * 1.15, width);
        line = word;
        offset++;
      } else line = next;
    }
    c.fillText(line, x, y + offset * size * 1.15, width);
  };
  c.fillStyle = "white";
  c.fillRect(0, 0, paper.width, paper.height);
  c.fillStyle = "#eef6fc";
  c.fillRect(66, 65, 1548, 1058);
  c.fillStyle = "#fff";
  c.fillRect(70, 70, 1540, 1048);
  c.fillStyle = "#1479bd";
  c.fillRect(68, 64, 1544, 14);
  c.lineWidth = 11;
  c.strokeStyle = "#1888d5";
  c.lineCap = "round";
  for (const r of [19, 33]) {
    c.beginPath();
    c.arc(160, 169, r, 0.7, 5.6);
    c.stroke();
  }
  c.fillStyle = "#166399";
  c.beginPath();
  c.arc(165, 169, 6, 0, Math.PI * 2);
  c.fill();
  label("Continua", 218, 186, 49, 700, ink, 460);
  c.textAlign = "right";
  label(
    sample ? "SAMPLE   /   INFORMATION SESSION" : "INFORMATION SESSION",
    1542,
    182,
    33,
    600,
    blue,
    730,
  );
  c.textAlign = "left";
  c.fillStyle = "#dbe6ef";
  c.fillRect(128, 244, 1422, 3);
  label(school, 130, 342, 46, 600, blue, 854, 2);
  const title = sessionName(d.name, program);
  label(title, 126, 506, title.length > 40 ? 60 : 76, 700, ink, 875, 2);
  const date = d.date ? new Date(d.date + "T12:00:00Z") : null;
  const day =
    date && Number.isFinite(date.getTime())
      ? date.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        })
      : "Session date";
  label(day, 130, 708, 44, 600, ink, 875);
  const range = [wallTime(d.start), wallTime(d.end)]
    .filter(Boolean)
    .join(" – ");
  label(
    range ? range + " PT" : "Start and end time",
    130,
    780,
    40,
    500,
    muted,
    875,
  );
  label(
    d.mode +
      "   ·   " +
      (d.place.trim() ||
        (d.mode === "Online" ? "Meeting platform" : "Building and room")),
    130,
    859,
    39,
    500,
    muted,
    875,
    2,
  );
  c.fillStyle = "#f2f8fd";
  c.fillRect(1040, 302, 510, 622);
  c.fillStyle = "#fff";
  c.fillRect(1064, 329, 462, 462);
  if (href) {
    const grid = qrMatrix(href);
    const scale = Math.floor(462 / (grid.length + 8));
    const left = 1295 - Math.floor((grid.length * scale) / 2),
      top = 560 - Math.floor((grid.length * scale) / 2);
    c.fillStyle = "#0f2234";
    grid.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) c.fillRect(left + x * scale, top + y * scale, scale, scale);
      }),
    );
  } else {
    c.fillStyle = "#dcebf7";
    for (const [x, y] of [
      [1130, 396],
      [1340, 396],
      [1130, 606],
    ]) {
      c.fillRect(x, y, 120, 120);
      c.clearRect(x + 22, y + 22, 76, 76);
      c.fillRect(x + 39, y + 39, 42, 42);
    }
    c.fillRect(1340, 606, 48, 120);
    c.fillRect(1406, 606, 54, 54);
    c.fillRect(1406, 680, 54, 46);
  }
  c.textAlign = "center";
  label(
    !href ? "QR after activation" : sample ? "Sample QR" : "Scan for the form",
    1295,
    868,
    39,
    700,
    blue,
    440,
  );
  c.textAlign = "left";
  c.fillStyle = "#dbe6ef";
  c.fillRect(130, 976, 1420, 3);
  label(
    "Submit your information at the end of the session. Save your confirmation code.",
    130,
    1058,
    34,
    500,
    muted,
    1412,
  );
}

// Embed one rendered image for the entire document. Each A4 page places
// the image on one or both halves without duplicating its bytes.
export function flyerPdf(
  jpeg: Uint8Array,
  count: number,
): Uint8Array<ArrayBuffer> {
  if (!Number.isInteger(count) || count < 1 || count > 1000)
    throw Error("Enter 1 to 1,000 flyers.");
  const pages = Math.ceil(count / 2),
    enc = new TextEncoder(),
    chunks: Uint8Array[] = [],
    offsets: number[] = [0];
  let size = 0;
  const add = (value: string | Uint8Array) => {
    const bytes = typeof value === "string" ? enc.encode(value) : value;
    chunks.push(bytes);
    size += bytes.length;
  };
  const begin = (id: number) => {
    offsets[id] = size;
    add(id + " 0 obj\n");
  };
  const end = () => add("\nendobj\n");
  add("%PDF-1.4\n%âãÏÓ\n");
  begin(1);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  end();
  begin(2);
  add(
    "<< /Type /Pages /Count " +
      pages +
      " /Kids [" +
      Array.from({ length: pages }, (_, i) => 4 + 2 * i + " 0 R").join(" ") +
      "] >>",
  );
  end();
  begin(3);
  add(
    "<< /Type /XObject /Subtype /Image /Width " +
      paper.width +
      " /Height " +
      paper.height +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
      jpeg.length +
      " >>\nstream\n",
  );
  add(jpeg);
  add("\nendstream");
  end();
  for (let i = 0; i < pages; i++) {
    const id = 4 + 2 * i;
    begin(id);
    add(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.276 841.89] /Resources << /XObject << /Flyer 3 0 R >> >> /Contents " +
        (id + 1) +
        " 0 R >>",
    );
    end();
    const half = (y: number) =>
      "q 595.276 0 0 420.945 0 " + y + " cm /Flyer Do Q\n";
    const stream =
      half(420.945) +
      (2 * i + 1 < count ? half(0) : "") +
      "0.7 G 0.5 w [3 4] 0 d 14 420.945 m 581 420.945 l S\n";
    begin(id + 1);
    add("<< /Length " + stream.length + " >>\nstream\n" + stream + "endstream");
    end();
  }
  const start = size;
  add("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  for (const off of offsets.slice(1))
    add(String(off).padStart(10, "0") + " 00000 n \n");
  add(
    "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      start +
      "\n%%EOF\n",
  );
  const result = new Uint8Array(size);
  let cursor = 0;
  for (const chunk of chunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  return result;
}
