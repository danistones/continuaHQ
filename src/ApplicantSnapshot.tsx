import { useState } from "react";
import {
  RequestIdentity,
  RequestProgress,
  RequestStatus,
  RequestTable,
} from "./ingot/spendix/RequestTable";
import { Badge, Icon } from "./ui";
import { fresh, visibleRows } from "./demo/scenario";
import { programs } from "./staff/fixture";
import "./staff/pool.css";

// Read the initial synthetic pool only. A visitor's changes in /demo stay there.
const groups = [
  [
    "All applicants",
    "Users",
    "Amelia Brooks",
    "Cameron Yu",
    "Luca Park",
    "Ari Tran",
    "Eli Rivera",
  ],
  ["Onboarding", "ClipboardBulk", "Sam Lee", "Isabel James", "Quinn Fox"],
  ["Ready to apply", "FileBulk", "Ari Tran", "Theo Allen", "Ava Hall"],
  ["Drafts", "Edit", "Amelia Brooks", "Eli Rivera", "Keira Wilson"],
  ["Submitted", "CircleCheckBulk", "Cameron Yu", "Luca Park", "Owen Scott"],
] as const;
const captions = [
  "Amelia has 60 points from her files. A language claim could add one more if the program verifies it.",
  "These students are still setting up their records. No application has been submitted.",
  "A student can finish setup and keep scores private. The program can still see their progress.",
  "Amelia is ready to review and sign. Keira has started her application. Neither has submitted yet.",
  "Cameron’s anatomy transcript is missing the lab section. Luca’s application is already in review.",
];
export function ApplicantSnapshot() {
  const [index, choose] = useState(0);
  const [pool] = useState(() => visibleRows(fresh()));
  const [stage, , ...names] = groups[index];
  const rows = names.flatMap((name) => pool.filter((r) => r.name === name));
  const counts = groups.map(
    (_, i) =>
      pool.filter(
        (r) => i === 0 || (r.stage === 5 ? 4 : Math.min(3, r.stage)) === i,
      ).length,
  );
  return (
    <section
      className="mk-frame"
      id="queue"
      tabIndex={-1}
      aria-labelledby="queue-title"
    >
      <div className="mk-window">
        <div className="mk-case-title">
          <h2 id="queue-title">Applicant pool</h2>
          <Badge tone="accent">Fictional data</Badge>
        </div>
        <div
          className="ap-stats"
          role="group"
          aria-label="Filter examples by stage"
        >
          {groups.map(([label, icon], i) => (
            <button
              type="button"
              key={label}
              onClick={() => choose(i)}
              aria-pressed={i === index}
              aria-controls="mk-samples"
            >
              <span>
                <Icon name={icon} size={17} />
                {label}
              </span>
              <b>{counts[i]}</b>
            </button>
          ))}
        </div>
        <div id="mk-samples">
          <RequestTable aria-label={rows.length + " examples · " + stage}>
            <thead>
              <tr>
                {[
                  "Applicant",
                  "Program / cohort",
                  "Progress",
                  "Status",
                  "From files",
                  "Projected",
                ].map((x) => (
                  <th key={x} scope="col">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const href = "/demo#/applicants/" + encodeURIComponent(r.id);
                const label =
                  r.status === "Needs information"
                    ? "Information requested"
                    : r.status;
                return (
                  <tr key={r.id}>
                    <td>
                      <RequestIdentity
                        href={href}
                        label={r.name}
                        sub={
                          r.stage === 1
                            ? "Onboarding · " + r.detail
                            : r.stage === 4
                              ? "Application · " + r.detail
                              : r.detail
                        }
                      />
                    </td>
                    <td>
                      <div className="font-medium">
                        {programs.find((p) => p.value === r.programId)?.label ??
                          "Undecided"}
                      </div>
                      <span className="text-xs text-fu-muted">
                        {r.cohort ?? "No cohort yet"}
                      </span>
                    </td>
                    <td>
                      <RequestProgress
                        value={r.stage}
                        label={
                          [
                            "Onboarding",
                            "Onboarded",
                            "Started",
                            r.detail,
                            "Submitted",
                          ][r.stage - 1]
                        }
                      />
                    </td>
                    <td>
                      <RequestStatus
                        tone={
                          r.status === "Needs information"
                            ? "red"
                            : r.status === "Draft"
                              ? "yellow"
                              : r.status === "Prospect"
                                ? "gray"
                                : "blue"
                        }
                      >
                        {label}
                      </RequestStatus>
                    </td>
                    {(["documented", "projected"] as const).map((key, i) => (
                      <td key={key} data-label={i ? "Projected" : "From files"}>
                        {r.score ? (
                          <span className="rq-number">
                            {r.score[key]}{" "}
                            <span className="text-xs text-fu-muted">
                              / {r.score.maximum}
                            </span>
                          </span>
                        ) : (
                          <span className="text-xs text-fu-muted">
                            {i ? "—" : r.reason}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </RequestTable>
          <p className="mk-caption" role="status">
            <Icon name="FileSearch" size={18} />
            <span>{captions[index]}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
