import { GridPending } from "../auth/SessionPending";
import { checkedReports } from "./reports";
import { awaitingTranscriptGrades, reviewGroup } from "./reviewEvidence";
import {
  facts,
  fileSource,
  holderStatus,
  ReadingCheck,
  SourceInfo,
} from "./DocumentReading";
import { missingEvidence, waitingForGrade } from "../../convex/evidence";

import { confirmedRecords } from "./confirmed";
import { lazy, Suspense } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { selectedPlans } from "../../convex/intake";
import { Button, Dialog, Icon, Badge, Panel, type IconName } from "../ui";

const Points = lazy(() => import("./Points"));
const CollegeReview = lazy(() => import("./CollegeReview"));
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
    title: documentTitle(row) + (row.target.fileKey ? " · Additional PDF" : ""),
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
              <section
                key={row.target.kind + title + (row.target.fileKey ?? "")}
              >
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
                <details
                  key={row.target.kind + title + (row.target.fileKey ?? "")}
                >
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

export function Estimate({
  profile,
  track,
}: {
  profile: Profile;
  track?: (id: string) => void;
}) {
  const plans = selectedPlans(profile.draft, profile.programRules);
  return plans.map((plan) => {
    if (!plan.guideSlug) return null;
    const { files, choices } = confirmedRecords(profile, plan.id);
    return files.length ? (
      <Suspense
        key={plan.id}
        fallback={<GridPending label="Calculating points" />}
      >
        <Points
          files={files}
          choices={choices}
          program={plan.id}
          slug={plan.guideSlug}
          digest={plan.digest}
          cohort={plan.cohort}
          track={track}
        />
      </Suspense>
    ) : null;
  });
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
  profileView = false,
  track,
}: {
  profile: Profile;
  openDocuments: () => void;
  profileView?: boolean;
  track?: (id: string, criterion: string) => void;
}) {
  const flags = profile.documents.flatMap((row) =>
    documentNotes(row).map((note) => ({
      title:
        documentTitle(row) + (row.target.fileKey ? " · Additional PDF" : ""),
      note,
    })),
  );
  if (profileView && !checkedReports(confirmedRecords(profile).files)) {
    flags.push({
      title: "Overlapping records",
      note: "Check duplicate reports or conflicting course details. Your points estimate is paused.",
    });
  }
  const missing = profileView
    ? missingEvidence(
        profile.draft,
        profile.documents,
        profile.requests,
        profile.coverage,
        profile.programRules,
      )
    : [];
  const missingTargets = new Set(missing.map((m) => m.target));
  const proofs = new Map(
    selectedPlans(profile.draft, profile.programRules).flatMap((plan) =>
      plan.questions.flatMap((q) =>
        q.options.map((o) => [plan.id + ":" + o.id, o.proof] as const),
      ),
    ),
  );
  for (const { target, message } of missing) {
    if (
      target.startsWith("school:") &&
      flags.some((f) => f.title === target.slice(7))
    )
      continue;
    const title = target.startsWith("proof:")
      ? target.slice(6)
      : target === "teas"
        ? "ATI TEAS"
        : target === "coverage" || target === "transcripts"
          ? "College transcripts"
          : "Course evidence";
    if (!flags.some((f) => f.title === title && f.note === message))
      flags.push({ title, note: message });
  }
  const pending = profileView
    ? awaitingTranscriptGrades(
        profile.documents.flatMap(({ file }) =>
          file?.checkedKind === "school"
            ? (file.reading?.record?.courses ?? [])
            : [],
        ),
      )
    : [];
  if (!profileView && !profile.checks.length && !flags.length) return null;
  const content = (
    <section className="evidence-review">
      {!profileView && <h2>Evidence check</h2>}
      {groups.map(([group, title, icon]) => {
        const checks = profile.checks.filter((c) => {
          if (reviewGroup(c) !== group) return false;
          // Profile shows actual course attempts, instead of one pending row per selected requirement.
          if (group === "grade" && pending.length) return false;
          if (!profileView || c.status !== "missing") return true;
          const id = c.program + ":" + c.key;
          const proof = proofs.get(id);
          return (
            !missingTargets.has(id) &&
            !(proof && missingTargets.has("proof:" + proof))
          );
        });
        if (profileView && group === "college")
          return (
            <Suspense key={group} fallback={null}>
              <CollegeReview profile={profile} checks={checks} track={track} />
            </Suspense>
          );
        const count =
          checks.length +
          (group === "student"
            ? flags.length
            : group === "grade"
              ? pending.length
              : 0);
        if (!count && !(profileView && group === "student")) return null;
        if (profileView && group === "student" && !count)
          return (
            <div key={group} className="profile-clear">
              <Icon name="CircleCheckBulk" size={18} /> No document actions
              needed right now.
            </div>
          );
        const items = (
          <ul>
            {group === "grade" &&
              pending.map((course, i) => (
                <li key={i}>
                  <strong>{course.code}</strong> · {course.campus} ·{" "}
                  {course.term}
                </li>
              ))}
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
            {profileView && group === "student" ? "Your actions" : title}{" "}
            <span>{count}</span>
          </>
        );
        if (profileView && group !== "student")
          return (
            <details className="evidence-set" data-group={group} key={group}>
              <summary>
                {heading}
                <Icon name="chevron-right" size={16} />
              </summary>
              {group === "grade" && (
                <p>
                  Upload an updated transcript when grades post. Grades you
                  enter in your record stay separate.
                </p>
              )}
              {items}
            </details>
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
  return profileView ? (
    <Panel cls="profile-actions" title="Next steps">
      {content}
    </Panel>
  ) : (
    content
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
