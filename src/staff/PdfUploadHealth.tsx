import { useEffect, useId, useState } from "react";
import type { PdfSnapshot } from "../../convex/pdfStatus";
import { checks } from "../../convex/pdfHealth";
import { Badge, Icon, timestamp } from "../ui";
import { checkNames, pdfHealthView } from "./pdfHealthView";
import "./pdfUploadHealth.css";

export type LoadPdfStatus = () => Promise<PdfSnapshot>;

function when(at: number) {
  return <time dateTime={new Date(at).toISOString()}>{timestamp(at)}</time>;
}

export function PdfUploadHealth({
  load,
  overview,
}: {
  load: LoadPdfStatus;
  overview: boolean;
}) {
  const [data, setData] = useState<PdfSnapshot>();
  const [offline, setOffline] = useState(false);
  const [open, expand] = useState(false);
  const details = useId();

  useEffect(() => {
    let running = false,
      active = true;
    async function refresh() {
      if (document.hidden || running || !active) return;
      running = true;
      try {
        const snapshot = await load();
        if (active) {
          setData(snapshot);
          setOffline(false);
        }
      } catch {
        if (active) setOffline(true);
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [load]);

  const { state, tone, note } = pdfHealthView(data, offline);
  const issue = data?.incident;
  const failed = issue && !issue.recoveredAt ? issue.failed : [];
  const hasChecks = data?.checkedAt && !failed.includes("probe");
  const show =
    overview ||
    (state !== "Healthy" && state !== "Checking" && state !== "Waiting");
  if (!show) return null;
  return (
    <section
      className="sw-panel pdf-health"
      aria-label="PDF upload health"
      data-health={state}
      data-tone={tone}
    >
      <button
        type="button"
        className="pdf-toggle"
        onClick={() => expand(!open)}
        aria-expanded={open}
        aria-controls={details}
      >
        <span className="pdf-symbol">
          <Icon name="FileTypePdfBulk" size={21} />
        </span>
        <span className="pdf-content">
          <span className="pdf-title">
            PDF uploads
            <span role="status" aria-live="polite" aria-atomic="true">
              <Badge key={state} tone={tone}>
                {state}
              </Badge>
            </span>
          </span>
          {note && <span className="pdf-summary">{note}</span>}
        </span>
        <span className="pdf-time">
          {state === "Recovered" && issue?.recoveredAt ? (
            <>Recovered {when(issue.recoveredAt)}</>
          ) : data?.checkedAt ? (
            <>Last check {when(data.checkedAt)}</>
          ) : (
            "Every 5 minutes"
          )}
        </span>
        <Icon name="chevron-down" size={18} className="pdf-caret" />
      </button>
      <div id={details} hidden={!open} className="pdf-detail">
        <p>
          Automatic checks run every 5 minutes and after releases. They test PDF
          validation only.
        </p>
        {hasChecks && (
          <>
            <h3>
              Last check
              {state === "Recovered" && data?.checkedAt && (
                <> · {when(data.checkedAt)}</>
              )}
            </h3>
            <ul>
              {checks.map((key) => (
                <li key={key} data-failed={failed.includes(key)}>
                  <Icon
                    name={
                      failed.includes(key) ? "AlertCircleBulk" : "CircleCheck"
                    }
                    size={17}
                  />
                  <span className="sr-only">
                    {failed.includes(key) ? "Failed" : "Passed"}{" "}
                  </span>
                  {checkNames[key]}
                </li>
              ))}
            </ul>
          </>
        )}
        {issue && (
          <div className="pdf-incident">
            <h3>{issue.recoveredAt ? "Last incident" : "Current incident"}</h3>
            <p>{issue.failed.map((key) => checkNames[key]).join(" · ")}</p>
            <dl>
              <div>
                <dt>First failure</dt>
                <dd>{when(issue.since)}</dd>
              </div>
              <div>
                <dt>Failed runs</dt>
                <dd>{issue.count}</dd>
              </div>
              {issue.recoveredAt ? (
                <div>
                  <dt>Recovered</dt>
                  <dd>{when(issue.recoveredAt)}</dd>
                </div>
              ) : (
                <div>
                  <dt>Last successful check</dt>
                  <dd>
                    {data?.lastPassedAt
                      ? when(data.lastPassedAt)
                      : "No passing check yet"}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
