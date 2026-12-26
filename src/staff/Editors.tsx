import { useState, type ReactNode } from "react";
import { Button, Dialog } from "../ui";
import { states } from "../../convex/staffChecks";
import type { Commands, Check } from "./model";
import { ConvexError } from "convex/values";
export type Edit = { row: Check; title: string; prompt: string };
type Props = { commands: Commands; close: (message?: string) => void };
function Editor({
  title,
  description,
  label,
  children,
  close,
  save,
  disabled = false,
}: {
  title: string;
  description: string;
  label: string;
  children: ReactNode;
  close: Props["close"];
  save: () => Promise<string>;
  disabled?: boolean;
}) {
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  async function confirm() {
    setSaving(true);
    setError("");
    try {
      close(await save());
    } catch (e) {
      setError(
        e instanceof ConvexError
          ? String(e.data)
          : "Could not save. Check your connection and try again.",
      );
      setSaving(false);
    }
  }
  return (
    <Dialog
      className="sw-modal"
      open
      onOpenChange={(open) => {
        if (!open && !saving) close();
      }}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" disabled={saving} onClick={() => close()}>
            Cancel
          </Button>
          <Button disabled={disabled || saving} onClick={confirm}>
            {saving ? "Saving…" : label}
          </Button>
        </>
      }
    >
      <fieldset disabled={saving} className="grid gap-3">
        {children}
      </fieldset>
      {error && (
        <p className="sw-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
// Ingot menu styling with native radio semantics.
function Radio({
  label,
  hint,
  value,
  selected,
  choose,
}: {
  label: string;
  hint: string;
  value: string;
  selected: string;
  choose: (value: string) => void;
}) {
  return (
    <label className="sw-choice">
      <input
        type="radio"
        name="choice"
        checked={selected === value}
        onChange={() => choose(value)}
      />
      <span>{label}</span>
      <small>{hint}</small>
    </label>
  );
}
export function Review({ row, title, prompt, commands, close }: Props & Edit) {
  const [state, setState] = useState(row.state),
    [note, setNote] = useState(row.reference);
  return (
    <Editor
      title={title}
      description={prompt}
      label="Save item"
      close={close}
      disabled={
        (state !== "open" && !note.trim()) ||
        (state === row.state && note.trim() === row.reference)
      }
      save={async () => {
        await commands.updateCheck({
          item: row.item,
          revision: row.revision,
          state,
          reference: note.trim(),
        });
        return title + " · " + states[state];
      }}
    >
      <div className="sw-options">
        {(Object.keys(states) as Check["state"][]).map((k) => (
          <Radio
            key={k}
            label={states[k]}
            hint={
              {
                open: "Needs work",
                blocked: "Explain obstacle",
                prepared: "Ready for review",
                reviewed: "Internal review only",
              }[k]
            }
            value={k}
            selected={state}
            choose={() => setState(k)}
          />
        ))}
      </div>
      <label className="sw-note">
        Evidence reference or blocker
        <textarea
          maxLength={240}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Keyboard test report, v2, section 3"
        />
      </label>
      <small className="sw-muted">
        Use a document title or ticket number. Omit student data, credentials
        and private links.
      </small>
    </Editor>
  );
}
