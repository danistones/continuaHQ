import { useState } from "react";
import { Button, Dialog } from "../ui";
import { statusLabel } from "../../convex/poolModel";
import type { Applicant } from "../../convex/poolModel";
import { transitions, statusError, type Status } from "../../convex/cohorts";
import type { Board } from "./model";

export { statusLabel };
export type PreviewStatus = {
  cohorts: (Board["cohorts"][number] & { programId: string })[];
  update: (row: Applicant, status: Status) => void;
};
export function StatusDialog({
  row,
  preview,
  confirmEnrollment,
  close,
}: {
  row: Applicant;
  preview?: PreviewStatus;
  confirmEnrollment?: import("./model").Commands["confirmEnrollment"];
  close: () => void;
}) {
  const [next, select] = useState<Status>();
  const [saving, wait] = useState(false),
    [problem, fail] = useState("");
  const enrollment =
    !preview && confirmEnrollment && row.status === "Accepted"
      ? row.enrollment
      : undefined;
  const cohort = preview?.cohorts.find(
    (c) => c.programId === row.programId && c.settings.name === row.cohort,
  );
  const settings = cohort?.settings;
  const choices = preview
    ? transitions(row.status as Status, settings).filter(
        (s) => s !== "Offer declined",
      )
    : [];
  const actions: Partial<Record<Status, string>> = {
    "In review": "Start review",
    Accepted: "Admit",
    Waitlisted: "Add to waitlist",
    Rejected: "Do not admit",
  };
  const error = next
    ? statusError(row.status as Status, next, settings, cohort?.held ?? 0)
    : "";
  const descriptions: Partial<Record<Applicant["status"], string>> = {
    Submitted: "Ready for a staff member to begin review.",
    "In review":
      "The application stays in review until an admissions decision is recorded.",
    Accepted:
      "The program offered admission. One seat is held for this applicant.",
    Waitlisted: "No seat is held. An offer can be made if a seat opens.",
    Rejected: "The application was declined by the program.",
    "Offer declined":
      "The applicant declined the offer and the seat was released.",
  };
  return (
    <Dialog
      className="sw-modal pc-dialog"
      open
      title={row.name + " · " + statusLabel(row.status)}
      description={descriptions[row.status]}
      onOpenChange={(open) => {
        if (!open && !saving) close();
      }}
      footer={
        <>
          <Button variant="secondary" disabled={saving} onClick={close}>
            {choices.length ? "Cancel" : "Close"}
          </Button>
          {enrollment && confirmEnrollment && (
            <Button
              disabled={saving}
              onClick={async () => {
                wait(true);
                try {
                  await confirmEnrollment({
                    ...enrollment,
                    confirmed: !enrollment.confirmed,
                  });
                  close();
                } catch {
                  fail(
                    "Couldn’t save enrollment. Close and reopen the status to check the latest record.",
                  );
                  wait(false);
                }
              }}
            >
              {saving
                ? "Saving…"
                : enrollment.confirmed
                  ? "Undo confirmation"
                  : "Confirm enrollment"}
            </Button>
          )}
          {choices.length > 0 && (
            <Button
              disabled={!next || !!error}
              onClick={() => {
                if (next && preview && !error) {
                  preview.update(row, next);
                  close();
                }
              }}
            >
              Update preview
            </Button>
          )}
        </>
      }
    >
      <div className="pc-stack">
        {cohort && (
          <div className="pc-box">
            <span>
              {row.cohort} · {cohort.settings.seats - cohort.held} seats
              available
            </span>
            {settings?.confirmBy && (
              <span>Confirm by {settings.confirmBy}</span>
            )}
          </div>
        )}
        {!!choices.length && (
          <fieldset className="sw-options">
            <legend className="px-2">Next action</legend>
            {choices.map((v) => (
              <label key={v} className="sw-choice">
                <input
                  name="status"
                  type="radio"
                  checked={next === v}
                  onChange={() => select(v)}
                />
                {actions[v] ?? statusLabel(v)}
              </label>
            ))}
          </fieldset>
        )}
        {error && (
          <p role="alert" className="sw-error">
            {error}
          </p>
        )}
        {enrollment && (
          <div className="pc-box">
            <b>{row.cohort}</b>
            <p>
              {enrollment.confirmed
                ? "Enrollment confirmed. Undo only to correct an error."
                : "Confirm only after the college lists this student as enrolled in this cohort."}
            </p>
            {problem && (
              <p role="alert" className="sw-error">
                {problem}
              </p>
            )}
          </div>
        )}
        <p className="pc-hint">
          {preview
            ? "Synthetic events only. No message or decision is sent."
            : "Status changes come from authorized application events."}
        </p>
      </div>
    </Dialog>
  );
}
