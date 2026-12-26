import { useState } from "react";
import { Button, Dialog } from "../ui";
import { Lines } from "./PolicyFields";
import type { Applicant } from "../../convex/poolModel";
import { transitions, statusError, type Status } from "../../convex/cohorts";
import type { Board } from "./model";

export const statusLabel = (s: string) =>
  s === "Needs information" ? "Information requested" : s;
export type PreviewStatus = {
  cohorts: (Board["cohorts"][number] & { programId: string })[];
  update: (row: Applicant, status: Status, request: string) => void;
};
export function StatusDialog({
  row,
  preview,
  close,
}: {
  row: Applicant;
  preview?: PreviewStatus;
  close: () => void;
}) {
  const [next, select] = useState<Status>(),
    [request, write] = useState("");
  const cohort = preview?.cohorts.find(
    (c) => c.programId === row.programId && c.settings.name === row.cohort,
  );
  const settings = cohort?.settings;
  const choices = preview ? transitions(row.status as Status, settings) : [];
  const error = next
    ? statusError(
        row.status as Status,
        next,
        settings,
        cohort?.held ?? 0,
        request,
      )
    : "";
  const descriptions: Partial<Record<Applicant["status"], string>> = {
    Submitted: "Ready for a staff member to begin review.",
    "In review": "Staff are checking eligibility and evidence.",
    "Needs information":
      "Staff need clarification or missing evidence before review can continue.",
    Reviewed: "Review is complete. A decision is pending.",
    Accepted: "An offer holds a seat while the applicant decides.",
    "Seat confirmed": settings?.session
      ? "The applicant confirmed their seat. Session attendance is pending."
      : "The applicant confirmed their seat.",
    "Session attended":
      "The applicant confirmed their seat and attended the required session.",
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
        if (!open) close();
      }}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            {choices.length ? "Cancel" : "Close"}
          </Button>
          {choices.length > 0 && (
            <Button
              disabled={!next || !!error}
              onClick={() => {
                if (next && preview && !error) {
                  preview.update(row, next, request);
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
        {row.request && (
          <div className="pc-box">
            <strong>Requested evidence</strong>
            <p>{row.request}</p>
          </div>
        )}
        {cohort && (
          <div className="pc-box">
            <span>
              {row.cohort} · {cohort.settings.seats - cohort.held} seats
              available
            </span>
            {settings?.confirmBy && (
              <span>Confirm by {settings.confirmBy}</span>
            )}
            {settings?.session && (
              <span>
                Required session · {settings.sessionDate} · {settings.location}
              </span>
            )}
          </div>
        )}
        {!!choices.length && (
          <fieldset className="sw-options">
            <legend className="px-2">Next status</legend>
            {choices.map((v) => (
              <label key={v} className="sw-choice">
                <input
                  name="status"
                  type="radio"
                  checked={next === v}
                  onChange={() => select(v)}
                />
                {statusLabel(v)}
              </label>
            ))}
          </fieldset>
        )}
        {next === "Needs information" && (
          <Lines
            label="What should the applicant provide?"
            max={300}
            value={request}
            onChange={write}
            placeholder="For example, the missing anatomy lab transcript"
          />
        )}
        {error && (
          <p role="alert" className="sw-error">
            {error}
          </p>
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
