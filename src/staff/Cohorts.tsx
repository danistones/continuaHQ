import { useState } from "react";
import { ConvexError } from "convex/values";
import {
  Badge,
  Button,
  Dialog,
  Icon,
  Input,
  PillMeter,
  formatDay,
} from "../ui";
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
        {form.session && (
          <p className="pc-hint">
            Previously scheduled session · {date(form.sessionDate)} ·{" "}
            {form.location}
          </p>
        )}
        {!!prior?.held && (
          <p className="pc-hint">
            This cohort already has offers. Schedule changes do not send
            notifications.
          </p>
        )}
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
      {((owner && !ready) || preview) && (
        <div className="pc-banner">
          {owner && !ready && (
            <p>
              Save requirements and scoring criteria in Program rules to enable
              cohort creation.
            </p>
          )}
          {preview && (
            <p>
              {data.programId === "adn"
                ? "Only the Fall 2027 application dates use LBCC’s published window. All other dates and seats are examples."
                : "Dates and seats are examples."}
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
                <div className="pc-seats">
                  <dt>Seats held</dt>
                  <dd>
                    {c.held} of {f.seats}{" "}
                    <span>· {f.seats - c.held} available</span>
                    <PillMeter
                      value={c.held}
                      max={f.seats}
                      color="#1079cf"
                      label={f.name + " seats held"}
                    />
                  </dd>
                </div>
                <div>
                  <dt>Confirm by</dt>
                  <dd>{f.confirmBy ? date(f.confirmBy) : "No deadline"}</dd>
                </div>
              </dl>
              {f.session && (
                <p className="pc-legacy pc-hint">
                  Scheduled session · {date(f.sessionDate)} · {f.location}
                </p>
              )}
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
