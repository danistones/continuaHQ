import { useState } from "react";
import { useClerk } from "@clerk/react";
import { LiveGuide } from "../../program-review/LiveGuide";
import { RecordComparison } from "../../program-review/RecordComparison";
import type { Guide } from "../../program-review/useGuide";
import { compareSaved } from "./estimate";
import type { confirmedRecords } from "./confirmed";
import { Button, Panel, Checkbox } from "../ui";
import { authOrigin } from "../authTarget";

type Props = ReturnType<typeof confirmedRecords> & { open: () => void };
function Results({ guide, files, choices, open }: Props & { guide: Guide }) {
  const [accepted, setAccepted] = useState<string[]>([]);
  const path = guide.program.paths[0];
  let result, candidates;
  try {
    const baseline = compareSaved(path, files, choices, guide.catalog);
    candidates =
      baseline?.matches.filter(
        (m) =>
          m.attempt?.grade &&
          ["Transfer credit", "Transfer & lab"].includes(m.reason),
      ) ?? [];
    const matches = candidates
      .filter((m) => accepted.includes(m.row.key))
      .map((m) => ({ ...m.attempt!, requirement: m.row.key }));
    result = matches.length
      ? compareSaved(path, files, choices, guide.catalog, {
          revision: path.digest,
          rankingExclusions: [],
          matches,
        })
      : baseline;
  } catch {
    return (
      <Panel title="Check your records">
        <p>We couldn’t reconcile your confirmed records.</p>
        <Button onClick={open}>Review documents</Button>
      </Panel>
    );
  }
  return (
    <div className="stack">
      <Panel cls="between savedSummary">
        <div>
          <h2>Your comparison</h2>
          <small>
            {result
              ? "Based on the records you confirmed."
              : "Multiple reports cover the same institution. Check for duplicates."}
          </small>
        </div>
        <Button size="sm" variant="secondary" onClick={open}>
          Review documents
        </Button>
        {!!candidates.length && (
          <details>
            <summary>
              Already confirmed a transfer with{" "}
              {guide.catalog.guidance?.shortName}?
            </summary>
            {candidates.map((m) => (
              <Checkbox
                key={m.row.key}
                checked={accepted.includes(m.row.key)}
                onCheckedChange={(yes) =>
                  setAccepted(
                    yes
                      ? [...accepted, m.row.key]
                      : accepted.filter((x) => x !== m.row.key),
                  )
                }
                label={
                  m.attempt!.campus +
                  " " +
                  m.attempt!.code +
                  " was accepted for " +
                  m.row.title
                }
              />
            ))}
            <small>
              These answers apply only to this estimate and clear on reload.
            </small>
          </details>
        )}
      </Panel>
      {result && <RecordComparison result={result} />}
    </div>
  );
}
export default function SavedComparison(props: Props) {
  const { signOut } = useClerk();
  return (
    <LiveGuide
      actions={
        <Button
          size="sm"
          variant="secondary"
          onClick={() => void signOut({ redirectUrl: authOrigin + "/sign-in" })}
        >
          Sign out
        </Button>
      }
      comparison={(guide) => (
        <Results
          key={props.files.map((f) => f.confirmedAt).join("-")}
          guide={guide}
          {...props}
        />
      )}
    />
  );
}
