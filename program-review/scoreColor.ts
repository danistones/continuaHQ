// Percent of possible points, never an admission threshold. Separate ink and
// meter colors keep the score legible even around yellow and pale green.
const palette = [
  [0, "#b42336", "#de3847"],
  [15, "#c12632", "#f04744"],
  [35, "#b34210", "#f78028"],
  [55, "#926009", "#f6be22"],
  [68, "#80680c", "#eaca30"],
  [78, "#597817", "#b5d750"],
  [85, "#337b30", "#80d873"],
  [90, "#087e40", "#20ce63"],
  [100, "#037448", "#00b75b"],
] as const;
function mix(a: string, b: string, t: number) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) => {
        const channel = (s: string) => Number.parseInt(s.slice(i, i + 2), 16);
        return Math.round(channel(a) * (1 - t) + channel(b) * t)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}
export function scenarioColor(score: number, max?: number) {
  if (!max || max < 0 || !Number.isFinite(score))
    return { ink: "#536174", meter: "#98a5b8" };
  const percent = Math.max(0, Math.min(100, (100 * score) / max));
  const i = palette.findIndex(([p], i) => i > 0 && percent <= p);
  const a = palette[i - 1],
    b = palette[i],
    t = (percent - a[0]) / (b[0] - a[0]);
  return { ink: mix(a[1], b[1], t), meter: mix(a[2], b[2], t) };
}
