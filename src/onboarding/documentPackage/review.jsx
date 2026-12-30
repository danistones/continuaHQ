import { createArrival } from "./arrival.jsx";
import { arrivalState } from "./arrival.mjs";
import {
  sections,
  applicationPeriod,
  sectionContents,
  confirmedFor,
  signatures,
  comparisonRows,
  returnToReview,
  reviewSteps,
} from "./reviewModel.mjs";

const memory = new Map();
function saved(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? memory.get(key);
  } catch {
    return memory.get(key);
  }
}
function remember(key, values) {
  memory.set(key, values);
  try {
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    /* session only */
  }
}
function readEdit(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeEdit(key, value) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    /* React holds the route until reload */
  }
}
export function createReview({
  React,
  Icon,
  Button,
  Brand,
  arrivalFacts,
  Personal,
  Tasks,
  SchoolMark,
  Meter,
  schoolsFor,
  partnerFor,
  buildModel,
  usePackage,
}) {
  const { useState, useRef, useCallback, useMemo, useEffect, useLayoutEffect } =
    React;

  function useReviewRoute(account, step) {
    const key = "continua.edit-review." + account;
    const [visit, setVisit] = useState(null);
    const [hold, setHold] = useState();
    const [finish, setFinish] = useState();
    const edit = account && (visit?.key === key ? visit.step : readEdit(key));
    const personal = step === "review" && edit === "personal-information";
    const current = hold?.key === key ? hold.step : personal ? edit : step;
    const editing =
      !!edit && reviewSteps.includes(current) && !!step && step !== "home";
    function visitStep(value) {
      writeEdit(key, value);
      setVisit({ key, step: value });
    }
    useEffect(() => {
      if (account && step === "home") visitStep(null);
    }, [key, step]);
    return {
      step: current,
      editing,
      async open(to, save) {
        visitStep(to);
        try {
          // Personal edits may save in place. Document mutations require
          // the actual documents checkpoint, including after a reload.
          if (to !== "personal-information") await save();
        } catch (error) {
          visitStep(null);
          throw error;
        }
      },
      async resume(needPathway, advance) {
        setHold({ key, step: current });
        try {
          const target = await returnToReview(current, needPathway, advance);
          visitStep(target === "review" ? null : target);
        } finally {
          setHold(undefined);
        }
      },
      async finish(commit) {
        setFinish({ key, done: false });
        try {
          await commit();
          setFinish({ key, done: true });
        } catch (error) {
          setFinish(undefined);
          throw error;
        }
      },
      arrival: arrivalState(finish, key, step),
      dismiss: () => setFinish(undefined),
    };
  }

  function useReview(profile, account) {
    const model = useMemo(
      () => (profile ? buildModel(profile) : null),
      [profile],
    );
    const [reports, setReports] = useState({});
    const report = useCallback((id, value) => {
      setReports((old) => (old[id] === value ? old : { ...old, [id]: value }));
    }, []);
    const plans = model?.workflow.plans ?? [];
    const ready =
      !!model &&
      plans.every(
        (p) => reports[p.id]?.model === model && !reports[p.id].loading,
      );
    const results = ready ? plans.map((p) => reports[p.id].result) : [];
    const contents = model ? sectionContents(profile, plans, results) : null;
    // A slow guide may delay the score. The other confirmations remain usable.
    if (contents && !ready) contents[2] = null;
    const token = contents ? JSON.stringify([account, contents]) : null;
    const [record, set] = useState(null);
    const current = record?.token === token && token ? record : null;
    useEffect(() => {
      if (!token) return;
      let live = true;
      function load({ key, values }) {
        if (!live) return;
        const stored = key ? saved(key) : null;
        const marks = confirmedFor(stored, values);
        if (!ready) marks[2] = false;
        if (
          ready &&
          key &&
          Array.isArray(stored) &&
          stored.some((value, i) => value && !marks[i])
        )
          remember(
            key,
            values.map((v, i) => (marks[i] ? v : null)),
          );
        set({ token, key, values, marks });
      }
      const session = () => load({ key: null, values: contents });
      if (account && globalThis.crypto?.subtle)
        signatures(account, contents).then(load, session);
      else session();
      return () => {
        live = false;
      };
    }, [token]);
    const marks = current?.marks ?? sections.map(() => false);
    const count = marks.filter(Boolean).length;
    function confirm(index) {
      if (!current) return;
      const next = marks.map((v, i) => v || i === index);
      if (current.key) {
        const values = current.values.map((v, i) => (next[i] ? v : null));
        if (!ready) values[2] = saved(current.key)?.[2] ?? null;
        remember(current.key, values);
      }
      set({ ...current, marks: next });
    }
    return {
      plans,
      model,
      results,
      report,
      count,
      marks,
      confirm,
      ready: !!current,
      loaded: ready,
    };
  }

  // Use the Documents hook once per selected program. No separate Review
  // estimator, cached totals, or mutation to a student's awarded score.
  function ProgramSource({ profile, model, plan, report }) {
    const workflow = useMemo(
      () => ({ ...model.workflow, plans: [plan] }),
      [plan, model],
    );
    const state = usePackage(profile, profile.draft, model.checks, workflow);
    const [expired, expire] = useState(false);
    useEffect(() => {
      if (!state.loading) return;
      const timer = setTimeout(() => expire(true), 10000);
      return () => clearTimeout(timer);
    }, [state.loading]);
    const value = useMemo(
      () => ({
        model,
        loading: state.loading && !expired,
        result: {
          id: plan.id,
          plan,
          score: state.bundle?.score,
          scores: state.bundle?.scores ?? [],
        },
      }),
      [model, plan, state.bundle, state.loading, expired],
    );
    useLayoutEffect(() => report(plan.id, value), [plan.id, value, report]);
    return null;
  }

  function Program({ plan, schools, interests, result }) {
    const school = schools.find((s) => plan.id.startsWith(s.id + ":"));
    const partner = !result && partnerFor(plan.id, interests);
    const { term, dates } = applicationPeriod(plan);
    return (
      <div className="rv-program">
        {school ? (
          <SchoolMark school={school} />
        ) : (
          <Icon name="BuildingBankBulk" size={24} />
        )}
        <div className="rv-school">
          <strong>{school?.name || plan.college}</strong>
          <span>{[plan.name, term].filter(Boolean).join(" · ")}</span>
          {partner && (
            <span className="rv-partner">
              {[
                partner.route.endsWith("BSN")
                  ? partner.route
                  : partner.route + " BSN",
                partner.university,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </div>
        {!result && dates && (
          <div className="rv-dates">
            <small>Application window</small>
            {dates}
          </div>
        )}
        {result &&
          (result.score?.maximum ? (
            <Meter state={{ bundle: result }} />
          ) : (
            <small className="rv-none">
              {plan.method === "lottery"
                ? "Lottery selection"
                : plan.method === "gpa"
                  ? "GPA-based selection"
                  : "Estimate unavailable"}
            </small>
          ))}
      </div>
    );
  }
  function Comparison({ results }) {
    const [expanded, toggle] = useState(false);
    const rows = comparisonRows(results);
    if (!rows.length) return null;
    return (
      <div className="rv-compare">
        <button
          type="button"
          className="rv-toggle"
          aria-expanded={expanded}
          aria-controls="criterion-table"
          onClick={() => toggle(!expanded)}
        >
          Compare points by criterion <Icon name="chevron-down" size={16} />
        </button>
        <div
          id="criterion-table"
          className="rv-reveal"
          data-open={expanded}
          inert={!expanded}
        >
          <div>
            <div
              className="rv-table"
              role="region"
              aria-label="Program points"
              tabIndex={0}
            >
              <table>
                <thead>
                  {results.length > 1 && (
                    <tr>
                      <th />
                      <>
                        {results.map(({ plan, id }) => (
                          <th key={id} scope="colgroup" colSpan={3}>
                            {[plan.college, plan.name, plan.cohort]
                              .filter(Boolean)
                              .join(" · ")}
                          </th>
                        ))}
                      </>
                    </tr>
                  )}
                  <tr>
                    <th scope="col">Criterion</th>
                    {results.map(({ id }) => (
                      <React.Fragment key={id}>
                        <th scope="col">From files</th>
                        <th scope="col">Projected</th>
                        <th scope="col">Max</th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ key, title, byProgram }) => (
                    <tr key={key}>
                      <th scope="row">{title}</th>
                      {results.map(({ id }) => {
                        const item = byProgram.get(id);
                        return item ? (
                          <React.Fragment key={id}>
                            <td>{item.documented ?? "—"}</td>
                            <td>
                              {item.projected ?? "—"}
                              {item.partial ? "*" : ""}
                            </td>
                            <td>{item.maximum ?? "—"}</td>
                          </React.Fragment>
                        ) : (
                          <td colSpan={3} key={id}>
                            N/A
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">Total</th>
                    {results.map(({ score, id }) => (
                      <React.Fragment key={id}>
                        <td>{score?.documented ?? "—"}</td>
                        <td>{score?.projected ?? "—"}</td>
                        <td>{score?.maximum ?? "—"}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
            {(rows.some((row) =>
              Array.from(row.byProgram.values()).some(
                (v) => v.documented == null || v.projected == null,
              ),
            ) ||
              results.length > 1) && (
              <p className="rv-key">
                A dash means the points can’t be estimated yet.
                {results.length > 1
                  ? " N/A means the criterion doesn’t apply to that program."
                  : ""}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }
  function Estimates({ results, schools }) {
    const scoring = results.filter((r) => r.score?.maximum);
    return (
      <>
        <div className="rv-programs">
          {results.map((result) => (
            <Program
              key={result.id}
              result={result}
              plan={result.plan}
              schools={schools}
            />
          ))}
        </div>
        {scoring.length > 0 && (
          <>
            <p className="rv-note">
              Points from files are based on matched records. Projections
              include your selections. Each college confirms the final score.
            </p>
            {scoring.some((r) => r.score.partial) && (
              <p className="rv-note">
                * Your projection assumes A grades in your remaining science
                courses.
              </p>
            )}
            <Comparison results={scoring} />
          </>
        )}
        {!scoring.length &&
          results.some(
            (r) => !r.score && !["lottery", "gpa"].includes(r.plan.method),
          ) && (
            <p className="rv-note">
              You can finish onboarding without a points estimate. Check back
              when the program’s scoring guide is available.
            </p>
          )}
      </>
    );
  }
  function ReviewTasks({ review, open }) {
    const tasks = review.model.tasks;
    return tasks.length ? (
      <Tasks tasks={tasks} go={(target) => open("documents", target)} />
    ) : (
      <span className="rv-clear">
        <Icon name="check" size={15} /> No open tasks
      </span>
    );
  }

  function Review({ profile, open, review, blocked }) {
    const { plans, model, report, results, marks, count, ready, loaded } =
      review;
    const [expanded, expand] = useState();
    const current = expanded ?? marks.indexOf(false);
    const headers = useRef([]);
    const moveFocus = useRef(false);
    const schools = schoolsFor(profile.draft.schools);
    const allConfirmed = count === sections.length;
    const nextStep = allConfirmed
      ? "Finishing shares your record with the selected programs. You’ll apply separately."
      : "Check your details before you finish. You’ll apply to each program separately.";
    useLayoutEffect(() => {
      if (!moveFocus.current) return;
      moveFocus.current = false;
      const el =
        current < 0
          ? document.querySelector(".setup-next")
          : headers.current[current];
      el?.focus({ preventScroll: true });
      const panel = el?.closest(".setup-scroll");
      const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
      const timer = setTimeout(
        () => {
          if (!panel) {
            if (current < 0)
              headers.current[0]
                ?.closest(".setup-scroll")
                ?.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
            return;
          }
          const rect = el.getBoundingClientRect(),
            viewport = panel.getBoundingClientRect();
          const bottom = el.closest("section").getBoundingClientRect().bottom;
          if (bottom > viewport.bottom || rect.top < viewport.top)
            panel.scrollTo({
              top: Math.max(0, rect.top - viewport.top + panel.scrollTop - 15),
              behavior: reduce ? "instant" : "smooth",
            });
        },
        reduce ? 0 : 370,
      );
      return () => clearTimeout(timer);
    }, [current, count]);
    function confirm(index) {
      if (!ready) return;
      moveFocus.current = true;
      const next = marks.findIndex((checked, i) => !checked && index !== i);
      expand(next);
      review.confirm(index);
    }
    const edit = (to, label) => (
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => open(to)}
        aria-label={
          to === "personal-information" ? "Change personal information" : label
        }
      >
        {label}
      </Button>
    );
    const summaries = [
      [profile.draft.firstName, profile.draft.lastName].join(" "),
      plans.length === 1
        ? [plans[0].college, plans[0].name].join(" · ")
        : plans.length + " programs",
      results.length === 1 && results[0].score
        ? results[0].score.documented +
          " of " +
          results[0].score.maximum +
          " points from files"
        : "Program estimates",
    ];
    return (
      <div className="rv-review">
        {plans.map((plan) => (
          <ProgramSource
            key={plan.id}
            profile={profile}
            plan={plan}
            model={model}
            report={report}
          />
        ))}
        <p className="rv-intro" role="status">
          {nextStep}
        </p>
        {sections.map((label, i) => {
          const active = current === i;
          return (
            <section
              key={label}
              className="rv-section"
              data-confirmed={marks[i]}
              data-active={active}
            >
              <h2>
                <button
                  className="rv-head"
                  type="button"
                  ref={(el) => {
                    headers.current[i] = el;
                  }}
                  aria-expanded={active}
                  aria-controls={"rv-section-" + i}
                  onClick={() => expand(active ? -1 : i)}
                >
                  <span className="rv-symbol" aria-hidden="true">
                    {marks[i] ? (
                      <Icon name="check" size={17} />
                    ) : (
                      <Icon
                        name={
                          ["UserCheckBulk", "BuildingBankBulk", "BookBulk"][i]
                        }
                        size={19}
                      />
                    )}
                  </span>
                  <span className="rv-label">
                    {label}
                    {marks[i] && !active && <small>{summaries[i]}</small>}
                  </span>
                  {marks[i] && <span className="rv-done">Confirmed</span>}
                  <Icon name="chevron-down" size={17} />
                </button>
              </h2>
              <div
                className="rv-reveal"
                id={"rv-section-" + i}
                data-open={active}
                inert={!active}
              >
                <div>
                  <div className="rv-content">
                    {i === 0 && <Personal profile={profile} />}
                    {i === 1 && (
                      <div className="rv-programs">
                        {plans.map((plan) => (
                          <Program
                            key={plan.id}
                            plan={plan}
                            schools={schools}
                            interests={profile.draft.bsnInterests}
                          />
                        ))}
                      </div>
                    )}
                    {i === 2 &&
                      (ready && loaded ? (
                        <Estimates results={results} schools={schools} />
                      ) : (
                        <p role="status">Checking your program estimates…</p>
                      ))}
                    <div className="rv-actions">
                      {i === 0 ? (
                        edit("personal-information", "Change")
                      ) : i === 1 ? (
                        <>
                          {edit("colleges", "Edit colleges")}
                          {edit("pathways", "Edit pathways")}
                        </>
                      ) : (
                        edit("documents", "Edit documents")
                      )}
                      {!marks[i] && (
                        <Button
                          size="sm"
                          variant="accent"
                          type="button"
                          aria-label={"Confirm " + label}
                          onClick={() => confirm(i)}
                          disabled={!ready || (i === 2 && (blocked || !loaded))}
                        >
                          Confirm
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
        {blocked ? (
          <button
            type="button"
            className="rv-fix"
            onClick={() => open("documents")}
          >
            Review missing documents <Icon name="chevron-right" size={16} />
          </button>
        ) : (
          model.tasks.length > 0 && (
            <p className="rv-hint">
              <Icon name="FileBulk" size={17} />
              {model.tasks.length === 1
                ? "You can finish onboarding now. Complete the remaining task before you apply."
                : "You can finish onboarding now. Complete the remaining tasks before you apply."}
            </p>
          )
        )}
      </div>
    );
  }
  const StudentShell = createArrival({
    React,
    Icon,
    Button,
    Brand,
    arrivalFacts,
  });
  return { Review, ReviewTasks, useReview, useReviewRoute, StudentShell };
}
