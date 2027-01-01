// Loopo DataTable adapted for admissions records, ordering and keyboard navigation.
import { useState } from "react";
import { State, AvatarGroup } from "../ui";
import { Icon } from "./icons";
import { cx } from "./cx";
import type { Applicant } from "../data/model";
export function DataTable({
  rows,
  onOpen,
}: {
  rows: Applicant[];
  onOpen: (r: Applicant) => void;
}) {
  const [desc, setDesc] = useState(true);
  const sorted = [...rows].sort(
    (a, b) => (desc ? -1 : 1) * (a.history[0].at - b.history[0].at),
  );
  return (
    <div className="w-full overflow-hidden rounded-fu-lg border border-fu-line bg-fu-surface">
      <div className="overflow-x-auto">
        <table className="demo-queue w-full text-left text-sm">
          <thead className="bg-fu-sunken text-xs font-medium uppercase tracking-[0.04em] text-fu-muted">
            <tr>
              <th>Applicant</th>
              <th>Documents</th>
              <th>Status</th>
              <th aria-sort={desc ? "descending" : "ascending"}>
                <button
                  className="inline-flex items-center gap-1 uppercase hover:text-fu-ink"
                  onClick={() => setDesc(!desc)}
                >
                  Updated
                  <Icon
                    name="chevron-down"
                    size={16}
                    className={cx(
                      "transition-transform",
                      !desc && "rotate-180",
                    )}
                  />
                </button>
              </th>
              <th aria-label="Open" />
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr
                key={r.id}
                className="border-t border-fu-line transition-colors hover:bg-fu-sunken"
                onClick={() => onOpen(r)}
              >
                <td>
                  <button
                    className="flex gap-3 items-center text-left"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(r);
                    }}
                  >
                    <AvatarGroup names={[r.name]} size={34} />
                    <span>
                      <strong>{r.name}</strong>
                      <small>{r.id}</small>
                    </span>
                  </button>
                </td>
                <td>
                  {r.docs.filter((d) => d.status === "Approved").length} of 2
                  approved
                </td>
                <td>
                  <State label={r.status} />
                </td>
                <td>
                  {new Date(r.history[0].at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </td>
                <td>
                  <Icon name="chevron-right" className="chev" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
