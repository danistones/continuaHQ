import { healthcareStudy } from "../../program-review/transcript.mjs";

import { confirmedRecords } from "./confirmed";
import { selectedSchools } from "../../convex/adnSchools";
import { lazy, Suspense } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { generic, selectedPlans } from "../../convex/intake";
import type { Reading } from "../../convex/readings";
import { proofLabels } from "./interpret";
import { Button, Dialog, Icon, Badge, Tile, type IconName } from "../ui";

const Points = lazy(() => import("./Points"));
type Profile = FunctionReturnType<typeof api.onboarding.get>;
type FileInfo = NonNullable<Profile["documents"][number]["file"]>;
export function holderStatus(file: FileInfo) {
  switch (file.nameMatch) {
    case "legal":
      return "Legal name matched";
    case "preferred":
      return "Preferred name matched";
    case "other":
      return "Other name matched";
    case "different":
      return file.reading?.alternateName
        ? "Alternate name reported · Needs review"
        : "Name differs from profile · Needs review";
    default:
      return "Document holder could not be checked";
  }
}
export function details(r: Reading) {
  const a = r.record;
  return [
    ...(a?.exams ?? []).map((c) => [
      "TEAS · " + c.score + "%",
      c.date + " · p. " + c.page,
    ]),
    ...(a?.total
      ? [
          [
            "Transcript GPA",
            (a.total.points / a.total.units).toFixed(2) +
              " · p. " +
              a.total.page,
          ],
        ]
      : []),
    ...(r.certificates ?? []).map((c) => [
      c.course + " · Course certificate",
      "p. " + c.page,
    ]),
    ...r.clues.map((c) => [
      proofLabels[c.kind] + (c.hours === undefined ? "" : " · " + c.hours),
      "p. " + c.page,
    ]),
  ];
}
export function Credentials({
  reading,
  showHistory = true,
}: {
  reading: Reading;
  showHistory?: boolean;
}) {
  const awards = reading.record?.awards ?? [];
  const history = reading.history ?? [];
  const study = history.filter((entry) => healthcareStudy.test(entry.title));
  const other = history.filter((entry) => !healthcareStudy.test(entry.title));
  return (
    <div className="record-facts">
      {awards.map((a, i) => (
        <div key={i}>
          <strong>{a.title}</strong>
          <small>
            {a.level === "certificate" ? "Certificate" : "Degree"} · {a.date} ·
            p. {a.page}
            {a.field === "healthcare" ? " · Healthcare" : ""}
          </small>
        </div>
      ))}
      {reading.record?.checkAwardPage && (
        <small>
          Unclear award information on page {reading.record.checkAwardPage}.
          School review needed.
        </small>
      )}
      {showHistory && reading.history === undefined && (
        <small>
          This earlier upload has no saved program history. Replace the PDF to
          read that section.
        </small>
      )}
      {showHistory && !!study.length && (
        <div className="health-study">
          <strong>Healthcare study · Program history</strong>
          {study.map((e, i) => (
            <p key={i}>
              {e.title}
              <small>
                {e.date && e.date + " · "}p. {e.page}
              </small>
            </p>
          ))}
          <small>
            Program history shows a field of study. Credential points require a
            posted award.
          </small>
        </div>
      )}
      {showHistory && !!other.length && (
        <details>
          <summary>
            {study.length
              ? "Other program history"
              : "Academic program history"}{" "}
            ({other.length})
          </summary>
          {other.map((entry, i) => (
            <div key={i}>
              {entry.title}
              <small>
                {entry.date && entry.date + " · "}p. {entry.page}
              </small>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
function termOrder(term: string) {
  const seasons = ["winter", "spring", "summer", "fall"];
  return (
    Number(term.match(/\d{4}/)?.[0] ?? 0) * 10 +
    seasons.findIndex((s) => term.toLowerCase().includes(s))
  );
}
export function ReadingCheck({ file }: { file: FileInfo }) {
  const r = file.reading;
  if (!file.checkedKind || !r)
    return <small>Replace this earlier upload to check its contents.</small>;
  const lines = details(r);
  const courses = [...(r.record?.courses ?? [])].sort(
    (a, b) => termOrder(b.term) - termOrder(a.term),
  );
  return (
    <Dialog
      className="transcript-view"
      trigger={
        <Button
          variant="ghost"
          size="sm"
          type="button"
          aria-label={"More information about " + file.name}
        >
          More information
        </Button>
      }
      title="Document details"
      description={file.name}
    >
      <div className="record-facts">
        {r.holder && (
          <div>
            {r.holder}
            {" · " + holderStatus(file)}
          </div>
        )}
        {r.completion && (
          <div>
            Certificate of completion
            {r.completion.provider && " · " + r.completion.provider}
            <small>
              p. {r.completion.page} · Eligibility follows the program’s
              requirements
            </small>
          </div>
        )}
        {lines.map(([label, value], i) => (
          <div key={i}>
            {label}
            <small>{value}</small>
          </div>
        ))}
        {file.checkedKind === "school" && (
          <>
            <h3>Awards</h3>
            {!r.record?.awards?.length && (
              <p>No posted degree or certificate identified.</p>
            )}
            <Credentials reading={r} />
          </>
        )}
        {!!courses.length && (
          <div
            className="record-scroll"
            tabIndex={0}
            role="region"
            aria-label="Course details"
          >
            <table
              aria-label="Courses by term"
              className="w-full text-left text-sm"
            >
              <thead>
                <tr>
                  {["Term", "Course", "Title", "Grade", "Units", "Page"].map(
                    (s) => (
                      <th scope="col" key={s}>
                        {s}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {courses.map((c, i) => (
                  <tr key={i}>
                    <td>{c.term}</td>
                    <td>{c.code}</td>
                    <td>{c.title || "—"}</td>
                    <td>
                      {c.grade ??
                        (r.record?.kind === "schedule"
                          ? "In progress"
                          : "No grade")}
                    </td>
                    <td>{c.units}</td>
                    <td>{c.page}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!courses.length && file.checkedKind === "school" && (
          <small>
            Course rows could not be read. This transcript needs review.
          </small>
        )}
        {!lines.length && !r.record && !r.completion && (
          <small>Saved for school review.</small>
        )}
      </div>
    </Dialog>
  );
}

export function StudentNotes({ profile }: { profile: Profile }) {
  const notes = profile.documents.map((row) => {
    const { target, file } = row;
    const read = file?.reading;
    const title =
      target.kind === "school"
        ? target.school
        : target.kind === "teas"
          ? "ATI TEAS"
          : target.label;
    return (
      <section key={target.kind + title}>
        <h3>{title}</h3>
        {!file?.checkedKind && <p>Transcript outstanding</p>}
        {"awardExpected" in row && row.awardExpected !== undefined && (
          <p>
            {row.awardExpected ? "Award expected" : "No award expected"}
            {file?.checkedKind &&
              (read?.record?.awards?.length
                ? " · Award listed"
                : " · No posted award identified")}
          </p>
        )}
        {read && (
          <>
            {file && (
              <small>
                {holderStatus(file)}
                {read.holder && " · " + read.holder}
              </small>
            )}
            {target.kind === "school" && <Credentials reading={read} />}
            {target.kind !== "school" &&
              details(read).map(([label, value], i) => (
                <p key={i}>
                  {label} · {value}
                </p>
              ))}
            {read.completion && (
              <p>
                Course completion ·{" "}
                {read.completion.provider ?? "Provider unclear"}
              </p>
            )}
          </>
        )}
      </section>
    );
  });
  return (
    <Dialog
      className="student-notes"
      title="Record notes"
      description="Based on your current files and answers."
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
        </Button>
      }
    >
      <div className="record-facts">
        {notes.length ? notes : <p>Add a college to start your record.</p>}
      </div>
      <Findings profile={profile} />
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
type Edit = "personal-information" | "colleges" | "pathways" | "documents";
export function Review({
  profile,
  open,
}: {
  profile: Profile;
  open: (s: Edit) => void;
}) {
  const d = profile.draft;
  const plans = selectedPlans(d);
  const files = profile.documents.flatMap((r) => (r.file ? [r.file] : []));
  const pending = profile.documents.flatMap((r) =>
    r.target.kind === "school" && !r.file?.checkedKind ? [r.target.school] : [],
  );
  const row = (
    step: Edit,
    title: string,
    icon: IconName,
    children: React.ReactNode,
  ) => (
    <div className="intake-review-row">
      <Tile icon={icon} />
      <div>
        <h2>{title}</h2>
        {children}
      </div>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-label={"Edit " + title}
        onClick={() => open(step)}
      >
        Edit
      </Button>
    </div>
  );
  return (
    <>
      <p className="setup-hint">
        Your records stay private. Finishing setup doesn’t submit an
        application.
      </p>
      <div className="intake-review">
        {row(
          "personal-information",
          "Personal information",
          "UserCheckBulk",
          <>
            {d.firstName} {d.lastName}
            {d.preferredFirstName && (
              <small>Preferred first name · {d.preferredFirstName}</small>
            )}
            {!!d.otherNames?.length && (
              <small>
                Other names used ·{" "}
                {d.otherNames
                  .map((n) => n.firstName + " " + n.lastName)
                  .join(", ")}
              </small>
            )}
            <small>
              {profile.email} · {d.phone}
            </small>
          </>,
        )}
        {row(
          "colleges",
          "Colleges",
          "BuildingBankBulk",
          <>
            {selectedSchools(d.schools)
              .map((s) => s.name)
              .join(", ") || "No colleges selected"}
          </>,
        )}
        {row(
          "pathways",
          "Pathways",
          "BookBulk",
          <>
            {plans.length
              ? selectedSchools(d.schools).map((s) => {
                  const names = plans
                    .filter((p) => p.college === s.name)
                    .map((p) => p.name);
                  return names.length ? (
                    <div key={s.id}>
                      {s.alias ?? s.name} · {names.join(", ")}
                    </div>
                  ) : null;
                })
              : "No pathways selected"}
          </>,
        )}
        {row(
          "documents",
          "Documents",
          "FileUpload",
          <>
            {files.length +
              " " +
              (files.length === 1 ? "PDF" : "PDFs") +
              " saved"}
            {pending.length > 0 && (
              <small>Outstanding transcripts · {pending.join(", ")}</small>
            )}
          </>,
        )}
      </div>
      <StudentNotes profile={profile} />
      <Findings profile={profile} />
      <Estimate profile={profile} />
    </>
  );
}

export function Findings({ profile }: { profile: Profile }) {
  if (!profile.checks.length) return null;
  const counts = new Map<string, number>();
  for (const { status } of profile.checks) {
    const label =
      status === "found"
        ? "matched"
        : status === "pending_grade"
          ? "awaiting grade"
          : status === "missing"
            ? "missing"
            : status === "award_other"
              ? "outside criteria"
              : "to review";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return (
    <details className="intake-points">
      <summary>
        Evidence check ·{" "}
        {Array.from(counts, ([label, n]) => n + " " + label).join(" · ")}
      </summary>
      <small>
        Matches describe what the reader found. The college decides eligibility.
      </small>
      {profile.checks.map((c) => (
        <div className="intake-factor" key={c.program + c.key}>
          <span>
            {c.title}
            {c.detail && <small>{c.detail}</small>}
            {c.document && (
              <small>
                {c.document} · p. {c.page}
              </small>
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
                  ? "Award to review"
                  : c.status === "pending_grade"
                    ? "Awaiting grade"
                    : c.status === "not_found"
                      ? "Not found"
                      : c.status === "review"
                        ? "Review"
                        : "Missing"}
          </Badge>
        </div>
      ))}
    </details>
  );
}
