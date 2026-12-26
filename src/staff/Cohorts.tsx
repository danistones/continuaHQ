import { SavedRules } from "./SavedRules";
import { useState } from "react";
import { ConvexError } from "convex/values";
import { Badge, Button, Checkbox, Dialog, Icon, Input, formatDay } from "../ui";
import { cohortError, type Settings } from "../../convex/cohorts";
import type { Board, Commands } from "./model";

type Intake = Board["cohorts"][number];
const empty: Settings = {
  name: "",
  opens: "",
  closes: "",
  seats: NaN,
  session: false,
  confirmBy: "",
  sessionDate: "",
  location: "",
};
const revisionName = (v: number) => (v ? "Revision " + v : "Reference");
const date = (value: string) => formatDay(value);
type Props = {
  data: Board;
  commands: Commands;
  preview?: boolean;
  notify: (message: string) => void;
};

function CohortForm({
  data,
  commands,
  prior,
  close,
}: {
  data: Board;
  commands: Commands;
  prior?: Intake;
  close: (message?: string) => void;
}) {
  const [form, set] = useState(prior?.settings ?? empty),
    [error, fail] = useState(""),
    [saving, busy] = useState(false);
  const [version] = useState(
    prior?.ruleRevision ?? data.activeRevision ?? data.rules.revision,
  );
  const patch = (fields: Partial<Settings>) => {
    set({ ...form, ...fields });
    fail("");
  };
  async function save() {
    const problem = cohortError(form);
    if (problem) return fail(problem);
    busy(true);
    try {
      await commands.saveCohort({
        settings: form,
        revision: prior?.revision ?? 0,
        ruleRevision: version,
      });
      close(form.name.trim() + (prior ? " updated." : " created."));
    } catch (e) {
      fail(
        e instanceof ConvexError
          ? String(e.data)
          : "Unable to save the cohort. Check your program rules and try again.",
      );
      busy(false);
    }
  }
  return (
    <Dialog
      open
      className="sw-modal pc-dialog"
      onOpenChange={(o) => {
        if (!o && !saving) close();
      }}
      title={prior ? "Edit cohort" : "Create cohort"}
      description={
        data.name +
        " · " +
        revisionName(version) +
        (prior
          ? " is pinned to this cohort."
          : " will be copied into this cohort.")
      }
      footer={
        <>
          <Button variant="secondary" disabled={saving} onClick={() => close()}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={save}>
            {saving ? "Saving…" : prior ? "Save changes" : "Create cohort"}
          </Button>
        </>
      }
    >
      <fieldset className="pc-stack" disabled={saving}>
        <div className="ap-pair">
          <Input
            label="Cohort name"
            placeholder="Fall 2028"
            disabled={!!prior}
            value={form.name}
            maxLength={80}
            onChange={(e) => patch({ name: e.target.value })}
          />
          <Input
            label="Seats"
            type="number"
            min={Math.max(1, prior?.held ?? 0)}
            value={Number.isFinite(form.seats) ? form.seats : ""}
            onChange={(e) => patch({ seats: e.target.valueAsNumber })}
          />
        </div>
        <div className="pc-grid">
          <Input
            label="Applications open"
            type="date"
            value={form.opens}
            onChange={(e) => patch({ opens: e.target.value })}
          />
          <Input
            label="Applications close"
            type="date"
            min={form.opens}
            value={form.closes}
            onChange={(e) => patch({ closes: e.target.value })}
          />
        </div>
        <p className="pc-hint">Both dates are inclusive, Pacific time.</p>
        <Input
          label="Seat confirmation deadline (optional)"
          type="date"
          min={form.closes}
          value={form.confirmBy}
          onChange={(e) => patch({ confirmBy: e.target.value })}
        />
        <fieldset className="pc-box">
          <Checkbox
            label="Require a session after seat confirmation"
            checked={form.session}
            onCheckedChange={(v) =>
              patch({
                session: v,
                ...(!v ? { sessionDate: "", location: "" } : {}),
              })
            }
          />
          {form.session && (
            <>
              <Input
                label="Mandatory session date"
                type="date"
                min={form.confirmBy || form.closes}
                value={form.sessionDate}
                onChange={(e) => patch({ sessionDate: e.target.value })}
              />
              <Input
                label="Location or meeting details"
                value={form.location}
                maxLength={250}
                onChange={(e) => patch({ location: e.target.value })}
              />
            </>
          )}
          {!!prior?.held && (
            <p className="pc-hint">
              This cohort already has offers. Schedule changes do not send
              notifications.
            </p>
          )}
        </fieldset>
        {error && (
          <p className="sw-error" role="alert">
            {error}
          </p>
        )}
      </fieldset>
    </Dialog>
  );
}

export function Cohorts({ data, commands, preview, notify }: Props) {
  const owner = data.me === "owner";
  const [editing, edit] = useState<Intake | "new">();
  const ready = data.rules.requirements.length > 0;
  return (
    <section className="sw-panel pc-windows">
      <header className="sw-head">
        <h2>Application windows</h2>
        <Badge>{data.cohorts.length}</Badge>
        {owner && (
          <Button
            size="sm"
            className="ml-auto"
            disabled={!ready}
            onClick={() => edit("new")}
          >
            Create cohort
          </Button>
        )}
      </header>
      {(!owner || !ready || preview) && (
        <div className="pc-banner">
          {!owner && <p>Only the owner can change dates and seats.</p>}
          {owner && !ready && (
            <p>
              Save requirements and scoring criteria in Program rules to enable
              cohort creation.
            </p>
          )}
          {preview && (
            <p>
              {data.programId === "adn"
                ? "Only the Fall 2027 application dates use LBCC’s published window. All other dates, seats and sessions are examples."
                : "Dates, seats and sessions are examples."}
            </p>
          )}
        </div>
      )}
      {!data.cohorts.length && (
        <div className="sw-empty">
          <Icon name="CalendarCheckBulk" size={28} />
          <h2>No cohorts yet</h2>
          <p>
            {owner
              ? "Create the first intake for " + data.name + "."
              : "The owner hasn’t created an intake for this pathway yet."}
          </p>
        </div>
      )}
      {[...data.cohorts]
        .sort((a, b) => b.settings.opens.localeCompare(a.settings.opens))
        .map((c) => {
          const f = c.settings;

          return (
            <article className="pc-intake" key={f.name}>
              <div className="pc-title">
                <h2>{f.name}</h2>
                <Badge tone="accent">{revisionName(c.ruleRevision)}</Badge>
                {owner && (
                  <Button
                    className="ml-auto"
                    variant="secondary"
                    size="sm"
                    aria-label={"Edit " + f.name}
                    onClick={() => edit(c)}
                  >
                    Edit cohort
                  </Button>
                )}
              </div>
              <dl className="pc-metrics">
                <div>
                  <dt>Application window · PT</dt>
                  <dd>
                    <span>{date(f.opens)}</span> – <span>{date(f.closes)}</span>
                  </dd>
                </div>
                <div>
                  <dt>Seats held</dt>
                  <dd>
                    {c.held} of {f.seats}{" "}
                    <span>· {f.seats - c.held} available</span>
                  </dd>
                </div>
                <div>
                  <dt>Confirm by</dt>
                  <dd>{f.confirmBy ? date(f.confirmBy) : "No deadline"}</dd>
                </div>
                <div>
                  <dt>Mandatory session</dt>
                  <dd>
                    {f.session ? (
                      <>
                        {date(f.sessionDate)}
                        <small>{f.location}</small>
                      </>
                    ) : (
                      "None"
                    )}
                  </dd>
                </div>
              </dl>
              <SavedRules snapshot={c.snapshot} title="Saved rules" />
            </article>
          );
        })}
      {editing && (
        <CohortForm
          data={data}
          commands={commands}
          prior={editing === "new" ? undefined : editing}
          close={(m) => {
            edit(undefined);
            if (m) notify(m);
          }}
        />
      )}
    </section>
  );
}
