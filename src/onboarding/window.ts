import type { Plan } from "../../convex/intake";
export function applicationDates(window: NonNullable<Plan["window"]>) {
  const range = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
    .formatRange(new Date(window.opens), new Date(window.closes))
    .replace(/\s*–\s*/g, "–");
  return (window.name ? window.name + " · " : "") + "Applications " + range;
}
