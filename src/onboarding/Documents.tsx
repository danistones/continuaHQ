import { useRef, useState } from "react";
import { useAction, useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../../convex/_generated/api";
import { maxBytes } from "../../convex/setup";
import { Button, Input, Tile } from "../ui";

type Rows = FunctionReturnType<typeof api.onboarding.get>["documents"];
type Run = (action: () => Promise<void>) => void;

function FileRow({ row, run }: { row: Rows[number]; run: Run }) {
  const upload = useAction(api.transcripts.upload);
  const remove = useMutation(api.transcripts.remove);
  const input = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState(false);
  const { school, file } = row;
  const title = school ?? "TEAS transcript";
  const slot = { school, uploadedAt: file?.uploadedAt ?? null };
  return (
    <div className="setup-file">
      <Tile icon={file ? "FileTypePdfBulk" : "FileUpload"} />
      <div className="grow">
        <strong>{title}</strong>
        <small>
          {file
            ? file.name + " · " + Math.ceil(file.size / 1024) + " KB"
            : "No file added"}
        </small>
      </div>
      <input
        ref={input}
        hidden
        type="file"
        aria-label={"PDF for " + title}
        accept=".pdf,application/pdf"
        onChange={(e) => {
          const pdf = e.target.files?.[0];
          e.target.value = "";
          if (!pdf) return;
          run(async () => {
            if (pdf.size > maxBytes || !pdf.name.toLowerCase().endsWith(".pdf"))
              throw new RangeError("Choose a PDF up to 5 MB.");
            await upload({
              ...slot,
              name: pdf.name,
              bytes: await pdf.arrayBuffer(),
            });
          });
        }}
      />
      <div className="flex flex-wrap gap-2">
        {confirm ? (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() =>
                run(async () => {
                  await remove(slot);
                  setConfirm(false);
                })
              }
            >
              {file ? "Delete file" : "Remove school"}
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label={
                (file ? "Replace PDF for " : "Upload PDF for ") + title
              }
              onClick={() => input.current?.click()}
            >
              {file ? "Replace" : "Upload PDF"}
            </Button>
            {(file || school) && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={
                  "Remove " + (file ? "file for " : "school ") + title
                }
                onClick={() => setConfirm(true)}
              >
                Remove
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function Documents({ rows, run }: { rows: Rows; run: Run }) {
  const [school, setSchool] = useState("");
  const add = useMutation(api.transcripts.addSchool);
  const teas = rows.find((r) => r.school === null) ?? {
    school: null,
    file: null,
  };
  function addSchool() {
    if (!school.trim()) return;
    run(async () => {
      await add({ school });
      setSchool("");
    });
  }
  return (
    <>
      <p className="setup-hint">
        Add a transcript from each school you attended, even if you aren’t
        applying there. You can upload files later.
      </p>
      <div className="setup-part">
        <h2>Schools attended</h2>
        {rows
          .filter((r) => r.school !== null)
          .map((r) => (
            <FileRow key={r.school} row={r} run={run} />
          ))}
        <div className="mt-4 flex items-end gap-2 flex-wrap">
          <Input
            label="School attended"
            className="grow basis-44"
            value={school}
            maxLength={160}
            placeholder="Enter school name"
            onChange={(e) => setSchool(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSchool();
              }
            }}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={!school.trim()}
            onClick={addSchool}
          >
            Add school
          </Button>
        </div>
        {school.trim() && <small>Choose Add school to save this school.</small>}
      </div>
      <div className="setup-part">
        <h2>TEAS</h2>
        <FileRow row={teas} run={run} />
      </div>
      <p className="setup-info">
        Use fictional PDFs up to 5 MB each. Changes save immediately. These
        copies are unofficial and private. No courses or scores are extracted.
      </p>
    </>
  );
}
