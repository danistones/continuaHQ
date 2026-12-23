import { reviewGroup } from "./reviewEvidence";
import {
  facts,
  fileSource,
  holderStatus,
  ReadingCheck,
  SourceInfo,
} from "./DocumentReading";
import { waitingForGrade } from "../../convex/evidence";

import { confirmedRecords } from "./confirmed";
import { lazy, Suspense } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { generic } from "../../convex/intake";
import { Button, Dialog, Icon, Badge, type IconName } from "../ui";

const Points = lazy(() => import("./Points"));
type Profile = FunctionReturnType<typeof api.onboarding.get>;
type DocumentRow = Profile["documents"][number];
export function documentTitle(row: DocumentRow) {
  const t = row.target;
  return t.kind === "school"
    ? t.school
    : t.kind === "teas"
      ? "ATI TEAS"
      : t.label;
}

function documentNotes(row: DocumentRow) {
  const { file, target } = row;
  const r = file?.reading;
  const notes: string[] = [];
  if (!file || !r || !file.checkedKind)
    return [
      file
        ? "Replace this PDF to check its contents."
        : "Upload your transcript.",
    ];
  if (file.nameMatch === "different")
    notes.push("Check the name on this document against Personal information.");
  if (target.kind === "school") {
    if (!r.record?.courses.length)
      notes.push("Check the original PDF. No course rows could be read.");
    if (r.record?.checkAwardPage)
      notes.push(
        "Check the award on page " +
          r.record.checkAwardPage +
          ". The details are unclear.",
      );
    else if (
      "awardExpected" in row &&
      row.awardExpected &&
      !r.record?.awards?.length
    )
      notes.push(
        "You expected an award. Check whether your degree or certificate is posted.",
      );
  }
  return notes;
}

export function StudentNotes({ profile }: { profile: Profile }) {
  const docs = profile.documents.map((row) => ({
    row,
    title: documentTitle(row),
    notes: documentNotes(row),
    pending: row.file?.reading?.record?.courses.filter(waitingForGrade) ?? [],
  }));
  const checks = profile.checks.filter((c) => c.status !== "found");
  const saved = docs.filter(({ row }) => row.file?.reading);
  const actions = docs.filter((d) => d.notes.length || d.pending.length);
  const hasFlags = actions.length > 0 || checks.length > 0;
  const matched = profile.checks.filter((c) => c.status === "found");
  return (
    <Dialog
      className="student-notes"
      title="Record notes"
      trigger={
        <Button
          aria-label="Record notes"
          className="notes-trigger"
          variant="secondary"
          type="button"
          size="sm"
          leading={<Icon name="BookBulk" size={17} />}
        >
          Notes
          {hasFlags && (
            <span className="note-dot" aria-label="Items to review" />
          )}
        </Button>
      }
    >
      <div className="record-view">
        {!docs.length && !checks.length ? (
          <p>Add a college to start your record.</p>
        ) : hasFlags ? (
          <section className="note-actions">
            <div className="review-heading">
              <Icon name="AlertTriangleBulk" size={18} />
              <h3>Needs attention</h3>
            </div>
            {actions.map(({ row, title, notes, pending }) => (
              <section key={row.target.kind + title}>
                <h4>{title}</h4>
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
                {pending.length > 0 && (
                  <>
                    <p>
                      Upload an updated transcript when these grades are posted.
                    </p>
                    <ul>
                      {pending.map((c, i) => (
                        <li key={i}>
                          <strong>{c.code}</strong> {c.title}{" "}
                          <span>{c.term}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            ))}
            {checks.length > 0 && (
              <section>
                <h4>Program requirements</h4>
                {checks.map((c) => (
                  <CheckResult key={c.program + c.key} check={c} />
                ))}
              </section>
            )}
          </section>
        ) : (
          <div className="review-heading note-clear">
            <Icon name="CircleCheckBulk" size={18} />
            No outstanding checks in these files
          </div>
        )}
        {!!saved.length && (
          <section className="record-groups">
            <h3>Uploaded documents</h3>
            {saved.map(({ row, title }) => {
              const file = row.file!,
                r = file.reading!;
              const awards = r.record?.awards?.length ?? 0;
              return (
                <details key={row.target.kind + title}>
                  <summary>{title}</summary>
                  <div className="doc-identity">
                    {holderStatus(file)}
                    <SourceInfo
                      label="File details"
                      text={[r.holder, fileSource(file)]
                        .filter(Boolean)
                        .join(" · ")}
                    />
                  </div>
                  {row.target.kind === "school" && (
                    <p>
                      {awards
                        ? awards +
                          (awards === 1 ? " posted award" : " posted awards")
                        : "No posted awards identified"}
                    </p>
                  )}
                  {facts(r).map(({ label, value, source }, i) => (
                    <div className="document-metric" key={i}>
                      {label} <strong>{value}</strong>
                      <SourceInfo label={label + " details"} text={source} />
                    </div>
                  ))}
                  <ReadingCheck file={file} title={title} />
                </details>
              );
            })}
          </section>
        )}
        {!!matched.length && (
          <details className="matched-checks">
            <summary>
              Matched requirements <span>{matched.length}</span>
            </summary>
            {matched.map((c) => (
              <CheckResult key={c.program + c.key} check={c} />
            ))}
          </details>
        )}
      </div>
    </Dialog>
  );
}

export function Estimate({ profile }: { profile: Profile }) {
  if (!profile.draft.pathways.includes(generic)) return null;
  const { files, choices } = confirmedRecords(profile);
  return files.length ? (
    <Suspense fallback={<small>Calculating points…</small>}>
      <Points files={files} choices={choices} />
    </Suspense>
  ) : null;
}
const groups = [
  ["student", "Check your documents", "AlertTriangleBulk"],
  ["grade", "Waiting for final grades", "ClockBulk"],
  ["college", "College review", "BuildingBankBulk"],
  ["matched", "Evidence found", "CircleCheckBulk"],
] as const;
type Check = Profile["checks"][number];
function evidenceMessage(c: Check) {
  switch (c.status) {
    case "award_other":
      return "This award is outside the criteria. Check your selection or provide another award.";
    case "not_found":
      return "No match in the linked file. Check your selection or choose another file.";
    case "missing":
      return "Choose a source or upload proof.";
    case "award_review":
      return "Award details need confirmation.";
    case "review":
      return undefined;
    case "found":
      return reviewGroup(c) === "college"
        ? "Supporting document found."
        : undefined;
  }
}

export function Findings({
  profile,
  openDocuments,
}: {
  profile: Profile;
  openDocuments: () => void;
}) {
  const flags = profile.documents.flatMap((row) =>
    documentNotes(row).map((note) => ({ title: documentTitle(row), note })),
  );
  if (!profile.checks.length && !flags.length) return null;
  return (
    <section className="evidence-review">
      <h2>Evidence check</h2>
      {groups.map(([group, title, icon]) => {
        const checks = profile.checks.filter((c) => reviewGroup(c) === group);
        const count = checks.length + (group === "student" ? flags.length : 0);
        if (!count) return null;
        const items = (
          <ul>
            {group === "student" &&
              flags.map(({ title, note }) => (
                <li key={title + note}>
                  <strong>{title}</strong>
                  <small>{note}</small>
                </li>
              ))}
            {checks.map((c) => (
              <li key={c.program + c.key}>
                <strong>{c.title.split(" · ")[0]}</strong>
                {c.document && (
                  <SourceInfo
                    label={c.title + " source"}
                    text={[c.detail, c.document, c.page && "Page " + c.page]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                )}
                {evidenceMessage(c) && <small>{evidenceMessage(c)}</small>}
              </li>
            ))}
          </ul>
        );
        const heading = (
          <>
            <Icon name={icon} size={18} />
            {title} <span>{count}</span>
          </>
        );
        return group === "matched" ? (
          <details key={group} className="evidence-set" data-group={group}>
            <summary>
              {heading}
              <Icon name="chevron-right" size={16} />
            </summary>
            {items}
          </details>
        ) : (
          <section className="evidence-set" key={group} data-group={group}>
            <h3>{heading}</h3>
            {group === "grade" && (
              <p>
                No action now. Upload an updated transcript once grades post.
              </p>
            )}
            {group === "college" && (
              <p>
                No action needed for setup. Eligibility is checked when you
                apply.
              </p>
            )}
            {items}
            {group === "student" && (
              <Button
                variant="secondary"
                type="button"
                size="sm"
                onClick={openDocuments}
              >
                Check files
              </Button>
            )}
          </section>
        );
      })}
    </section>
  );
}

function CheckResult({ check: c }: { check: Profile["checks"][number] }) {
  return (
    <div className="intake-factor">
      <span>
        {c.title}
        {c.detail && <small>{c.detail}</small>}
        {c.document && (
          <SourceInfo
            label={c.title + " source"}
            text={c.document + (c.page ? " · Page " + c.page : "")}
          />
        )}
      </span>
      <Badge
        tone={
          c.status === "found"
            ? "positive"
            : c.status === "missing"
              ? "neutral"
              : "warning"
        }
      >
        {c.status === "found"
          ? "Matched"
          : c.status === "award_other"
            ? "Outside criteria"
            : c.status === "award_review"
              ? "College decision"
              : c.status === "pending_grade"
                ? "Awaiting grade"
                : c.status === "not_found"
                  ? "Not found"
                  : c.status === "review"
                    ? "College decision"
                    : "Missing"}
      </Badge>
    </div>
  );
}
