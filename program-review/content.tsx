import { Icon } from "../src/ui";
import {
  ofKind,
  type Entry,
  type RecordSet,
  type Path,
  type ReviewLog,
} from "./model.ts";

export type Field = {
  name: string;
  type: string;
  optional: boolean;
  usage: string;
  target?: string;
};
export type TableInfo = {
  name: string;
  label: string;
  description: string;
  group: string;
  local: boolean;
  rows: Field[];
  indexes: { name: string; columns: string[]; usage: string }[];
  variants: { kind: string; rows: Field[] }[];
};
declare const __DOSSIER__: RecordSet & {
  dictionary: TableInfo[];
  articulations: import("./articulation.ts").Articulation[];
  caseNotes?: import("./caseNotes.ts").CaseNotes;
  recordDocs: import("./record.ts").SourceDoc[] | null;
  counts: Record<string, number>;
  log: ReviewLog | null;
};
import { createContext, useContext } from "react";
export const dossier: typeof __DOSSIER__ =
  import.meta.env.MODE === "offline" ? __DOSSIER__ : ({} as typeof __DOSSIER__);
export const DossierContext = createContext<RecordSet>(dossier);
export const useDossier = () => useContext(DossierContext);
export const first = <K extends Entry["value"]["kind"]>(path: Path, k: K) =>
  ofKind(path, k)[0] as Entry<K> | undefined;
export const link = (key: string, sources = dossier.sources) =>
  sources.find((s) => s.key === key && s.state === "Captured")?.url;
// One canonical destination per resource, even when several rules cite it.
export function resourcesFor(path: Path) {
  const seen = new Set<string>();
  return ofKind(path, "detail").flatMap((entry) => {
    if (entry.value.category !== "resource") return [];
    const source = entry.evidence[0]?.source;
    const href = source && link(source, path.sources);
    if (!href || seen.has(href)) return [];
    seen.add(href);
    return [
      {
        href,
        key: entry.key,
        title: entry.title,
        note: entry.value.text,
        pdf:
          (path.sources ?? dossier.sources).find((s) => s.key === source)
            ?.kind === "pdf",
      },
    ];
  });
}
export const resource = (path: Path, key: string) =>
  resourcesFor(path).find((r) => r.key === key)?.href;
export function Out({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <Icon name="arrow-up-right" size={14} />
    </a>
  );
}
export function Refs({ entry }: { entry: Entry }) {
  return (
    <div className="refs">
      {entry.evidence.map((e) => (
        <Out key={e.source + e.locator} href={link(e.source)}>
          {dossier.sources.find((s) => s.key === e.source)?.title} · {e.locator}
        </Out>
      ))}
    </div>
  );
}
export function prettyDate(iso: string, long = false) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: long ? "long" : "short",
    day: "numeric",
    year: "numeric",
  });
}
export function range(p: Path) {
  const w = first(p, "window")?.value;
  return w
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
        .formatRange(new Date(w.opensOn), new Date(w.closesOn))
        .replace(/\s*–\s*/g, "–")
    : "Dates pending";
}
export function cost(v: Extract<Entry["value"], { kind: "cost" }>) {
  const f = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: v.currency,
    maximumFractionDigits: 0,
  });
  return f.format(v.min) + "–" + f.format(v.max);
}
export const time = (t: string) =>
  new Date("2000-01-01T" + t + "Z").toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
export const short = (v: Entry["value"]) => {
  switch (v.kind) {
    case "course":
      return [
        v.options.map((o) => o.code + " (" + o.relation + ")").join(", "),
        v.area,
        v.grade ? "Minimum " + v.grade : "",
        v.years ? v.years + " years" : "",
        v.lab === "inPerson" ? "In-person lab" : "",
        v.advice,
        v.restrictions.join(" "),
        v.transfer,
      ]
        .filter(Boolean)
        .join(" · ");
    case "condition":
      return (
        (v.minimum !== undefined
          ? v.category === "gpa"
            ? v.minimum.toFixed(2) + " minimum · "
            : v.minimum + "% minimum · "
          : "") + v.guidance
      );
    case "window":
      return (
        prettyDate(v.opensOn) +
        " – " +
        prettyDate(v.closesOn) +
        (v.closesAtLocal
          ? " · " + v.closesAtLocal
          : " · Closing time not specified")
      );
    case "session":
      return (
        prettyDate(v.date) +
        " · " +
        time(v.starts) +
        "–" +
        time(v.ends) +
        " · " +
        v.location
      );
    case "factor":
      return (
        v.max +
        " points maximum. " +
        v.bands.map((b) => b.label + " → " + b.points).join(" · ") +
        ". " +
        v.guidance +
        " " +
        v.proof
      );
    case "selection":
      return [
        v.summary,
        ...v.stages.map(
          (s) => (s.seatShare ? s.seatShare + "% · " : "") + s.description,
        ),
      ].join(" ");
    case "cost":
      return cost(v) + " · " + v.note;
    case "outcome":
      return (
        v.period + " · " + v.percent + "% · " + v.sample + " first-time testers"
      );
    case "detail":
      return v.text;
  }
};
export function Attention({ children }: { children: React.ReactNode }) {
  return (
    <div className="attention">
      <Icon name="AlertTriangleBulk" size={18} />
      <div>{children}</div>
    </div>
  );
}
