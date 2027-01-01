import type { FunctionReturnType } from "convex/server";
import type { internal } from "../../convex/_generated/api";
export type Kit = FunctionReturnType<typeof internal.collegeBrands.read>;
export type Appearance = Omit<Kit, "revision" | "updatedAt" | "photos">;
export type Positions = NonNullable<Appearance["positions"]>;
export type Layout = keyof Positions;
export type Position = Positions[Layout];
export function positionsOf(
  brand?: Pick<Appearance, "focusX" | "focusY" | "positions">,
): Positions {
  if (brand?.positions) return brand.positions;
  const original = {
    x: brand?.focusX ?? 50,
    y: brand?.focusY ?? 50,
    zoom: 100,
  };
  return { flyer: original, qr: original, form: original };
}

export function photoStyle({ x, y, zoom }: Position) {
  const anchor = x + "% " + y + "%";
  return {
    objectPosition: anchor,
    transformOrigin: anchor,
    transform: "scale(" + zoom / 100 + ")",
  };
}

export type Change = Omit<Kit, "updatedAt" | "photo" | "logo" | "photos"> & {
  choice?: number;
  positionEdits?: { choice: number; positions: Positions }[];
  removeChoice?: number;
  photoName?: string;
  libraryOnly?: boolean;
  uploadName?: string;
  photo?: string | null;
  logo?: string | null;
};
export function reindexPositions(
  edits: Record<number, Positions>,
  removed: number,
) {
  const next: Record<number, Positions> = {};
  for (const [key, crop] of Object.entries(edits)) {
    const index = Number(key);
    if (index !== removed) next[index > removed ? index - 1 : index] = crop;
  }
  return next;
}
export type KitService = {
  read: () => Promise<Kit>;
  save: (change: Change) => Promise<Kit>;
};
export const defaults = (code: string): Kit => ({
  revision: 0,
  photos: [],
  updatedAt: 0,
  photo: null,
  logo: null,
  headline: "",
  color: code === "long-beach-city-college" ? "#da291c" : "#185188",
  focusX: 50,
  focusY: 50,
});
// Darken only interactive elements until white labels have 4.5:1 contrast.
export function readable(hex: string) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = () =>
    rgb.reduce(
      (v, c, i) =>
        v +
        [0.2126, 0.7152, 0.0722][i] *
          (c <= 10 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4),
      0,
    );
  while (light() > 0.183)
    rgb.forEach((c, i) => (rgb[i] = Math.floor(c * 0.95)));
  return "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
}
export async function prepareImage(file: File, logo: boolean) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 20 * 1024 * 1024
  )
    throw Error("Choose a JPG, PNG or WebP up to 20 MB.");
  let img: ImageBitmap;
  try {
    img = await createImageBitmap(file);
  } catch {
    throw Error("That image couldn’t be opened. Choose another file.");
  }
  try {
    if (img.width * img.height > 64000000)
      throw Error("Choose an image under 64 megapixels.");
    const canvas = document.createElement("canvas");
    const size = Math.max(img.width, img.height);
    for (
      let edge = logo ? 768 : 2560;
      edge >= 256;
      edge = Math.floor(edge * 0.8)
    ) {
      const scale = Math.min(1, edge / size);
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d")!;
      if (!logo) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Re-encoding discards source metadata and prevents uploading the original.
      const data = canvas.toDataURL(logo ? "image/png" : "image/jpeg", 0.9);
      if (
        data.startsWith("data:image/") &&
        data.length <= (logo ? 300000 : 1100000)
      )
        return data;
    }
    throw Error("Choose a smaller image.");
  } finally {
    img.close();
  }
}
