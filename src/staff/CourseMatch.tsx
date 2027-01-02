import { useState } from "react";
import { ConvexError } from "convex/values";
import { Button, Checkbox, Dialog, Select } from "../ui";
import type { ReviewData } from "../../convex/reviewModel";
import type { MatchInput, MatchRow } from "../../convex/courseDeterminations";

export type Determine = (input: MatchInput, revision: number) => Promise<void>;
export function CourseMatch({
  data,
  row,
  close,
  determine,
}: {
  data: ReviewData;
  row: MatchRow;
  close: (text?: string) => void;
  determine: Determine;
}) {
  const { options, canPublish, practice } = data.matching!;
  const [revision] = useState(data.revision ?? 0);
  const c = data.courses[row.index];
  const saved = row.saved;
  const current = row.current;
  const available = saved && options.find((o) => o.key === saved.target);
  const [target, pick] = useState(
    current?.target ??
      c.selectedScienceKey ??
      available?.key ??
      c.requirementKeys[0] ??
      "",
  );
  const [action, choose] = useState<MatchInput["action"]>(
    current
      ? "withdraw"
      : available &&
          (!c.selectedScienceKey || c.selectedScienceKey === available.key)
        ? "reuse"
        : "confirm",
  );
  const [publish, share] = useState(false),
    [basis, explain] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const reason = ["confirm", "deny", "retire"].includes(action);
  const changed = revision !== data.revision;
  const choices = {
    confirm: "Equivalent",
    deny: "Not equivalent",
    retire: "Retire suggestion",
    withdraw: "Withdraw",
    reuse: "Saved match",
  };
  const save = async () => {
    if (busy || changed) return;
    wait(true);
    fail("");
    try {
      await determine(
        {
          index: row.index,
          action,
          target:
            action === "retire" || action === "reuse" ? saved!.target : target,
          publish: publish && action === "confirm",
          ...(reason ? { basis: basis.trim() } : {}),
          ...(saved ? { expected: saved.reference } : {}),
        },
        revision,
      );
      close(
        action === "retire"
          ? "Saved match retired. Existing reviews are unchanged."
          : "Course determination saved. The program estimate is up to date.",
      );
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Couldn’t save this decision. Check the latest record and try again.",
      );
      wait(false);
    }
  };
  const labels = {
    confirm: "Confirm equivalency",
    deny: "Mark not equivalent",
    withdraw: "Withdraw decision",
    reuse: "Use saved match",
    retire: "Retire match",
  };
  return (
    <Dialog
      open
      title="Course equivalency"
      className="sw-modal ar-equivalence"
      onOpenChange={(v) => {
        if (!v && !busy) close();
      }}
      footer={
        <>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => close()}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            variant={
              ["withdraw", "deny", "retire"].includes(action)
                ? "danger"
                : "primary"
            }
            disabled={
              changed ||
              busy ||
              (!target && action !== "retire") ||
              (reason && !basis.trim())
            }
            onClick={save}
          >
            {busy ? "Saving…" : labels[action]}
          </Button>
        </>
      }
    >
      <div className="ar-match">
        <div>
          <strong>
            {c.code} · {c.title}
          </strong>
          <p>
            {c.school} · {c.term} · {c.units}{" "}
            {c.quarter ? "quarter" : "semester"} units
          </p>
        </div>
        {available && (
          <div className="ar-saved-match">
            <strong>
              {practice ? "Practice match" : "Saved program match"} ·{" "}
              {available.title}
            </strong>
            <p>
              Confirmed {new Date(saved!.at).toLocaleDateString()} for these
              program rules.
            </p>
          </div>
        )}
        {current ? (
          <p>
            {current.action === "deny"
              ? "Marked not equivalent to"
              : "Confirmed for"}{" "}
            <strong>{current.title}</strong>. Withdrawing restores the program’s
            original evaluation for this course.
          </p>
        ) : (
          <>
            <div>
              <span>Program requirement</span>
              <Select
                ariaLabel="Program requirement"
                value={target}
                disabled={!!c.selectedScienceKey || busy || action === "retire"}
                options={[
                  { value: "", label: "Choose a requirement" },
                  ...options.map((o) => ({ value: o.key, label: o.title })),
                ]}
                onValueChange={(v) => {
                  pick(v);
                  choose(v === available?.key ? "reuse" : "confirm");
                }}
              />
            </div>
          </>
        )}
        {(!current || (available && canPublish)) && (
          <div className="ar-match-options">
            {(
              [
                ...(current
                  ? ["withdraw"]
                  : [available?.key === target ? "reuse" : "confirm", "deny"]),
                ...(canPublish && available ? ["retire"] : []),
              ] as MatchInput["action"][]
            ).map((a) => (
              <button
                type="button"
                key={a}
                disabled={busy}
                aria-pressed={a === action}
                onClick={() => {
                  choose(a);
                  share(false);
                }}
              >
                {choices[a]}
              </button>
            ))}
          </div>
        )}
        {action === "retire" && (
          <p>
            Stops future suggestions. Prior applicant determinations stay in
            place.
          </p>
        )}
        {reason && (
          <label>
            Basis for decision · Staff only
            <textarea
              maxLength={500}
              rows={3}
              placeholder="Reference a course outline, catalog or program policy…"
              value={basis}
              onChange={(e) => explain(e.target.value)}
            />
          </label>
        )}
        {action === "confirm" && canPublish && !saved && (
          <Checkbox
            checked={publish}
            onCheckedChange={(v) => share(!!v)}
            label={
              practice
                ? "Save for matching Tester profiles only"
                : "Suggest this match for future applicants under these program rules"
            }
          />
        )}
        {action !== "retire" && (
          <p>
            Students see the outcome. GPA selections are managed separately in
            Review GPAs.
          </p>
        )}
        {(error || changed) && (
          <p role="alert">
            {changed
              ? "A colleague saved a change. Reopen the course to review it."
              : error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
