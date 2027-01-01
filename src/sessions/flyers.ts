import { positionsOf, type Appearance } from "./brand.ts";
import { qrMatrix } from "./qr.ts";
import { sessionName, type Details } from "../../convex/sessionModel.ts";

export type Flyer = {
  school: string;
  schoolCode?: string;
  brand?: Appearance;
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
const lbcc = "long-beach-city-college";
const marks = new Map<string, Promise<HTMLImageElement | undefined>>();
export function flyerMark({ schoolCode, school }: Flyer) {
  const code = schoolCode || (school === "Long Beach City College" ? lbcc : "");
  if (!/^[a-z0-9-]+$/.test(code)) return Promise.resolve(undefined);
  const known = marks.get(code);
  if (known) return known;
  const task = new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      marks.delete(code);
      resolve(undefined);
    };
    image.src =
      code === lbcc
        ? "/college-marks/long-beach-city-college.png"
        : "/college-marks/" + code + ".png";
  });
  marks.set(code, task);
  return task;
}

type Picture = CanvasImageSource & { width: number; height: number };
function picture(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (url.startsWith("https:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(Error("Unable to load the college artwork."));
    img.src = url;
  });
}
export async function flyerArt(flyer: Flyer) {
  const [mark, photo] = await Promise.all([
    flyer.brand?.logo ? picture(flyer.brand.logo) : flyerMark(flyer),
    flyer.brand?.photo ? picture(flyer.brand.photo) : undefined,
    document.fonts.ready,
  ]);
  return { mark, photo };
}
// Layout in printer pixels, with the QR and its full white border kept separate
// from every text region. Fit long custom names before drawing any lines.
export function drawFlyer(
  c: CanvasRenderingContext2D,
  { school, schoolCode, program, details: d, href, sample, brand }: Flyer,
  mark?: Picture,
  photo?: Picture,
) {
  const accent =
    brand?.color ??
    (schoolCode === lbcc || school === "Long Beach City College"
      ? "#da291c"
      : "#185188");
  const ink = "#101010";
  const sans = '"Helvetica Neue", Arial, sans-serif';
  const label = (
    value: string,
    x: number,
    y: number,
    size: number,
    weight: number,
    width: number,
    color = ink,
    font = sans,
  ) => {
    c.font = weight + " " + size + "px " + font;
    c.fillStyle = color;
    c.fillText(value, x, y, width);
  };
  const block = (
    value: string,
    top: number,
    width: number,
    size: number,
    weight: number,
    height: number,
    limit: number,
    color: string,
    x = 98,
  ) => {
    let lines: string[] = [];
    for (; size >= 28; size -= 2) {
      c.font = weight + " " + size + "px " + sans;
      lines = [];
      let line = "";
      for (const word of value.trim().split(/\s+/)) {
        const next = line ? line + " " + word : word;
        if (line && c.measureText(next).width > width) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      if (
        lines.length <= limit &&
        lines.length * size * 1.08 <= height &&
        lines.every((l) => c.measureText(l).width <= width)
      )
        break;
    }
    if (lines.length > limit)
      lines.splice(limit - 1, lines.length, lines.slice(limit - 1).join(" "));
    lines.forEach((line, i) =>
      label(
        line,
        x,
        top + size * (0.87 + i * 1.08),
        size,
        weight,
        width,
        color,
      ),
    );
    return top + size * 1.08 * lines.length;
  };
  c.save();
  c.textAlign = "left";
  c.fillStyle = "#fff";
  c.fillRect(0, 0, paper.width, paper.height);
  c.fillStyle = accent;
  c.fillRect(100, 68, 1480, 15);
  let left = 100;
  if (mark) {
    const scale = Math.min(112 / mark.height, 240 / mark.width);
    const w = mark.width * scale,
      h = mark.height * scale;
    c.drawImage(mark, 100, 173 - h / 2, w, h);
    left += w + 36;
  }
  label(
    school,
    left,
    194,
    64,
    400,
    (sample ? 1280 : 1570) - left,
    ink,
    'Georgia, "Times New Roman", serif',
  );
  if (sample) {
    c.textAlign = "right";
    label("PREVIEW", 1578, 187, 29, 700, 230, "#676767");
    c.textAlign = "left";
  }
  c.fillStyle = "#ccc";
  c.fillRect(100, 266, 1480, 2);
  const title = sessionName(d.name, program);
  if (photo) {
    // Crop the same focal area as object-position on the session pages.
    const width = 920,
      height = 745,
      x = 72,
      y = 266;
    const crop = positionsOf(brand).flyer;
    const scale =
      Math.max(width / photo.width, height / photo.height) * (crop.zoom / 100);
    const sw = width / scale,
      sh = height / scale;
    c.drawImage(
      photo,
      ((photo.width - sw) * crop.x) / 100,
      ((photo.height - sh) * crop.y) / 100,
      sw,
      sh,
      x,
      y,
      width,
      height,
    );
    const shade = c.createLinearGradient(0, y, 0, y + height);
    shade.addColorStop(0, "rgba(6,12,24,0.02)");
    shade.addColorStop(0.29, "rgba(6,12,24,0.17)");
    shade.addColorStop(0.58, "rgba(6,12,24,0.77)");
    shade.addColorStop(1, "rgba(6,12,24,0.96)");
    c.fillStyle = shade;
    c.fillRect(x, y, width, height);
    // Balance the default nursing title clear of the portrait.
    block(
      title,
      585,
      title === "Associate’s of Nursing" ? 598 : 820,
      88,
      700,
      192,
      4,
      "#ffffff",
      120,
    );
  } else {
    block(title, 333, 815, 126, 700, 282, 4, ink);
  }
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
  const range = [wallTime(d.start), wallTime(d.end)]
    .filter(Boolean)
    .join(" – ");
  const x = photo ? 122 : 100;
  const info = photo ? "#fff" : "#272727";
  const wide = photo ? 820 : 875;
  label(
    day,
    x,
    photo ? 832 : 768,
    photo ? 42 : 48,
    650,
    wide,
    photo ? "#fff" : ink,
  );
  label(
    range ? range + " PT" : "Start and end time",
    x,
    photo ? 883 : 839,
    photo ? 38 : 44,
    400,
    wide,
    info,
  );
  block(
    d.mode +
      " · " +
      (d.place.trim() ||
        (d.mode === "Online" ? "Meeting platform" : "Building and room")),
    photo ? 900 : 873,
    photo ? 820 : 895,
    photo ? 35 : 43,
    400,
    photo ? 86 : 109,
    2,
    info,
    x,
  );

  if (href) {
    const grid = qrMatrix(href);
    const scale = Math.floor(462 / (grid.length + 8));
    const left = 1295 - Math.floor((grid.length * scale) / 2);
    const top = 560 - Math.floor((grid.length * scale) / 2);
    c.fillStyle = "#090909";
    grid.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) c.fillRect(left + x * scale, top + y * scale, scale, scale);
      }),
    );
  } else {
    c.strokeStyle = "#b2b2b2";
    c.lineWidth = 3;
    c.setLineDash([14, 10]);
    c.strokeRect(1105, 370, 380, 380);
    c.setLineDash([]);
    c.textAlign = "center";
    label("QR", 1295, 599, 120, 700, 310, "#d2d2d2");
  }
  c.textAlign = "center";
  label(
    !href
      ? "QR after activation"
      : sample
        ? "Sample QR code"
        : "Scan to record attendance",
    1295,
    849,
    40,
    700,
    548,
  );
  if (href)
    label(
      sample ? "Preview only" : "Use your phone’s camera",
      1295,
      910,
      34,
      400,
      535,
      "#525252",
    );
  c.fillStyle = "#ccc";
  c.fillRect(100, 1010, 1480, 2);
  c.textAlign = "left";
  if (brand?.headline)
    label(brand.headline, 100, 1090, 35, 600, 1070, "#282828");
  c.textAlign = "right";
  label("Powered by Continua", 1580, 1090, 31, 500, 322, "#525252");
  c.restore();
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
