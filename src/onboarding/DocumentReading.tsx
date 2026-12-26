import { useEffect, useState, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import type { Reading } from "../../convex/readings";
import { Badge, Button, Dialog, Icon, IconButton } from "../ui";
import { proofLabels } from "./interpret";
import { groupCourses } from "./courseGroups";

type Profile = FunctionReturnType<typeof api.onboarding.get>;
type FileInfo = NonNullable<Profile["documents"][number]["file"]>;
type Course = NonNullable<Reading["record"]>["courses"][number];

// Keep provenance available on touch and keyboard as well as pointer hover.
export function SourceInfo({
  label,
  text,
  change,
}: {
  label: string;
  text: ReactNode;
  change?: boolean;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    // A hover leaves focus in the parent dialog. Dismiss the source first.
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing) return;
      event.stopPropagation();
      setOpen(false);
    }
    window.addEventListener("keydown", dismiss, true);
    return () => window.removeEventListener("keydown", dismiss, true);
  }, [open]);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        openOnHover
        delay={160}
        closeDelay={120}
        render={
          <IconButton
            type="button"
            icon={change ? "Edit" : "InfoCircle"}
            size="sm"
            className={change ? "source-info sr-marker" : "source-info"}
            label={label}
          />
        }
      />
      <Popover.Portal>
        <Popover.Positioner
          side="top"
          sideOffset={6}
          collisionPadding={12}
          className="z-[70]"
        >
          <Popover.Popup
            initialFocus={false}
            style={{
              maxHeight: "min(70vh, var(--available-height))",
              overflowY: "auto",
            }}
            className="source-popup rounded-fu-sm border border-fu-line bg-fu-surface shadow-fu-overlay"
          >
            <Popover.Title>{label}</Popover.Title>
            <Popover.Description render={<div />}>{text}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function fileSource(file: FileInfo) {
  return file.name + " · " + Math.ceil(file.size / 1024) + " KB";
}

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

export function facts(r: Reading) {
  const a = r.record;
  return [
    ...(a?.exams ?? []).map((c) => ({
      label: "TEAS",
      value: c.score + "%",
      source: c.date + " · Page " + c.page,
    })),
    ...(a?.total
      ? [
          {
            label: "Transcript GPA",
            value: (a.total.points / a.total.units).toFixed(2),
            source: "Page " + a.total.page,
          },
        ]
      : []),
    ...(r.certificates ?? []).map((c) => ({
      label: "Course certificate",
      value: c.course,
      source: "Page " + c.page,
    })),
    ...r.clues.map((c) => ({
      label: proofLabels[c.kind],
      value: c.hours === undefined ? "Identified" : String(c.hours),
      source: "Page " + c.page,
    })),
    ...(r.completion
      ? [
          {
            label: "Certificate of completion",
            value: r.completion.provider ?? "Provider unclear",
            source:
              "Page " +
              r.completion.page +
              " · Eligibility depends on program requirements",
          },
        ]
      : []),
  ];
}

export function Awards({
  reading,
  school,
}: {
  reading: Reading;
  school?: string;
}) {
  return (
    <ul className="posted-awards">
      {reading.record?.awards?.map((a, i) => (
        <li key={i}>
          <span>{a.title}</span>
          <SourceInfo
            label="Award details"
            text={[
              school,
              a.level === "certificate" ? "Certificate" : "Degree",
              a.field === "healthcare" ? "Healthcare" : "",
              a.date,
              "Page " + a.page,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        </li>
      ))}
    </ul>
  );
}

function CourseRows({
  courses,
  pending = false,
  schedule = false,
  district = false,
}: {
  courses: Course[];
  pending?: boolean;
  schedule?: boolean;
  district?: boolean;
}) {
  return (
    <table
      className="course-lines"
      aria-label={
        pending
          ? "Courses without final grades"
          : "Courses for " + courses[0].term
      }
    >
      <thead>
        <tr>
          <th scope="col">Course</th>
          <th scope="col">Units</th>
          <th scope="col">Grade</th>
          <th scope="col">
            <span className="sr-only">Source</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {courses.map((c, i) => (
          <tr key={i}>
            <th scope="row">
              <span>{c.title || c.code}</span>
              <small>
                {[c.title && c.code, district && c.campus, pending && c.term]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </th>
            <td>{c.units}</td>
            <td>
              {pending ? (
                <Badge tone="warning">
                  {schedule || c.grade === "IP"
                    ? "In progress"
                    : c.grade === "I"
                      ? "Incomplete"
                      : "No grade"}
                </Badge>
              ) : (
                <strong>{c.grade}</strong>
              )}
            </td>
            <td>
              <SourceInfo
                label={c.code + " source"}
                text={c.campus + " · " + c.term + " · Page " + c.page}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ReadingCheck({
  file,
  title,
}: {
  file: FileInfo;
  title: string;
}) {
  const r = file.reading;
  if (!file.checkedKind || !r)
    return <small>Replace this earlier upload to check its contents.</small>;
  const academic = file.checkedKind === "school",
    record = r.record;
  const courses = record?.courses ?? [];
  const { pending, terms } = groupCourses(courses);
  const awards = record?.awards ?? [];
  const lines = facts(r);
  const district = record?.kind === "district";
  return (
    <Dialog
      className="transcript-view"
      trigger={
        <Button
          variant="ghost"
          size="sm"
          type="button"
          aria-label={
            "More information about " +
            title +
            (pending.length
              ? ", " + pending.length + " without final grades"
              : "")
          }
        >
          More information
          {pending.length > 0 && (
            <Badge tone="warning">
              {pending.length}{" "}
              {pending.length === 1 ? "grade pending" : "grades pending"}
            </Badge>
          )}
        </Button>
      }
      title={academic ? "Transcript details" : "Document details"}
      description={title}
    >
      <div className="record-view">
        <div className="record-meta">
          <span data-review={file.nameMatch === "different"}>
            {holderStatus(file)}
          </span>
          <SourceInfo
            label="File details"
            text={[r.holder, fileSource(file)].filter(Boolean).join(" · ")}
          />
          {courses.length > 0 && (
            <span className="record-quantity">
              {courses.length} {courses.length === 1 ? "course" : "courses"}
            </span>
          )}
          {lines.map(({ label, value, source }, i) => (
            <span className="document-metric" key={i}>
              {label} <strong>{value}</strong>
              <SourceInfo label={label + " details"} text={source} />
            </span>
          ))}
        </div>
        {!!pending.length && (
          <section className="course-alert">
            <div className="review-heading">
              <Icon name="ClockBulk" size={18} />
              <h3>
                {pending.length}{" "}
                {pending.length === 1 ? "course needs" : "courses need"} a final
                grade
              </h3>
            </div>
            <p>Upload an updated transcript once grades are posted.</p>
            <CourseRows
              courses={pending}
              pending
              schedule={record?.kind === "schedule"}
              district={district}
            />
          </section>
        )}
        {academic && !courses.length && (
          <p className="record-warning">
            No course rows could be read. Check that the course table is visible
            in your PDF.
          </p>
        )}
        {academic && record?.checkAwardPage && (
          <p className="record-warning">
            An award on page {record.checkAwardPage} needs school review.
          </p>
        )}
        {academic && (
          <div className="record-groups">
            {awards.length ? (
              <details>
                <summary>
                  Degrees and certificates <span>{awards.length}</span>
                </summary>
                <Awards reading={r} />
              </details>
            ) : (
              <p>No posted degrees or certificates identified.</p>
            )}
            {!!r.history?.length && (
              <details>
                <summary>
                  Program history <span>{r.history.length}</span>
                </summary>
                <p>
                  Programs of study don’t establish that a degree was awarded.
                </p>
                <ul className="posted-awards">
                  {r.history.map((h, i) => (
                    <li key={i}>
                      {h.title}
                      <SourceInfo
                        label="Program details"
                        text={[h.date, "Page " + h.page]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {r.history === undefined && (
              <p>Replace this earlier PDF to check program history.</p>
            )}
          </div>
        )}
        {!!terms.length && (
          <section className="term-list">
            <h3>Grades by term</h3>
            {terms.map(([term, rows], i) => (
              <details key={term} open={i === 0}>
                <summary>
                  {term}{" "}
                  <span>
                    {rows.length} {rows.length === 1 ? "course" : "courses"}
                  </span>
                </summary>
                <CourseRows courses={rows} district={district} />
              </details>
            ))}
          </section>
        )}
        {!lines.length && !academic && !courses.length && (
          <p>Saved for school review.</p>
        )}
      </div>
    </Dialog>
  );
}
