import { useState, type ReactNode } from "react";
import { Button, Icon, Skeleton, DropdownMenu, EmptyState } from "../ui";
import { clock, sessionDate } from "./shared";
import { CollegeIdentity } from "./CollegeIdentity";
import { downloadAttendance, type Roster, type Meeting } from "./workbook";
import "./collegeRoster.css";

type GetRoster = (id: Meeting["id"]) => Promise<Roster>;
type Display = { data?: Roster; meeting: Meeting; load: GetRoster };
export function ParticipantList({ data, meeting, load }: Display) {
  const [search, filter] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, fail] = useState("");
  const people = data?.session.id === meeting.id ? data.people : undefined;
  const value = search.trim().toLowerCase();
  const matches = people?.filter((p) =>
    [
      p.firstName + " " + p.lastName,
      p.email,
      p.pathway,
      p.cohort,
      p.phone,
    ].some((v) => v.toLowerCase().includes(value)),
  );
  const qr = people?.filter((p) => p.source === "QR").length ?? 0;
  const download = async () => {
    if (saving) return;
    setSaving(true);
    fail("");
    try {
      const fresh = await load(meeting.id);
      if (
        fresh.session.id !== meeting.id ||
        fresh.session.date !== meeting.date
      )
        throw Error("Session changed");
      await downloadAttendance(fresh);
    } catch {
      fail(
        "Couldn’t download this roster. Refresh the page to check access and try again.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <section
      className="cr-card"
      aria-label="Session participants"
      data-private=""
    >
      <div className="cr-title">
        <div>
          <h2>{meeting.name}</h2>
          <p>
            {sessionDate(meeting.startsAt)} · {clock(meeting.startsAt)} –{" "}
            {clock(meeting.endsAt)} PT
          </p>
          <p>
            {meeting.mode} · {meeting.place}
          </p>
        </div>
        <Button
          disabled={!people || saving}
          onClick={download}
          leading={<Icon name="download" size={17} />}
        >
          {saving ? "Preparing…" : "Download Excel"}
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!people || !matches ? (
        <div className="cr-loading" role="status">
          <Skeleton />
          <span className="sr-only">Loading attendance</span>
        </div>
      ) : (
        <>
          <div className="cr-filter">
            <div aria-live="polite">
              <strong>
                {people.length}{" "}
                {people.length === 1 ? "participant" : "participants"}
              </strong>
              <span>
                {qr} QR · {people.length - qr} manual
              </span>
            </div>
            {!!people.length && (
              <input
                aria-label="Search participants"
                type="search"
                autoComplete="off"
                placeholder="Search participants"
                value={search}
                onChange={(e) => filter(e.target.value)}
              />
            )}
          </div>
          {!people.length ? (
            <EmptyState
              title="No participants yet"
              icon="Users"
              description="Verified attendance will appear here."
            />
          ) : !matches.length ? (
            <EmptyState
              title="No matching participants"
              icon="Users"
              description="Try another name, email or pathway."
            />
          ) : (
            <div className="cr-scroll">
              <table aria-label="Attendance roster">
                <thead>
                  <tr>
                    {[
                      "Participant",
                      "Email",
                      "Phone",
                      "Pathway & cohort",
                      "Source",
                      "Recorded (PT)",
                    ].map((h) => (
                      <th key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matches.map((p, i) => (
                    <tr key={i}>
                      <th scope="row">
                        {p.firstName} {p.lastName}
                      </th>
                      <td data-label="Email">{p.email || "—"}</td>
                      <td data-label="Phone">{p.phone || "—"}</td>
                      <td data-label="Program">
                        {p.pathway}
                        <small>{p.cohort || "No cohort selected"}</small>
                      </td>
                      <td data-label="Source">
                        <span className="cr-source" data-qr={p.source === "QR"}>
                          {p.source}
                        </span>
                      </td>
                      <td data-label="Recorded">
                        {new Date(p.at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          timeZone: "America/Los_Angeles",
                        })}
                        <small>{clock(p.at)}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {value && (
            <p className="cr-note">
              Showing {matches.length} of {people.length}. Excel includes the
              entire roster.
            </p>
          )}
          {people.some((p) => !p.snapshot) && (
            <p className="cr-note">
              Older entries use the current student profile. The spreadsheet
              identifies these rows.
            </p>
          )}
        </>
      )}
    </section>
  );
}

type Props = {
  school: string;
  code: string;
  tools: ReactNode;
  meetings?: Meeting[];
  initialDate?: string;
  content: (meeting: Meeting) => ReactNode;
};
export function CollegeRoster({
  school,
  code,
  meetings,
  tools,
  content,
  initialDate,
}: Props) {
  const [date, change] = useState<string | undefined>(initialDate);
  const [chosen, choose] = useState("");
  const dates = [...new Set(meetings?.map((m) => m.date))].sort().reverse();
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Los_Angeles",
  });
  const selected = date ?? dates.find((d) => d <= today) ?? dates.at(-1) ?? "";
  const events = meetings?.filter((m) => m.date === selected) ?? [];
  const active = events.find((m) => m.id === chosen) ?? events[0];
  const selectDate = (d: string) => {
    change(d);
    choose("");
  };
  return (
    <main className="cr-page" data-school={code}>
      <header className="cr-bar">
        <div>
          <CollegeIdentity school={school} code={code} />
          <div className="cr-tools">{tools}</div>
        </div>
      </header>
      <div className="cr-main">
        <div className="cr-heading">
          <div>
            <span>Information sessions</span>
            <h1>Attendance roster</h1>
          </div>
          <div className="cr-controls">
            <label>
              Session date
              <input
                type="date"
                value={selected}
                onChange={(e) => selectDate(e.target.value)}
              />
            </label>
            {dates.length > 0 && (
              <DropdownMenu
                trigger={
                  <Button
                    variant="secondary"
                    trailing={<Icon name="chevron-down" size={16} />}
                  >
                    Browse dates
                  </Button>
                }
                items={dates.map((d) => ({
                  label: new Date(d + "T12:00:00Z").toLocaleDateString(
                    "en-US",
                    {
                      month: "short",
                      year: "numeric",
                      day: "numeric",
                      timeZone: "UTC",
                    },
                  ),
                  onSelect: () => selectDate(d),
                }))}
              />
            )}
          </div>
        </div>
        {events.length > 1 && (
          <div className="cr-choices" aria-label="Sessions on this date">
            {events.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={active?.id === m.id}
                onClick={() => choose(m.id)}
              >
                {clock(m.startsAt)} · {m.name} · {m.place}
              </button>
            ))}
          </div>
        )}
        {meetings === undefined ? (
          <div className="cr-loading">
            <Skeleton />
          </div>
        ) : active ? (
          <div key={active.id}>{content(active)}</div>
        ) : (
          <div className="cr-card cr-empty">
            <EmptyState
              icon="CalendarCheckBulk"
              title={
                !dates.length
                  ? "No published sessions"
                  : selected
                    ? "No sessions on this date"
                    : "Choose a session date"
              }
              description={
                dates.length
                  ? "Select a scheduled date to see attendance."
                  : "Published sessions for your programs will appear here."
              }
            />
          </div>
        )}
      </div>
    </main>
  );
}
