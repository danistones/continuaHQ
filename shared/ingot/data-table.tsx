"use client";
import { useMemo, useState } from "react";
import { Badge } from "./badge";
import { Checkbox } from "./checkbox";
import { Icon } from "./icons";
import { SearchField } from "./search-field";
import { cx } from "./cx";

export interface Txn {
  id: string;
  customer: string;
  date: string;
  amount: number;
  status: "Paid" | "Pending" | "Failed" | "Refunded";
  program?: string;
}

const DEFAULT: Txn[] = [
  { id: "APP-2041", customer: "Maya Chen", date: "Nov 06, 2026", amount: 3.82, status: "Paid", program: "Nursing" },
  { id: "APP-2040", customer: "Jordan Hale", date: "Nov 05, 2026", amount: 3.41, status: "Pending", program: "Business" },
  { id: "APP-2039", customer: "Priya Shah", date: "Nov 05, 2026", amount: 3.91, status: "Paid", program: "Education" },
  { id: "APP-2038", customer: "Luis Ortega", date: "Nov 04, 2026", amount: 2.74, status: "Failed", program: "Engineering" },
  { id: "APP-2037", customer: "Amira Cole", date: "Nov 03, 2026", amount: 3.55, status: "Refunded", program: "Nursing" },
  { id: "APP-2036", customer: "Noah Patel", date: "Nov 02, 2026", amount: 3.18, status: "Paid", program: "Business" },
];

const TONE = { Paid: "positive", Pending: "warning", Failed: "negative", Refunded: "neutral" } as const;

/** Applications table: sortable score, row selection with bulk bar, status pills, and a text filter. */
export function DataTable({ rows = DEFAULT, filterable = true }: { rows?: Txn[]; filterable?: boolean }) {
  const [desc, setDesc] = useState(true);
  const [sel, setSel] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => rows.filter((row) => `${row.id} ${row.customer} ${row.program ?? ""} ${row.status}`.toLowerCase().includes(query.toLowerCase())),
    [rows, query],
  );
  const sorted = useMemo(() => [...filtered].sort((a, b) => (desc ? b.amount - a.amount : a.amount - b.amount)), [filtered, desc]);
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <div className="w-full overflow-hidden rounded-fu-lg border border-fu-line bg-fu-surface">
      {filterable ? (
        <div className="border-b border-fu-line px-4 py-3">
          <SearchField placeholder="Filter applications" shortcut="" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      ) : null}
      {sel.length > 0 && (
        <div className="flex items-center justify-between border-b border-fu-line bg-fu-sunken px-4 py-2 text-[13px]">
          <span className="text-fu-body">{sel.length} selected</span>
          <button className="font-medium text-fu-accent-text" onClick={() => setSel([])}>
            Clear
          </button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <thead className="bg-fu-sunken text-[11px] font-medium uppercase tracking-[0.04em] text-fu-muted">
            <tr>
              <th className="w-10 py-2.5 pl-4" />
              <th className="py-2.5 font-medium">Application</th>
              <th className="py-2.5 font-medium">Student</th>
              <th className="py-2.5 font-medium">Received</th>
              <th className="py-2.5 pr-4 text-right font-medium">
                <button className="inline-flex items-center gap-1 uppercase hover:text-fu-ink" onClick={() => setDesc((d) => !d)}>
                  Score
                  <Icon name="chevron-down" size={12} className={cx("transition-transform", !desc && "rotate-180")} />
                </button>
              </th>
              <th className="py-2.5 pr-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.id} className={cx("border-t border-fu-line transition-colors hover:bg-fu-sunken", sel.includes(r.id) && "bg-fu-accent-soft/50")}>
                <td className="py-3 pl-4">
                  <Checkbox defaultChecked={sel.includes(r.id)} onCheckedChange={() => toggle(r.id)} />
                </td>
                <td className="py-3 font-fu-mono text-xs text-fu-muted">{r.id}</td>
                <td className="py-3 font-medium text-fu-ink">{r.customer}</td>
                <td className="py-3 text-fu-muted">{r.date}</td>
                <td className="py-3 pr-4 text-right font-medium tabular-nums text-fu-ink">{r.amount.toFixed(2)}</td>
                <td className="py-3 pr-4">
                  <Badge tone={TONE[r.status]}>{r.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
