export function reductoPages(chunks) {
  const pages = [];
  for (const { blocks } of chunks)
    for (const block of blocks) {
      if (block.type === "Figure") continue;
      const n = block.bbox?.page;
      if (!Number.isInteger(n) || n < 1 || n > 40)
        throw Error("Missing page reference");
      const text = block.content
        .replace(/<br\s*\/?>/gi, " ")
        .replace(/<[^>]*>/g, "")
        .replaceAll("&amp;", "&")
        .replace(/[↑↓↕]/g, " ")
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => !/^[|: -]+$/.test(line))
        .map((line) =>
          (line.startsWith("|") ? line.replaceAll("|", " ") : line)
            .replace(/\s+/g, " ")
            .trim(),
        )
        .join("\n");
      pages[n - 1] = (pages[n - 1] ?? "") + text + "\n";
    }
  return Array.from(pages, (p) => p ?? "");
}
