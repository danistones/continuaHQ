import { selectedSchools } from "../../convex/adnSchools";
import { lazy, Suspense } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { evidence, generic, selectedPlans } from "../../convex/intake";
import type { Reading } from "../../convex/readings";
import { proofLabels } from "./interpret";
import { Button, Tile, type IconName } from "../ui";

const Points = lazy(() => import("./Points"));
type Profile = FunctionReturnType<typeof api.onboarding.get>;
export const hasCertificate = (rows: Profile["documents"]) =>
  rows.some(
    (r) =>
      r.file?.confirmedAt &&
      r.file.reading?.record?.awards?.some(
        (a) => a.field === "healthcare" && a.level === "certificate",
      ),
  );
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
        (c.grade ?? "No grade") +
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
        {r.method === "ocr" ? " · Scan" : ""}
      </summary>
      <small>
        Compare these details with the PDF. Some entries may be missing. Replace
        the file if anything is incorrect.
      </small>
      <div className="intake-results">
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
  const files = profile.documents.flatMap(({ target, file }) =>
    file?.confirmedAt && file.reading
      ? [
          {
            reading: file.reading,
            confirmedAt: file.confirmedAt,
            label: target.kind === "supplemental" ? target.label : undefined,
          },
        ]
      : [],
  );
  const choices =
    profile.draft.responses?.find((r) => r.program === generic)?.choices ?? [];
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
  const { teas, labels, assigned } = evidence(
    plans,
    d.responses ?? [],
    profile.requests,
    hasCertificate(profile.documents),
  );
  const missing = [...labels, ...assigned].filter(
    (l) =>
      !profile.documents.some(
        (r) =>
          r.target.kind === "supplemental" && r.target.label === l && r.file,
      ),
  );
  if (
    teas &&
    !profile.documents.some((r) => r.target.kind === "teas" && r.file)
  )
    missing.unshift("TEAS transcript");
  const colleges = profile.documents.filter((r) => r.target.kind === "school");
  if (!colleges.length) missing.unshift("College transcripts");
  colleges.forEach((r) => {
    if (r.target.kind === "school" && !r.file)
      missing.push(r.target.school + " transcript");
  });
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
            {profile.deferred && <small>Saved for later</small>}
            {missing.length > 0 && (
              <details>
                <summary>
                  {missing.length} {missing.length === 1 ? "item" : "items"} to
                  add
                </summary>
                {missing.map((m, i) => (
                  <small key={i}>{m}</small>
                ))}
              </details>
            )}
          </>,
        )}
      </div>
      <Estimate profile={profile} />
    </>
  );
}
