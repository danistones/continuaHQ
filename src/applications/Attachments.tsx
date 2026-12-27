import { useEffect, useState } from "react";
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../convex/_generated/api";
import { SingleFile } from "../onboarding/Documents";
import { Badge, Button, Checkbox, formatDay } from "../ui";

type Review = NonNullable<FunctionReturnType<typeof api.applications.review>>;
type Saved = Review["options"][number];
type Upload = Review["uploads"][number];

export function incompleteFiles(data: Review, extras: string[]) {
  return (
    (data.readiness.requiredIssues ?? data.readiness.documentIssues).length >
      0 ||
    extras.some((key) => !data.options.some((o) => o.valid && o.key === key))
  );
}

export function Attachments({
  data,
  extras,
  select,
  run,
  busy,
}: {
  data: Review;
  extras: string[];
  select: (extras: string[]) => void;
  run: (work: () => Promise<void>) => void;
  busy: boolean;
}) {
  const { options, uploads = [] } = data;
  const [added, setAdded] = useState<Upload | null>(null);
  // Only an explicit upload here can replace an intent. A newer version
  // appearing in the profile on its own still needs a fresh selection.
  useEffect(() => {
    if (!added) return;
    const target = added.target;
    const saved = options.find(
      (o) =>
        o.key !== added.key &&
        o.target.fileKey === target.fileKey &&
        target.kind === "supplemental" &&
        o.target.kind === "supplemental" &&
        target.label === o.target.label,
    );
    if (saved) {
      setAdded(null);
      if (extras.includes(added.key))
        select([
          ...new Set(extras.map((k) => (k === added.key ? saved.key : k))),
        ]);
    }
  }, [added, options, extras, select]);

  const stale = extras.filter(
    (k) => ![...options, ...uploads].some((o) => o.key === k),
  );
  const required = options.filter((o) => o.required && o.valid);
  const optional: (Upload | Saved)[] = [...uploads, ...options].filter(
    (o) => !o.required,
  );
  const remove = (key: string) => select(extras.filter((k) => k !== key));
  function uploader(o: Saved | Upload) {
    return (
      <fieldset disabled={busy} key={o.key} className="apply-upload min-w-0">
        {"uploadedAt" in o && (
          <p>
            This file needs replacing. Uploading a new PDF also updates your
            profile.
          </p>
        )}
        <SingleFile
          uploadOnly
          row={{ target: o.target, file: null }}
          replaceAt={"uploadedAt" in o ? o.uploadedAt : undefined}
          requirement={"requirement" in o ? o.requirement : undefined}
          run={run}
          added={() => {
            if (!o.required) setAdded(o);
          }}
        />
      </fieldset>
    );
  }
  return (
    <>
      {stale.map((key) => (
        <div className="apply-line apply-issues" key={key}>
          <div>
            A selected PDF changed or was removed. Clear this selection and
            choose the file again.
          </div>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            variant="secondary"
            onClick={() => remove(key)}
          >
            Clear selection
          </Button>
        </div>
      ))}
      {uploads.filter((o) => o.required).map(uploader)}
      {options.filter((o) => o.required && !o.valid).map(uploader)}
      {!!optional.length && (
        <section>
          <b>Optional documents</b>
          {optional.map((o) => {
            const selected = extras.includes(o.key);
            const saved = "valid" in o && o.valid;
            const title =
              "title" in o
                ? o.title
                : o.target.kind === "supplemental"
                  ? o.target.label
                  : "Supporting document";
            return (
              <div
                className="apply-extra"
                key={o.key}
                role="group"
                aria-label={title}
              >
                <div className="apply-line">
                  <div>
                    <b>{title}</b>
                    <div>
                      {saved
                        ? (selected ? "Using saved PDF" : "Saved PDF") +
                          " · " +
                          formatDay(o.uploadedAt)
                        : selected
                          ? "Upload a PDF to continue"
                          : "No PDF attached"}
                    </div>
                  </div>
                  <Checkbox
                    label="Include"
                    checked={selected}
                    disabled={busy}
                    onCheckedChange={(yes) =>
                      yes ? select([...extras, o.key]) : remove(o.key)
                    }
                  />
                </div>
                {selected && (saved ? <p>{o.name}</p> : uploader(o))}
              </div>
            );
          })}
        </section>
      )}
      {!!required.length && (
        <section>
          <div className="apply-line">
            <b>Included automatically</b>
            <Badge tone="positive">
              {required.length} {required.length === 1 ? "PDF" : "PDFs"}
            </Badge>
          </div>
          {required.map((o) => (
            <details className="apply-document" key={o.key}>
              <summary>{o.title}</summary>
              <p>
                {o.name} · {formatDay(o.uploadedAt)}
              </p>
            </details>
          ))}
        </section>
      )}
      {!!data.packet.questions.length && (
        <details>
          <summary>Selected criteria ({data.packet.questions.length})</summary>
          <ul>
            {data.packet.questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </details>
      )}
      <p>
        New uploads are saved to your profile. Only the files you include are
        sent when you submit.
      </p>
    </>
  );
}
