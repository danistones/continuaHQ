import { GridPending } from "../auth/SessionPending";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { RecordItem } from "../../convex/recordFields";
import { Badge, Button, Icon } from "../ui";
import { SourceInfo } from "../onboarding/DocumentReading";
import { ChangeMarker } from "./ChangeMarker";
import { Editors } from "./Editors";
import { SyllabusList } from "./Syllabi";
import {
  docLabel,
  docKey,
  source,
  type ReadingRow,
  type DocumentRow,
} from "./model";
import "./record.css";

export default function ProfileDocuments({
  show,
}: {
  show: (key: string) => void;
}) {
  const data = useQuery(api.records.mine, {});
  const [editing, edit] = useState<ReadingRow>();
  const [saved, setSaved] = useState(false);
  if (!data) return <GridPending label="Loading documents" />;
  return (
    <div className="profile-files">
      {saved && (
        <p role="status" className="sr-hint">
          Correction saved. Original evidence is unchanged.
        </p>
      )}
      {(["school", "teas", "supplemental"] as const).map((kind) => {
        const docs = data.documents.filter((d) => d.target.kind === kind);
        if (!docs.length) return null;
        return (
          <section key={kind}>
            <h3>
              {
                {
                  school: "College transcripts",
                  teas: "Test reports",
                  supplemental: "Supporting documents",
                }[kind]
              }{" "}
              <span>{docs.length}</span>
            </h3>
            <Documents
              docs={docs}
              show={show}
              edit={(row) => {
                setSaved(false);
                edit(row);
              }}
            />
          </section>
        );
      })}
      <SyllabusList files={data.syllabi} owner />
      {!data.documents.length && !data.syllabi.length && (
        <p className="sr-hint">
          No files yet. Choose Manage files to upload a transcript.
        </p>
      )}
      {editing && (
        <Editors
          action={{ kind: "correction", row: editing }}
          close={(changed) => {
            edit(undefined);
            setSaved(!!changed);
          }}
        />
      )}
    </div>
  );
}
function display(item: RecordItem) {
  const v = item.values;
  const join = (...parts: (string | undefined)[]) =>
    parts.filter(Boolean).join(" · ") || "No details detected";
  if (item.key === "document") return join(v.holder, v.issuer);
  if (item.key === "total")
    return join(
      v.units && v.units + " " + v.unitSystem + " units",
      v.points && v.points + " grade points",
    );
  if (item.key.startsWith("exam-"))
    return join(v.score && v.score + "%", v.date);
  if (item.key.startsWith("award-"))
    return join(v.title, v.level === "other" ? undefined : v.level, v.date);
  if (item.key.startsWith("history-")) return join(v.title, v.date);
  return join(
    v.course,
    v.title,
    v.provider,
    v.campus,
    v.kind,
    v.hours && v.hours + " hours",
  );
}
function Documents({
  docs,
  edit,
  show,
}: {
  docs: DocumentRow[];
  edit: (row: ReadingRow) => void;
  show: (key: string) => void;
}) {
  return (
    <div className="sr-files">
      {docs.map((doc) => {
        const { items } = doc;
        const courseCount = items.filter((i) =>
          i.key.startsWith("course-"),
        ).length;
        const meta = items.filter((i) => !i.key.startsWith("course-"));
        const history = meta.filter((i) => i.key.startsWith("history-"));
        const details = meta.filter((i) => !i.key.startsWith("history-"));
        const summary = meta
          .filter((i) => i.key.startsWith("exam-") && i.values.score)
          .map((i) => i.values.score + "%")
          .join(" · ");
        const warning =
          doc.nameMatch === "different"
            ? "Check name"
            : doc.uploadedAt === null
              ? "Missing"
              : !doc.readable
                ? "Check file"
                : doc.needsAttention
                  ? "Check details"
                  : "";
        const entry = (item: RecordItem) => (
          <div className="sr-entry sr-split" key={item.key}>
            <div>
              <div className="sr-code">
                <b>{item.label}</b>
                <ChangeMarker item={item} />
                <SourceInfo
                  label={"Source for " + item.label}
                  text={source({ doc, item })}
                />
              </div>
              {display(item)}
            </div>
            <Button
              size="sm"
              variant="ghost"
              aria-label={"Correct " + item.label}
              onClick={() => edit({ doc, item })}
            >
              Correct
            </Button>
          </div>
        );
        return (
          <details key={docKey(doc)} className="sr-file">
            <summary>
              <Icon name="chevron-down" size={16} />
              <div>
                <b>{docLabel(doc)}</b>
                <div className="sr-desc">
                  {courseCount > 0 &&
                    courseCount +
                      (courseCount === 1 ? " course · " : " courses · ")}
                  {summary && summary + " · "}
                  {doc.uploadedAt !== null &&
                    new Date(doc.uploadedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                </div>
                {doc.requirement && <div>For {doc.requirement}</div>}
              </div>

              <Badge tone={warning ? "warning" : "positive"}>
                {warning || "Uploaded"}
              </Badge>
            </summary>
            <div className="sr-file-body">
              {warning && (
                <p className="sr-caution">
                  {warning === "Check name"
                    ? "The name read from this file differs from the profile."
                    : warning === "Missing"
                      ? "A transcript is still needed."
                      : warning === "Check details"
                        ? "No coursework or test scores could be read. Check the original file."
                        : "The reader could not verify this file."}
                </p>
              )}
              <div className="sr-split profile-file-actions">
                {doc.name && (
                  <div className="sr-desc">
                    File name <SourceInfo label="File name" text={doc.name} />
                  </div>
                )}
                {courseCount > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => show(docKey(doc))}
                  >
                    View courses
                  </Button>
                )}
              </div>
              {details.map(entry)}
              {!!history.length && (
                <details className="profile-history">
                  <summary>
                    <Icon name="chevron-down" size={15} /> Program history ·{" "}
                    {history.length}
                  </summary>
                  {history.map(entry)}
                </details>
              )}
              {!meta.length && !courseCount && !warning && (
                <p className="sr-hint">No structured details available.</p>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
