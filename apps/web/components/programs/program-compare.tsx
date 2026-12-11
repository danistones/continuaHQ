import { CertificationBadge } from "./certification-badge";
import { ProgramStatus } from "./program-status";
import type { CompareResult, ProgramViewState } from "./types";

export function ProgramCompareView({
  state,
  result,
  message,
}: {
  state: ProgramViewState;
  result?: CompareResult;
  message?: string;
}) {
  if (state === "loading") {
    return <ProgramStatus state="loading">Loading the program comparison.</ProgramStatus>;
  }
  if (state === "error") {
    return <ProgramStatus state="error">{message ?? "The comparison could not be loaded."}</ProgramStatus>;
  }
  if (state === "permission-denied") {
    return (
      <ProgramStatus state="permission-denied">
        {message ?? "This comparison is not available for this account."}
      </ProgramStatus>
    );
  }
  if (state === "not-found") {
    return (
      <ProgramStatus state="not-found">
        One of those programs is not published, so the comparison is unavailable.
      </ProgramStatus>
    );
  }
  if (state === "empty" || !result || result.programs.length < 2) {
    return (
      <ProgramStatus state="empty">
        Choose two or three published programs from the directory to compare prerequisites, recency, exams,
        selection, and cycles.
      </ProgramStatus>
    );
  }

  return (
    <div className="program-enter overflow-x-auto rounded-fu-lg border border-fu-line bg-fu-surface shadow-fu-card">
      <table className="min-w-full text-left text-sm">
        <caption className="px-4 py-3 text-left text-sm text-fu-body">
          Published requirements only. Unknown values stay unknown.
        </caption>
        <thead>
          <tr className="border-b border-fu-line">
            <th scope="col" className="px-4 py-3 font-medium text-fu-ink">
              Item
            </th>
            {result.programs.map((program) => (
              <th key={program.slug} scope="col" className="px-4 py-3 font-medium text-fu-ink">
                <a href={`/programs/${program.slug}`} className="hover:underline">
                  {program.name}
                </a>
                <div className="mt-1 font-normal text-fu-muted">{program.institutionName}</div>
                <div className="mt-2">
                  <CertificationBadge label={program.badgeLabel} tone="source" />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => (
            <tr key={row.key} className="border-b border-fu-line align-top">
              <th scope="row" className="px-4 py-3 font-medium text-fu-ink">
                {row.label}
              </th>
              {row.values.map((value) => (
                <td key={`${row.key}-${value.slug}`} className="px-4 py-3 text-fu-body">
                  {value.known ? value.text : "Unknown"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
