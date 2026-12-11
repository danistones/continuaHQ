"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import { SettingsNav } from "@ingot/axon/SettingsNav";
import { NotificationPreferencesDrawer } from "@ingot/axon/NotificationPreferencesDrawer";
import { QueueList } from "@ingot/axon/QueueList";
import { Icon } from "@ingot/icons";
import { StatusPanel } from "@/components/auth/status-panel";
import { AuthButton, AuthField } from "@/components/auth/fields";
import type { ProfileActions, ProfileSection, ProfileState, ProfileView } from "./contract";
import {
  eligibilityLabel,
  formatDue,
  formatFigure,
  formatOptionalText,
  provenanceLabel,
  publicationLabel,
  requirementStatusLabel,
} from "./model";

const SECTIONS: Array<{ id: ProfileSection; label: string }> = [
  { id: "profile", label: "Profile" },
  { id: "settings", label: "Settings" },
  { id: "privacy", label: "Privacy" },
  { id: "tasks", label: "Tasks" },
  { id: "programs", label: "Saved programs" },
  { id: "readiness", label: "Readiness" },
  { id: "courses", label: "Courses" },
];

const RETENTION = [
  "Audit records of account actions stay until the retention period ends.",
  "Consent receipts stay so a later review can show what was shared.",
  "A submitted application snapshot, if one exists, stays with that submission.",
];

export function ProfileWorkspace({
  state,
  profile,
  message,
  initialSection = "profile",
  actions = {},
}: {
  state: ProfileState;
  profile?: ProfileView;
  message?: string;
  initialSection?: ProfileSection;
  actions?: ProfileActions;
}) {
  const [section, setSection] = useState<ProfileSection>(initialSection);
  const [notice, setNotice] = useState<string | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const panelId = useId();
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    document.getElementById(`profile-tab-${section}`)?.focus();
  }, [section]);

  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading the student profile">
        Reading the signed-in student profile.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel
        state="error"
        title="The profile could not be loaded"
        action={
          actions.onRetry ? (
            <AuthButton type="button" onClick={actions.onRetry}>
              Try again
            </AuthButton>
          ) : null
        }
      >
        {message ?? "Try again. If this continues, sign in again."}
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="This profile is not available">
        A student can open only their own profile.
      </StatusPanel>
    );
  }
  if (state === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish setting up this account">
        Complete the account name and email before opening the profile.
      </StatusPanel>
    );
  }
  if (state === "empty" && !profile) {
    return (
      <StatusPanel state="empty" title="No student profile is signed in">
        Sign in with a student account to see this profile.
      </StatusPanel>
    );
  }
  if (!profile) {
    return (
      <StatusPanel state="error" title="The profile could not be loaded">
        Try again. If this continues, sign in again.
      </StatusPanel>
    );
  }

  const reduceMotion = profile.reducedMotion;
  const larger = profile.largerText;

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const index = SECTIONS.findIndex((item) => item.id === section);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus.current = true;
      setSection(SECTIONS[(index + 1) % SECTIONS.length].id);
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus.current = true;
      setSection(SECTIONS[(index - 1 + SECTIONS.length) % SECTIONS.length].id);
    }
    if (event.key === "Home") {
      event.preventDefault();
      moveFocus.current = true;
      setSection(SECTIONS[0].id);
    }
    if (event.key === "End") {
      event.preventDefault();
      moveFocus.current = true;
      setSection(SECTIONS[SECTIONS.length - 1].id);
    }
  }

  async function report(result: Promise<string | null> | undefined) {
    if (!result) return;
    const error = await result;
    setNotice(error ?? "Saved.");
  }

  return (
    <div
      className={`profile-enter flex flex-col gap-4 ${larger ? "text-base" : "text-sm"}`}
      data-reduce-motion={reduceMotion ? "true" : "false"}
    >
      <a className="sr-only focus:not-sr-only focus:text-fu-accent" href={`#${panelId}`}>
        Skip to profile content
      </a>
      <div className="flex items-start gap-2 text-fu-ink">
        <Icon name="user" size={20} />
        <div>
          <h2 className="text-lg font-medium tracking-tight">{profile.preferredName || profile.displayName}</h2>
          <p className="text-fu-body">Student profile. Figures that are missing stay unknown.</p>
        </div>
      </div>

      {state === "empty" || profile.empty ? (
        <StatusPanel state="empty" title="This profile is still empty">
          No saved programs, no courses, and no tasks are on file yet. Missing figures stay unknown.
        </StatusPanel>
      ) : (
        <StatusPanel state="success" title="Profile ready">
          Advisory readiness is not an admission decision. Selection stays with the program.
        </StatusPanel>
      )}

      {notice ? (
        <p role="status" className="rounded-fu-md border border-fu-line bg-fu-accent-soft px-3 py-2 text-fu-ink">
          {notice}
        </p>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="hidden shrink-0 overflow-x-auto lg:block" aria-hidden="true">
          <SettingsNav />
        </div>
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label="Profile sections"
            className="flex flex-wrap gap-2"
            onKeyDown={onTabKey}
          >
            {SECTIONS.map((item) => {
              const selected = item.id === section;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`profile-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  className={`rounded-fu-md border px-3 py-2 font-medium ${
                    selected
                      ? "border-fu-accent bg-fu-accent text-fu-accent-ink"
                      : "border-fu-line bg-fu-surface text-fu-ink"
                  }`}
                  onClick={() => setSection(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={panelId}
            aria-labelledby={`profile-tab-${section}`}
            className="mt-4 flex flex-col gap-4"
          >
            {section === "profile" ? (
              <ProfileSectionForm profile={profile} onSave={actions.onSaveProfile} report={report} />
            ) : null}
            {section === "settings" ? (
              <SettingsSection profile={profile} onSave={actions.onSaveSettings} report={report} />
            ) : null}
            {section === "privacy" ? (
              <PrivacySection
                profile={profile}
                onRevoke={actions.onRevokeConsent}
                onRequestDeletion={actions.onRequestDeletion}
                onCancelDeletion={actions.onCancelDeletion}
                report={report}
              />
            ) : null}
            {section === "tasks" ? (
              <TasksSection
                profile={profile}
                prefsOpen={prefsOpen}
                setPrefsOpen={setPrefsOpen}
                onAddTask={actions.onAddTask}
                onSetTaskStatus={actions.onSetTaskStatus}
                onSaveNotifications={actions.onSaveNotifications}
                report={report}
              />
            ) : null}
            {section === "programs" ? (
              <ProgramsSection
                profile={profile}
                onSaveProgram={actions.onSaveProgram}
                onUnsaveProgram={actions.onUnsaveProgram}
                report={report}
              />
            ) : null}
            {section === "readiness" ? <ReadinessSection profile={profile} /> : null}
            {section === "courses" ? (
              <CoursesSection profile={profile} onCorrect={actions.onCorrectCourse} report={report} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileSectionForm({
  profile,
  onSave,
  report,
}: {
  profile: ProfileView;
  onSave?: ProfileActions["onSaveProfile"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  const [preferredName, setPreferredName] = useState(profile.preferredName ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [timezone, setTimezone] = useState(profile.timezone ?? "");

  async function submit(event: FormEvent) {
    event.preventDefault();
    await report(onSave?.({ preferredName, phone, timezone }));
  }

  return (
    <form className="flex flex-col gap-4" method="post" onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <FieldInput label="Account name" value={profile.displayName || "Unknown"} />
        <FieldInput label="Email" value={profile.email || "Unknown"} />
        <FieldInput label="Preferred name" value={formatOptionalText(profile.preferredName)} />
        <FieldInput label="Phone" value={formatOptionalText(profile.phone)} />
        <FieldInput label="Time zone" value={formatOptionalText(profile.timezone)} />
      </div>
      <AuthField
        id="preferred-name"
        label="Preferred name"
        value={preferredName}
        onChange={(event) => setPreferredName(event.target.value)}
      />
      <AuthField id="profile-phone" label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
      <AuthField
        id="profile-timezone"
        label="Time zone"
        value={timezone}
        onChange={(event) => setTimezone(event.target.value)}
      />
      <AuthButton>Save profile</AuthButton>
    </form>
  );
}

function SettingsSection({
  profile,
  onSave,
  report,
}: {
  profile: ProfileView;
  onSave?: ProfileActions["onSaveSettings"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  const [reducedMotion, setReducedMotion] = useState(profile.reducedMotion);
  const [largerText, setLargerText] = useState(profile.largerText);
  const [timezone, setTimezone] = useState(profile.timezone ?? "");

  async function submit(event: FormEvent) {
    event.preventDefault();
    await report(onSave?.({ reducedMotion, largerText, timezone }));
  }

  return (
    <form className="flex flex-col gap-4" method="post" onSubmit={submit}>
      <p className="text-fu-body">Settings stay usable from the keyboard. Reduced motion shows the finished state.</p>
      <label className="flex items-center gap-2 text-fu-ink">
        <input
          type="checkbox"
          checked={reducedMotion}
          onChange={(event) => setReducedMotion(event.target.checked)}
        />
        Reduce motion
      </label>
      <label className="flex items-center gap-2 text-fu-ink">
        <input type="checkbox" checked={largerText} onChange={(event) => setLargerText(event.target.checked)} />
        Use larger text
      </label>
      <AuthField
        id="settings-timezone"
        label="Time zone"
        value={timezone}
        onChange={(event) => setTimezone(event.target.value)}
      />
      <AuthButton>Save settings</AuthButton>
    </form>
  );
}

function PrivacySection({
  profile,
  onRevoke,
  onRequestDeletion,
  onCancelDeletion,
  report,
}: {
  profile: ProfileView;
  onRevoke?: ProfileActions["onRevokeConsent"];
  onRequestDeletion?: ProfileActions["onRequestDeletion"];
  onCancelDeletion?: ProfileActions["onCancelDeletion"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  const [reason, setReason] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
        <h3 className="flex items-center gap-2 font-medium text-fu-ink">
          <Icon name="lock" size={18} />
          Consent receipts
        </h3>
        {profile.receipts.length === 0 ? (
          <p className="mt-2 text-fu-body">No consent receipts are on file.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {profile.receipts.map((receipt) => (
              <li key={receipt.id} className="rounded-fu-md border border-fu-line p-3">
                <p className="font-medium text-fu-ink">{receipt.purpose}</p>
                <p>Recipient: {receipt.recipient}</p>
                <p>Status: {receipt.status === "granted" ? "Sharing granted" : "Future sharing revoked"}</p>
                <p>{receipt.retentionNote}</p>
                {receipt.status === "granted" ? (
                  <AuthButton type="button" onClick={() => void report(onRevoke?.(receipt.id))}>
                    Revoke future sharing
                  </AuthButton>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
        <h3 className="font-medium text-fu-ink">Deletion request</h3>
        <p className="mt-2 text-fu-body">A deletion request is recorded. It does not erase records immediately.</p>
        <ul className="mt-2 flex flex-col gap-1 text-fu-body">
          {(profile.deletion?.retentionExceptions ?? RETENTION).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {profile.deletion?.status === "pending" ? (
          <div className="mt-3 flex flex-col gap-2">
            <p>A deletion request is pending.</p>
            <AuthButton type="button" onClick={() => void report(onCancelDeletion?.())}>
              Cancel deletion request
            </AuthButton>
          </div>
        ) : (
          <form
            className="mt-3 flex flex-col gap-3"
            method="post"
            onSubmit={(event) => {
              event.preventDefault();
              void report(onRequestDeletion?.(reason));
            }}
          >
            <AuthField
              id="deletion-reason"
              label="Reason, optional"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <AuthButton>Request deletion</AuthButton>
          </form>
        )}
      </section>
    </div>
  );
}

function TasksSection({
  profile,
  prefsOpen,
  setPrefsOpen,
  onAddTask,
  onSetTaskStatus,
  onSaveNotifications,
  report,
}: {
  profile: ProfileView;
  prefsOpen: boolean;
  setPrefsOpen: (open: boolean) => void;
  onAddTask?: ProfileActions["onAddTask"];
  onSetTaskStatus?: ProfileActions["onSetTaskStatus"];
  onSaveNotifications?: ProfileActions["onSaveNotifications"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [due, setDue] = useState("");
  const [prefs, setPrefs] = useState(profile.notifications);

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto" aria-hidden="true">
        <QueueList />
      </div>
      {profile.tasks.length === 0 ? (
        <StatusPanel state="empty" title="No tasks yet">
          Tasks appear here when they are added. A repeated title does not create a second task.
        </StatusPanel>
      ) : (
        <ul className="flex flex-col gap-3">
          {profile.tasks.map((task) => (
            <li key={task.id} className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <p className="font-medium text-fu-ink">{task.title}</p>
              <p className="text-fu-body">{task.detail || "No detail"}</p>
              <p>{formatDue(task.dueAt)}</p>
              <p>Status: {task.status}</p>
              {profile.notifications.inAppTasks ? null : <p>In-app task notices are off.</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {task.status !== "done" ? (
                  <AuthButton type="button" onClick={() => void report(onSetTaskStatus?.(task.id, "done"))}>
                    Mark done
                  </AuthButton>
                ) : null}
                {task.status !== "dismissed" ? (
                  <AuthButton type="button" onClick={() => void report(onSetTaskStatus?.(task.id, "dismissed"))}>
                    Dismiss task
                  </AuthButton>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        className="flex flex-col gap-3"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          const dueAt = due ? Date.parse(`${due}T12:00:00-08:00`) : null;
          void report(onAddTask?.({ title, detail, dueAt: Number.isNaN(dueAt) ? null : dueAt }));
        }}
      >
        <AuthField id="task-title" label="Task title" value={title} onChange={(event) => setTitle(event.target.value)} required />
        <AuthField id="task-detail" label="Detail" value={detail} onChange={(event) => setDetail(event.target.value)} />
        <AuthField id="task-due" label="Due date" type="date" value={due} onChange={(event) => setDue(event.target.value)} />
        <AuthButton>Add task</AuthButton>
      </form>

      <AuthButton type="button" onClick={() => setPrefsOpen(!prefsOpen)}>
        {prefsOpen ? "Hide notification preferences" : "Notification preferences"}
      </AuthButton>
      {prefsOpen ? (
        <div className="flex flex-col gap-3">
          <div className="max-w-full overflow-x-auto" aria-hidden="true">
            <NotificationPreferencesDrawer />
          </div>
          <form
            className="flex flex-col gap-2"
            method="post"
            onSubmit={(event) => {
              event.preventDefault();
              void report(onSaveNotifications?.(prefs));
            }}
          >
            {(
              [
                ["inAppTasks", "In-app task notices"],
                ["inAppDeadlines", "In-app deadline notices"],
                ["inAppPolicyChanges", "In-app policy change notices"],
                ["emailTasks", "Email task notices"],
                ["emailDeadlines", "Email deadline notices"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-fu-ink">
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(event) => setPrefs({ ...prefs, [key]: event.target.checked })}
                />
                {label}
              </label>
            ))}
            <p className="text-fu-body">Email delivery stays off. Preferences are stored and no message is sent.</p>
            <AuthButton>Save notification preferences</AuthButton>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function ProgramsSection({
  profile,
  onSaveProgram,
  onUnsaveProgram,
  report,
}: {
  profile: ProfileView;
  onSaveProgram?: ProfileActions["onSaveProgram"];
  onUnsaveProgram?: ProfileActions["onUnsaveProgram"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  const saved = new Set(profile.savedPrograms.map((program) => program.slug));
  return (
    <div className="flex flex-col gap-4">
      {profile.savedPrograms.length === 0 ? (
        <StatusPanel state="empty" title="No saved programs">
          Save a program to track it here. Advisory statuses appear when a stored result exists.
        </StatusPanel>
      ) : (
        <ul className="flex flex-col gap-3">
          {profile.savedPrograms.map((program) => (
            <li key={program.slug} className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
              <p className="font-medium text-fu-ink">{program.name}</p>
              <p>
                {program.institutionName}, {program.track}
              </p>
              <p>Cycle: {formatOptionalText(program.cycleLabel)}</p>
              <p>{publicationLabel(program.publication)}</p>
              <p>Advising readiness: {formatFigure(program.advisingReadiness)}</p>
              <p>Advisory status only. This is not an admission decision.</p>
              <AuthButton type="button" onClick={() => void report(onUnsaveProgram?.(program.slug))}>
                Remove saved program
              </AuthButton>
            </li>
          ))}
        </ul>
      )}
      <section>
        <h3 className="font-medium text-fu-ink">Programs available to save</h3>
        {profile.catalog.length === 0 ? (
          <p className="mt-2 text-fu-body">No published programs are available to save yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {profile.catalog.map((program) => (
              <li key={program.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-fu-md border border-fu-line p-3">
                <span>
                  {program.name}, {program.institutionName}
                </span>
                {saved.has(program.slug) ? (
                  <span>Saved</span>
                ) : (
                  <AuthButton type="button" onClick={() => void report(onSaveProgram?.(program.slug))}>
                    Save program
                  </AuthButton>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReadinessSection({ profile }: { profile: ProfileView }) {
  if (profile.savedPrograms.length === 0) {
    return (
      <StatusPanel state="empty" title="No readiness to show">
        Save a program to see stored readiness. Missing figures stay unknown.
      </StatusPanel>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-fu-body">
        Advising readiness, admission eligibility, and selection are separate. Selection is decided by the program.
        This profile does not estimate admission odds.
      </p>
      {profile.savedPrograms.map((program) => (
        <article key={program.slug} className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
          <h3 className="font-medium text-fu-ink">{program.name}</h3>
          <p>Cycle: {formatOptionalText(program.cycleLabel)}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <FieldInput label="Advising readiness" value={formatFigure(program.advisingReadiness)} />
            <FieldInput label="Admission eligibility" value={eligibilityLabel(program.admissionEligibility)} />
            <FieldInput
              label="Selection"
              value={program.selectionNote ?? "Selection result unknown"}
            />
          </div>
          <p className="mt-3">Advisory points: {formatFigure(program.points)}</p>
          <p>Unknown evidence is not awarded.</p>
          {program.criteria.length === 0 ? (
            <p className="mt-2">No point criteria are stored for this cycle.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {program.criteria.map((criterion) => (
                <li key={criterion.key}>
                  {criterion.label}: {formatFigure(criterion.points)}. {criterion.reason}
                </li>
              ))}
            </ul>
          )}
          <h4 className="mt-4 font-medium text-fu-ink">Requirements</h4>
          {program.requirements.length === 0 ? (
            <p className="mt-2">No requirement results are stored. Status stays unknown.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {program.requirements.map((requirement) => (
                <li key={requirement.key}>
                  <span className="font-medium text-fu-ink">{requirement.label}</span>
                  {": "}
                  {requirementStatusLabel(requirement.status)}. {requirement.reason}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  );
}

function CoursesSection({
  profile,
  onCorrect,
  report,
}: {
  profile: ProfileView;
  onCorrect?: ProfileActions["onCorrectCourse"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  if (profile.courses.length === 0) {
    return (
      <StatusPanel state="empty" title="No courses on this profile">
        Courses appear after they are added to the student record. Corrections keep their history.
      </StatusPanel>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {profile.courses.map((course) => (
        <CourseCorrection key={course.id} course={course} onCorrect={onCorrect} report={report} />
      ))}
      <section>
        <h3 className="font-medium text-fu-ink">Correction history</h3>
        {profile.corrections.length === 0 ? (
          <p className="mt-2 text-fu-body">No corrections are recorded.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {profile.corrections.map((correction) => (
              <li key={correction.id} className="rounded-fu-md border border-fu-line p-3">
                {correction.field}: {correction.previousValue || "Unknown"} to {correction.nextValue || "Unknown"}.{" "}
                {correction.reason}. {correction.applied ? "Applied to the student record." : "Held for staff review."}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CourseCorrection({
  course,
  onCorrect,
  report,
}: {
  course: ProfileView["courses"][number];
  onCorrect?: ProfileActions["onCorrectCourse"];
  report: (result: Promise<string | null> | undefined) => Promise<void>;
}) {
  const [field, setField] = useState("grade");
  const [nextValue, setNextValue] = useState("");
  const [reason, setReason] = useState("");

  return (
    <article className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
      <p className="font-medium text-fu-ink">
        {course.code} {course.title}
      </p>
      <p>{course.institutionName}</p>
      <p>Units: {formatFigure(course.units)}</p>
      <p>Grade: {formatOptionalText(course.grade)}</p>
      <p>Term: {formatOptionalText(course.term)}</p>
      <p>{provenanceLabel(course.provenance)}</p>
      {course.correctionPending ? <p>A correction is waiting for staff review. The verified value is unchanged.</p> : null}
      <form
        className="mt-3 flex flex-col gap-2"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void report(onCorrect?.({ courseId: course.id, field, nextValue, reason }));
        }}
      >
        <label htmlFor={`correct-field-${course.id}`} className="flex flex-col gap-1.5 font-medium text-fu-ink">
          Field to correct
          <select
            id={`correct-field-${course.id}`}
            className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 font-normal text-fu-ink"
            value={field}
            onChange={(event) => setField(event.target.value)}
          >
            <option value="institutionName">Institution</option>
            <option value="code">Course code</option>
            <option value="title">Title</option>
            <option value="units">Units</option>
            <option value="grade">Grade</option>
            <option value="term">Term</option>
          </select>
        </label>
        <AuthField
          id={`correct-value-${course.id}`}
          label="Corrected value"
          value={nextValue}
          onChange={(event) => setNextValue(event.target.value)}
        />
        <AuthField
          id={`correct-reason-${course.id}`}
          label="Reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
        />
        <AuthButton>Submit correction</AuthButton>
      </form>
    </article>
  );
}
