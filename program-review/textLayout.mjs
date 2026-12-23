// Reconstruct lines and keep separately printed columns apart. PDF.js emits
// fragments in drawing order, which is not necessarily reading order.
export function assemble(items, width) {
  const rows = [];
  for (const part of items
    .filter((t) => t.str?.trim() && t.transform[0] > 0)
    .sort((a, b) => b.transform[5] - a.transform[5])) {
    const y = part.transform[5];
    let line = rows.at(-1);
    if (!line || Math.abs(line.y - y) > 2) {
      line = { y, items: [] };
      rows.push(line);
    }
    line.items.push(part);
  }
  return rows
    .map(({ items }) => {
      let line = "",
        last = 0;
      for (const t of items.sort((a, b) => a.transform[4] - b.transform[4])) {
        const x = t.transform[4];
        const offset = Math.round((x * 240) / width);
        const gap = x - last;
        if (!line || gap > 10)
          line = line.padEnd(Math.min(260, Math.max(line.length + 1, offset)));
        else if (gap > 1 || /^\s/.test(t.str)) line += " ";
        line += t.str.trim();
        last = x + t.width;
      }
      return line;
    })
    .join("\n");
}
