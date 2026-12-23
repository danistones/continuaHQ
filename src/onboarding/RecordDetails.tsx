import { confirmedRecords } from "./confirmed";
import { selectedSchools } from "../../convex/adnSchools";
import { lazy, Suspense } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { generic, selectedPlans } from "../../convex/intake";
import type { Reading } from "../../convex/readings";
import { proofLabels } from "./interpret";
import { Button, Badge, Tile, type IconName } from "../ui";

const Points = lazy(() => import("./Points"));
type Profile = FunctionReturnType<typeof api.onboarding.get>;
type FileInfo = NonNullable<Profile["documents"][number]["file"]>;
export function details(r: Reading) {
  const a = r.record;
  return [
    ...(a?.courses ?? []).map((c) => [
      c.code + (c.title ? " · " + c.title : ""),
      c.term +
        " · " +
        c.units +
        " units · " +
        (a?.kind === "schedule" ? "In progress" : (c.grade ?? "No grade")) +
        " · p. " +
        c.page,
    ]),
    ...(a?.awards ?? []).map((c) => [
      c.title,
      "Awarded " + c.date + " · p. " + c.page,
    ]),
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
export function ReadingCheck({
  file,
  confirm,
}: {
  file: FileInfo;
  confirm: () => void;
}) {
  if (!file.checkedKind)
    return (
      <small>Replace this earlier upload to run the new file check.</small>
    );
  const r = file.reading;
  if (!r)
    return <small>Replace this earlier upload to read its contents.</small>;
  const lines = details(r);
  if (!lines.length)
    return (
      <small role="status">
        Saved for review. No reliable details found. Try a clearer PDF.
      </small>
    );
  return (
    <details className="intake-reading">
      <summary>
        {file.confirmedAt ? "Checked" : "Check details"} · {lines.length}{" "}
        {lines.length === 1 ? "item" : "items"}
        {r.method === "reducto"
          ? " · Reducto"
          : r.method === "ocr"
            ? " · Scan"
            : ""}
      </summary>
      <small>
        Compare these details with the PDF. Some entries may be missing. Replace
        the file if anything is incorrect.
      </small>
      <div
        className="intake-results"
        role="region"
        aria-label={"Extracted details for " + file.name}
        tabIndex={0}
      >
        {lines.map(([label, value], i) => (
          <div key={i}>
            {label}
            <small>{value}</small>
          </div>
        ))}
      </div>
      <Button variant="secondary" size="sm" type="button" onClick={confirm}>
        {file.confirmedAt ? "Undo confirmation" : "Confirm details"}
      </Button>
    </details>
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
  const pending = files.filter((f) => !f.confirmedAt).length;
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
            {pending ? " · " + pending + " to check" : ""}
          </>,
        )}
      </div>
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
                {!c.confirmed && " · Check details"}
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
