import { useState, useRef } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../convex/_generated/api";
import { courseAnchor, type CourseRef } from "../../convex/recordFields";
import { maxBytes } from "../../convex/setup";
import { Badge, Button, Icon } from "../ui";
import type { StudentData } from "./model";

type FileRow = StudentData["syllabi"][number];

function message(e: unknown) {
  return e instanceof ConvexError
    ? String(e.data)
    : "Couldn’t access this syllabus. Try again.";
}
function FileActions({ file }: { file: FileRow }) {
  const get = useAction(api.syllabi.download);
  const remove = useMutation(api.syllabi.remove);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false);
  async function run(deleting = false) {
    setBusy(true);
    setError("");
    try {
      const version = { id: file.id, uploadedAt: file.uploadedAt };
      if (deleting) {
        await remove(version);
        return;
      }
      const data = await get(version);
      const url = URL.createObjectURL(
        new Blob([data], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = (
        file.code +
        " - " +
        file.term +
        " - Syllabus.pdf"
      ).replace(/[^a-z0-9 ._-]/gi, "");
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }
  return (
    <div>
      <div className="sr-code">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => void run()}
        >
          Download PDF
        </Button>
        <Button
          type="button"
          variant={confirm ? "danger" : "ghost"}
          size="sm"
          disabled={busy}
          onClick={() => (confirm ? void run(true) : setConfirm(true))}
        >
          {confirm ? "Confirm removal" : "Remove"}
        </Button>
        {confirm && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => setConfirm(false)}
          >
            Cancel
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="sr-message">
          {error}
        </p>
      )}
    </div>
  );
}
export function SyllabusList({
  files,
  owner,
}: {
  files: FileRow[];
  owner: boolean;
}) {
  if (!files.length) return null;
  return (
    <div className="sr-change">
      <b>Course syllabi</b>
      {files.map((f) => (
        <div key={f.id} className="sr-split sr-entry">
          <div>
            <b>{f.code}</b> · {f.term}
            <div className="sr-desc">
              {f.school} · Uploaded{" "}
              {new Date(f.uploadedAt).toLocaleDateString()}
            </div>
          </div>
          {owner ? (
            <FileActions file={f} />
          ) : (
            <Badge tone="neutral">On file</Badge>
          )}
        </div>
      ))}
    </div>
  );
}
export function SyllabusUpload({
  course,
  setBusy,
}: {
  course: CourseRef;
  setBusy: (busy: boolean) => void;
}) {
  const record = useQuery(api.records.mine, {});
  const file = record?.syllabi.find((f) => f.anchor === courseAnchor(course));
  const upload = useAction(api.syllabi.upload);
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState(false);
  async function send(pdf: File) {
    setError("");
    setDone(false);
    if (!/\.pdf$/i.test(pdf.name) || pdf.size > maxBytes || !pdf.size) {
      setError("Choose a PDF up to 5 MB.");
      return;
    }
    setUploading(true);
    setBusy(true);
    try {
      await upload({
        course,
        bytes: await pdf.arrayBuffer(),
        previous: file?.uploadedAt ?? null,
      });
      setDone(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setUploading(false);
      setBusy(false);
    }
  }
  return (
    <div className="sr-wide sr-syllabus">
      <div className="sr-split">
        <div>
          <b>Course syllabus</b>
          <p className="sr-desc" role="status">
            {uploading
              ? "Checking PDF…"
              : done
                ? "Saved in Documents"
                : file
                  ? "On file · " +
                    new Date(file.uploadedAt).toLocaleDateString()
                  : "Optional PDF · Up to 5 MB"}
          </p>
        </div>
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Syllabus PDF"
          accept=".pdf,application/pdf"
          onChange={(e) => {
            const pdf = e.target.files?.[0];
            e.target.value = "";
            if (pdf) void send(pdf);
          }}
        />
        <Button
          type="button"
          size="sm"
          leading={<Icon name="FileUpload" size={16} />}
          disabled={!record || uploading}
          variant="secondary"
          onClick={() => input.current?.click()}
        >
          {file ? "Replace syllabus" : "Upload syllabus"}
        </Button>
      </div>
      <p className="sr-desc">
        Reducto checks the PDF. It saves separately from your edits.
      </p>
      {error && (
        <p role="alert" className="sr-message">
          {error}
        </p>
      )}
    </div>
  );
}
