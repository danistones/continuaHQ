import { DetailsForm } from "../src/sessions/Student";
import { clearCheckIn } from "../src/sessions/checkInDraft";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "../src/app.css";
import "../src/staff/workspace.css";
import "../src/staff/staff.css";
import { ApplicantReview } from "../src/staff/ApplicantReview";
import { ProgramFeedback } from "../src/record/ProgramFeedback";
import { BrandMark } from "../src/BrandMark";
import { Button } from "../src/ui";
import "./profile-local.css";

async function call(path, body) {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Local-Profile": "1" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw Error("Refresh the local review.");
  return path === "pdf" ? response.arrayBuffer() : response.json();
}
function App() {
  const [state, update] = useState(),
    [failure, fail] = useState(false),
    [student, show] = useState(location.hash === "#student");
  useEffect(() => {
    const change = () => show(location.hash === "#student");
    addEventListener("hashchange", change);
    let active = true;
    const read = () =>
      call("read", {})
        .then((s) => {
          if (active) {
            update((prev) =>
              prev && prev.data.revision > s.data.revision ? prev : s,
            );
            fail(false);
          }
        })
        .catch(() => fail(true));
    read();
    const t = setInterval(() => {
      if (!document.hidden) read();
    }, 3400);
    return () => {
      active = false;
      clearInterval(t);
      removeEventListener("hashchange", change);
    };
  }, []);
  if (!state)
    return (
      <p>{failure ? "Start the local review server." : "Opening profile…"}</p>
    );
  const { data, feedback, pool } = state;
  const apply = async (path, body) => {
    update(
      await call(path, {
        ...body,
        version: data.version,
        revision: data.revision,
      }),
    );
  };
  return (
    <div className="sw-shell lab" data-system="auton" data-portal="staff">
      <header className="lab-bar">
        <div>
          <BrandMark size={28} />
          <b>Continua</b>
          <span>Long Beach City College</span>
        </div>
        <div>
          <small>Synthetic record</small>
          <Button
            variant={student ? "secondary" : "primary"}
            size="sm"
            onClick={() => (location.hash = "staff")}
          >
            Staff profile
          </Button>
          <Button
            variant={!student ? "secondary" : "primary"}
            size="sm"
            onClick={() => (location.hash = "student")}
          >
            Student view
          </Button>
        </div>
      </header>
      <main className="sw-page">
        {failure && (
          <p role="alert">
            Local server disconnected. Keep the preview running to save changes.
          </p>
        )}
        <section className="sw-title">
          <div>
            <p>
              {student ? "My record" : "Applicant pool   /   Student profile"}
            </p>
            <h1>{data.personal.name}</h1>
            <p>Generic ADN · {data.personal.continuaId}</p>
          </div>
          {!student && (
            <div>
              <p>Pool estimate</p>
              <strong>
                {pool?.documented ?? "—"} / {pool?.maximum ?? "—"}
              </strong>
            </div>
          )}
        </section>
        {student ? (
          <ProgramFeedback entries={feedback} />
        ) : (
          <ApplicantReview
            data={data}
            key={data.version}
            load={(i, purpose) =>
              call("pdf", { key: data.files[i].key, purpose })
            }
            save={(s) => apply("save", { selection: s })}
            determine={(input, revision) =>
              apply("determine", { input, revision })
            }
            write={(event, revision) => apply("event", { event, revision })}
          />
        )}
      </main>
    </div>
  );
}
function CheckInFixture() {
  const [done, setDone] = useState(false);
  const now = Date.now();
  const fields = {
    kind: "form",
    email: "sample@example.test",
    firstName: "",
    lastName: "",
    phone: "",
    completed: false,
    revision: 1,
    programId: "one",
    options: ["one", "two"].map((id) => ({
      id,
      name: "Path " + id,
      cohorts: [{ id: "cohort-" + id, name: "Term " + id }],
    })),
  };
  return done ? (
    <p>Check-in saved</p>
  ) : (
    <DetailsForm
      draftKey="fixture"
      data={fields}
      session={{
        startsAt: now,
        endsAt: now + 3600000,
        openedAt: location.search === "?qr=open" ? now - 1000 : undefined,
        school: "Sample college",
      }}
      submit={async (a) => {
        if (
          a.interestProgramId !== "two" ||
          a.interestCohortId !== "cohort-two"
        )
          throw Error("Selection changed");
        clearCheckIn("fixture");
        setDone(true);
      }}
    />
  );
}
createRoot(document.getElementById("root")).render(
  location.search.startsWith("?qr=") ? <CheckInFixture /> : <App />,
);
