/** Local QR encoder for session check-in codes. Byte mode, error correction M. */

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let value = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = value;
    LOG[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function mul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function rsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= mul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], degree: number): number[] {
  const gen = rsGenerator(degree);
  const ecc = new Array(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ ecc[0];
    ecc.shift();
    ecc.push(0);
    if (factor !== 0) {
      for (let i = 0; i < degree; i++) ecc[i] ^= mul(gen[i + 1], factor);
    }
  }
  return ecc;
}

type VersionSpec = {
  version: number;
  dataCodewords: number;
  eccPerBlock: number;
  blocks: number;
};

const VERSIONS: VersionSpec[] = [
  { version: 1, dataCodewords: 16, eccPerBlock: 10, blocks: 1 },
  { version: 2, dataCodewords: 28, eccPerBlock: 16, blocks: 1 },
  { version: 3, dataCodewords: 44, eccPerBlock: 26, blocks: 1 },
  { version: 4, dataCodewords: 64, eccPerBlock: 18, blocks: 2 },
  { version: 5, dataCodewords: 86, eccPerBlock: 24, blocks: 2 },
  { version: 6, dataCodewords: 108, eccPerBlock: 16, blocks: 4 },
  { version: 7, dataCodewords: 124, eccPerBlock: 18, blocks: 4 },
  { version: 8, dataCodewords: 154, eccPerBlock: 22, blocks: 4 },
  { version: 9, dataCodewords: 182, eccPerBlock: 22, blocks: 5 },
  { version: 10, dataCodewords: 216, eccPerBlock: 26, blocks: 5 },
];

const ALIGNMENT: Record<number, number[]> = {
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function capacity(spec: VersionSpec): number {
  const countBits = spec.version >= 10 ? 16 : 8;
  return Math.floor((spec.dataCodewords * 8 - 4 - countBits) / 8);
}

function bitsToBytes(bits: number[]): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0;
    for (let j = 0; j < 8; j++) value = (value << 1) | (bits[i + j] ?? 0);
    bytes.push(value);
  }
  return bytes;
}

function encodeData(text: string, spec: VersionSpec): number[] {
  const bytes = Array.from(new TextEncoder().encode(text));
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, spec.version >= 10 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);
  const capacityBits = spec.dataCodewords * 8;
  const terminator = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const data = bitsToBytes(bits);
  const pads = [0xec, 0x11];
  let pad = 0;
  while (data.length < spec.dataCodewords) {
    data.push(pads[pad % 2]);
    pad++;
  }
  return data;
}

function interleave(data: number[], spec: VersionSpec): number[] {
  const shortLen = Math.floor(spec.dataCodewords / spec.blocks);
  const longCount = spec.dataCodewords % spec.blocks;
  const shortCount = spec.blocks - longCount;
  const blocks: number[][] = [];
  const eccBlocks: number[][] = [];
  let offset = 0;
  for (let i = 0; i < spec.blocks; i++) {
    const len = i < shortCount ? shortLen : shortLen + (longCount > 0 ? 1 : 0);
    const block = data.slice(offset, offset + len);
    offset += len;
    blocks.push(block);
    eccBlocks.push(rsEncode(block, spec.eccPerBlock));
  }
  const out: number[] = [];
  const maxLen = Math.max(...blocks.map((block) => block.length));
  for (let i = 0; i < maxLen; i++) {
    for (const block of blocks) if (i < block.length) out.push(block[i]);
  }
  for (let i = 0; i < spec.eccPerBlock; i++) {
    for (const block of eccBlocks) out.push(block[i]);
  }
  return out;
}

function sizeOf(version: number): number {
  return version * 4 + 17;
}

function blank(size: number): Array<Array<boolean | null>> {
  return Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null),
  );
}

function setFinder(
  grid: Array<Array<boolean | null>>,
  row: number,
  col: number,
) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = row + r;
      const cc = col + c;
      if (rr < 0 || cc < 0 || rr >= grid.length || cc >= grid.length) continue;
      const inRing = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const dark =
        inRing &&
        (r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      grid[rr][cc] = inRing ? dark : false;
    }
  }
}

function setAlignment(grid: Array<Array<boolean | null>>, version: number) {
  const centers = ALIGNMENT[version];
  if (!centers) return;
  for (const row of centers) {
    for (const col of centers) {
      if (grid[row][col] !== null) continue;
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
          grid[row + r][col + c] = dark;
        }
      }
    }
  }
}

function reserveFormat(grid: Array<Array<boolean | null>>) {
  const size = grid.length;
  for (let i = 0; i < 9; i++) {
    if (grid[8][i] === null) grid[8][i] = false;
    if (grid[i][8] === null) grid[i][8] = false;
  }
  for (let i = 0; i < 8; i++) {
    if (grid[8][size - 1 - i] === null) grid[8][size - 1 - i] = false;
    if (grid[size - 1 - i][8] === null) grid[size - 1 - i][8] = false;
  }
  grid[size - 8][8] = true;
}

function placeData(grid: Array<Array<boolean | null>>, codewords: number[]) {
  const size = grid.length;
  const bits: number[] = [];
  for (const byte of codewords) {
    for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  }
  let index = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (grid[row][c] !== null) continue;
        grid[row][c] = (bits[index] ?? 0) === 1;
        index++;
      }
    }
    upward = !upward;
  }
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function applyMask(
  grid: boolean[][],
  reserved: boolean[][],
  mask: number,
): boolean[][] {
  return grid.map((row, r) =>
    row.map((value, c) =>
      reserved[r][c] ? value : maskBit(mask, r, c) ? !value : value,
    ),
  );
}

function formatBits(mask: number): number {
  const data = (0b00 << 3) | mask;
  let bits = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((bits >> i) & 1) bits ^= 0x537 << (i - 10);
  }
  return ((data << 10) | bits) ^ 0x5412;
}

function drawFormat(grid: boolean[][], mask: number) {
  const size = grid.length;
  const bits = formatBits(mask);
  const bit = (i: number) => ((bits >> i) & 1) === 1;
  for (let i = 0; i < 15; i++) {
    const dark = bit(i);
    if (i < 6) grid[i][8] = dark;
    else if (i < 8) grid[i + 1][8] = dark;
    else grid[size - 15 + i][8] = dark;

    if (i < 8) grid[8][size - i - 1] = dark;
    else if (i < 9) grid[8][15 - i] = dark;
    else grid[8][15 - i - 1] = dark;
  }
  grid[size - 8][8] = true;
}

function penalty(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  const runScore = (line: boolean[]) => {
    let run = 1;
    for (let i = 1; i < line.length; i++) {
      if (line[i] === line[i - 1]) run++;
      else {
        if (run >= 5) score += run - 2;
        run = 1;
      }
    }
    if (run >= 5) score += run - 2;
  };
  for (let r = 0; r < size; r++) runScore(grid[r]);
  for (let c = 0; c < size; c++) runScore(grid.map((row) => row[c]));
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const value = grid[r][c];
      if (
        value === grid[r][c + 1] &&
        value === grid[r + 1][c] &&
        value === grid[r + 1][c + 1]
      )
        score += 3;
    }
  }
  let dark = 0;
  for (const row of grid) for (const cell of row) if (cell) dark++;
  score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
  return score;
}

export function qrMatrix(text: string): boolean[][] {
  const length = new TextEncoder().encode(text).length;
  const spec = VERSIONS.find((item) => capacity(item) >= length);
  if (!spec) throw new Error("The check-in code is too long for a QR symbol.");
  const codewords = interleave(encodeData(text, spec), spec);
  const size = sizeOf(spec.version);
  const grid = blank(size);
  setFinder(grid, 0, 0);
  setFinder(grid, 0, size - 7);
  setFinder(grid, size - 7, 0);
  setAlignment(grid, spec.version);
  for (let i = 8; i < size - 8; i++) {
    if (grid[6][i] === null) grid[6][i] = i % 2 === 0;
    if (grid[i][6] === null) grid[i][6] = i % 2 === 0;
  }
  reserveFormat(grid);
  if (spec.version >= 7) {
    // Encode both copies of the version information for long preview hosts.
    let remainder = spec.version << 12;
    for (let i = 17; i >= 12; i--)
      if ((remainder >> i) & 1) remainder ^= 0x1f25 << (i - 12);
    const versionBits = (spec.version << 12) | remainder;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        const dark = !!(versionBits & (1 << (3 * i + j)));
        grid[i][size - 11 + j] = dark;
        grid[size - 11 + j][i] = dark;
      }
    }
  }
  const reserved = grid.map((row) => row.map((cell) => cell !== null));
  placeData(grid, codewords);
  const filled = grid.map((row) => row.map((cell) => cell === true));
  let best = applyMask(filled, reserved, 0);
  drawFormat(best, 0);
  let bestScore = penalty(best);
  for (let mask = 1; mask < 8; mask++) {
    const candidate = applyMask(filled, reserved, mask);
    drawFormat(candidate, mask);
    const score = penalty(candidate);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

export function qrSvg(text: string, moduleSize = 6): string {
  const matrix = qrMatrix(text);
  const quiet = 4;
  const dimension = (matrix.length + quiet * 2) * moduleSize;
  const rects: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (!matrix[r][c]) continue;
      rects.push(
        `<rect x="${(c + quiet) * moduleSize}" y="${(r + quiet) * moduleSize}" width="${moduleSize}" height="${moduleSize}" />`,
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimension} ${dimension}" width="${dimension}" height="${dimension}" role="img" aria-label="Session form QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#ffffff"/> <g fill="#111111">${rects.join("")}</g></svg>`;
}
