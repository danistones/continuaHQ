import { useEffect, useRef } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { selectedSchools } from "../../convex/adnSchools";
import { selectedPlans, pathwayLabel } from "../../convex/intake";
import { displayPhone, type Draft } from "../../convex/setup";
import { Button, Icon } from "../ui";
import { fileSource, SourceInfo } from "./DocumentReading";
import {
  documentTitle,
  Estimate,
  Findings,
  StudentNotes,
} from "./RecordDetails";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
const sections = [
  ["personal-information", "Personal information", "UserCheckBulk"],
  ["colleges", "Colleges", "BuildingBankBulk"],
  ["pathways", "Pathways", "BookBulk"],
  ["documents", "Documents", "FileUpload"],
] as const;
type Edit = (typeof sections)[number][0];
export const reviewCount = sections.length;

function address(a: Draft["mailing"]) {
  return [a.street, a.unit, a.city, [a.state, a.zip].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");
}
export function PersonalSummary({
  profile,
  full = false,
}: {
  profile: Profile;
  full?: boolean;
}) {
  const d = profile.draft;
  const fields: [string, string | undefined][] = [
    ["Legal name", d.firstName + " " + d.lastName],
    [
      "Date of birth",
      d.dateOfBirth &&
        new Date(d.dateOfBirth + "T00:00:00Z").toLocaleDateString("en-US", {
          year: "numeric",
          month: full ? "long" : "short",
          day: "numeric",
          timeZone: "UTC",
        }),
    ],
    ["Preferred first name", d.preferredFirstName],
    [
      "Other names used",
      d.otherNames?.map((n) => n.firstName + " " + n.lastName).join(", "),
    ],
    ["Verified email", profile.email],
    ["Phone", displayPhone(d.phone)],
    ["Mailing address", address(d.mailing)],
    [
      "Physical address",
      d.physical || full
        ? address(d.physical ?? d.mailing)
        : "Same as mailing address",
    ],
  ];
  if (full) {
    fields.push(
      [
        "Contact permission",
        d.contactConsent ? "Email or phone" : "Not granted",
      ],
      ["Document processing", d.documentConsent ? "Allowed" : "Not granted"],
    );
  }
  return (
    <dl className="confirm-personal">
      {fields.map(([name, value]) =>
        full || value ? (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value || "Not provided"}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}

function SectionContents({ step, profile }: { step: Edit; profile: Profile }) {
  const d = profile.draft;
  if (step === "personal-information")
    return <PersonalSummary profile={profile} />;
  const schools = selectedSchools(d.schools);
  if (step === "colleges")
    return (
      <ul className="confirm-list">
        {schools.map((s) => (
          <li key={s.id}>{s.name}</li>
        ))}
      </ul>
    );
  if (step === "pathways")
    return (
      <ul className="confirm-list">
        {selectedPlans(d, profile.programRules).map((p) => (
          <li key={p.id}>
            <strong>{pathwayLabel(p)}</strong> ·{" "}
            {schools.find((s) => s.name === p.college)?.alias ?? p.college}
          </li>
        ))}
      </ul>
    );
  return (
    <ul className="confirm-list">
      {profile.documents.map((r) => {
        const { target, file } = r;
        const title = documentTitle(r);
        return (
          <li
            key={target.kind + title + (target.fileKey ?? "")}
            className="confirm-file"
          >
            <Icon
              name={file?.checkedKind ? "FileTypePdfBulk" : "AlertTriangleBulk"}
              size={17}
            />
            <span>
              {title}
              {target.kind === "school" ? " transcript" : ""}
              {target.fileKey && <small>{file?.name}</small>}
              {!file?.checkedKind && (
                <small>
                  {file
                    ? "Replace this file to check it."
                    : "Transcript still expected"}
                </small>
              )}
            </span>
            {file && (
              <SourceInfo label={title + " file"} text={fileSource(file)} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Review({
  profile,
  open,
  confirmed,
  confirm,
  blocked,
}: {
  profile: Profile;
  open: (s: Edit) => void;
  confirmed: number;
  confirm: () => void;
  blocked: boolean;
}) {
  const active = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (confirmed > 0) {
      active.current?.focus({ preventScroll: true });
      active.current?.scrollIntoView({ block: "nearest" });
    }
  }, [confirmed]);
  const ready = confirmed === reviewCount;
  const docsVisible = confirmed >= reviewCount - 1;
  const d = profile.draft;
  const saved = profile.documents.filter((r) => r.file).length;
  const labels = [
    d.firstName + " " + d.lastName,
    d.schools.length === 1
      ? selectedSchools(d.schools)[0]?.name
      : d.schools.length + " colleges",
    d.pathways.length === 1
      ? selectedPlans(d, profile.programRules).map(pathwayLabel)[0]
      : d.pathways.length + " pathways",
    saved + (saved === 1 ? " PDF" : " PDFs"),
  ];
  const change = (step: Edit, title: string) => (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={"Change " + title}
      onClick={() => open(step)}
    >
      Change
    </Button>
  );
  return (
    <>
      <p className="setup-hint">
        {ready
          ? "All four sections confirmed."
          : "Confirm each section in order."}{" "}
        Completing setup doesn’t submit an application.
      </p>
      <div className="confirm-sections">
        {sections.map(([step, title, icon], i) => {
          if (i < confirmed)
            return (
              <details className="confirmed-section" key={step}>
                <summary>
                  <Icon name="CircleCheckBulk" size={19} />
                  <span>
                    {title}
                    <span className="sr-only"> confirmed</span>
                  </span>
                  <span className="confirmed-preview">{labels[i]}</span>
                  <Icon name="chevron-right" size={15} />
                </summary>
                <SectionContents profile={profile} step={step} />
                {change(step, title)}
              </details>
            );
          if (i > confirmed)
            return (
              <section
                className="confirm-locked"
                aria-disabled="true"
                key={step}
              >
                <Icon name="LockBulk" size={17} />
                <h2>{title}</h2>
              </section>
            );
          return (
            <section className="confirm-current" key={step}>
              <h2 ref={active} tabIndex={-1}>
                <Icon name={icon} size={20} />
                {title}
              </h2>
              <SectionContents profile={profile} step={step} />
              <div className="confirm-actions">
                {change(step, title)}
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  aria-label={"Confirm " + title}
                  onClick={confirm}
                  disabled={step === "documents" && blocked}
                >
                  Confirm
                </Button>
              </div>
            </section>
          );
        })}
      </div>
      {docsVisible && (
        <>
          <StudentNotes profile={profile} />
          <div className="review-results">
            {ready && (
              <h2 className="sr-only" tabIndex={-1} ref={active}>
                All four sections confirmed
              </h2>
            )}
            <Findings
              profile={profile}
              openDocuments={() => open("documents")}
            />
            <Estimate profile={profile} />
          </div>
        </>
      )}
      {ready && (
        <p className="setup-hint">
          <strong>Record access.</strong> Selecting Complete automatically
          shares your name, target cohort, coursework, corrections, estimated
          points and relevant document details with staff in your selected
          programs. Admissions staff can also view your email, phone, mailing
          address and original PDFs for that program. Read-only access includes
          sensitive evidence, future uploads and replacements. Access is
          required while the pathway is selected. Removing it ends live access.
        </p>
      )}
    </>
  );
}
