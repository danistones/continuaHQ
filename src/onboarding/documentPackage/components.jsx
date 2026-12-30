import { groupsFor } from "./package.mjs";
import { pageMarks } from "./highlights.ts";

export function scoreColor(percent) {
  const stops = [
    [0, 201, 54, 66],
    [25, 238, 99, 58],
    [45, 238, 159, 21],
    [61, 224, 181, 24],
    [72, 151, 177, 37],
    [80, 49, 175, 97],
    [90, 19, 158, 100],
    [100, 3, 119, 76],
  ];
  const p = Math.max(0, Math.min(100, percent));
  const i = stops.findIndex(([value]) => value >= p);
  if (i < 1) return "rgb(" + stops[0].slice(1).join(",") + ")";
  const a = stops[i - 1],
    b = stops[i],
    ratio = (p - a[0]) / (b[0] - a[0]);
  return (
    "rgb(" +
    a
      .slice(1)
      .map((v, j) => Math.round(v + (b[j + 1] - v) * ratio))
      .join(",") +
    ")"
  );
}
export function components({ React, Icon, Tooltip, Badge }) {
  const { useEffect, useRef, useState } = React;
  function Orbit({ score, program }) {
    const { documented, projected, maximum, partial } = score;
    const [now, set] = useState(() =>
      matchMedia("(prefers-reduced-motion:reduce)").matches
        ? [documented, projected]
        : [0, 0],
    );
    const current = useRef(now);
    useEffect(() => {
      const start = current.current,
        at = performance.now(),
        motion = matchMedia("(prefers-reduced-motion:reduce)");
      let frame;
      const animate = (time) => {
        const t = motion.matches
          ? 1
          : Math.min(1, Math.max(0, (time - at) / 540));
        const eased = 1 - (1 - t) ** 3;
        current.current = [documented, projected].map(
          (v, i) => start[i] + (v - start[i]) * eased,
        );
        set(current.current);
        if (t < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(frame);
    }, [documented, projected]);
    const pct = Math.min(100, (100 * now[0]) / maximum);
    const fmt = (n, end) => Number(n.toFixed(Number.isInteger(end) ? 0 : 2));
    const note = partial
      ? "Projection assumes A grades in remaining sciences. Final grades can change your points."
      : "";
    return (
      <div
        className="evidence-score"
        role="img"
        aria-label={
          program +
          " · " +
          documented +
          " of " +
          maximum +
          " points from files. " +
          projected +
          " projected. " +
          note
        }
        title={program + (note ? " · " + note : "")}
      >
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="16" />
          <circle
            cx="20"
            cy="20"
            r="16"
            pathLength="100"
            stroke={scoreColor(pct)}
            strokeDasharray="100"
            strokeDashoffset={100 - pct}
            strokeLinecap="round"
            opacity={pct > 0 ? 1 : 0}
          />
        </svg>
        <span>
          <strong>
            {fmt(now[0], documented)} / {maximum} pts
          </strong>
          <small>
            {fmt(now[1], projected)} projected{partial ? "*" : ""}
          </small>
        </span>
      </div>
    );
  }
  function Meter({ state }) {
    const bundle = state.bundle;
    return bundle?.score?.maximum ? (
      <Orbit
        key={bundle.plan.id}
        score={bundle.score}
        program={bundle.plan.college + " · " + bundle.plan.name}
      />
    ) : state.loading ? (
      <span className="evidence-calc">Calculating…</span>
    ) : null;
  }
  function PackageRows({ bundle, go, view }) {
    const groups = groupsFor(bundle);
    return (
      <div className="evidence-groups">
        {!bundle.criteriaKnown && (
          <p className="group-note">
            This program hasn’t published its requirements yet.
          </p>
        )}
        {groups.map(([group, items]) => (
          <section key={group} className="evidence-section">
            <h3>{group}</h3>
            <ul>
              {items.map((item, index) => {
                const file = bundle.files[item.source],
                  attention = ["Missing", "Needs attention"].includes(
                    item.status,
                  );
                const extras = file
                  ? bundle.files.filter(
                      (f) =>
                        f.row.target.fileKey &&
                        !file.row.target.fileKey &&
                        f.row.target.kind === file.row.target.kind &&
                        (f.row.target.kind === "teas" ||
                          (f.row.target.kind === "school"
                            ? f.row.collegeId === file.row.collegeId
                            : f.row.target.label === file.row.target.label)),
                    )
                  : [];
                return (
                  <li key={item.target + index}>
                    <div className="evidence-info">
                      <div>
                        <strong>{item.title}</strong>
                        {file &&
                          [
                            file,
                            ...([
                              "Science coursework",
                              "Other coursework",
                            ].includes(group)
                              ? []
                              : extras),
                          ].map((source, i) => (
                            <Tooltip
                              key={source.id}
                              content={
                                i ? "View document " + (i + 1) : "View document"
                              }
                            >
                              <button
                                className="evidence-eye"
                                type="button"
                                aria-label={
                                  "View document for " +
                                  item.title +
                                  (i ? ", file " + (i + 1) : "")
                                }
                                onClick={() =>
                                  view(
                                    source.row,
                                    i ? undefined : item.page,
                                    i ? undefined : item.search,
                                  )
                                }
                              >
                                <Icon name="Eye" size={16} />
                                {i > 0 && <small>{i + 1}</small>}
                              </button>
                            </Tooltip>
                          ))}
                      </div>
                      {item.caption && item.caption !== item.title && (
                        <span>{item.caption}</span>
                      )}
                    </div>
                    <Badge
                      tone={
                        item.displayStatus === "Grade matched"
                          ? "accent"
                          : (item.displayStatus ?? item.status) === "Satisfied"
                            ? "positive"
                            : attention
                              ? "warning"
                              : "neutral"
                      }
                    >
                      {item.displayStatus ?? item.status}
                    </Badge>
                    {item.target && (
                      <button
                        type="button"
                        className="evidence-edit"
                        aria-label={"Edit " + item.title}
                        onClick={() => go(item.target)}
                      >
                        Edit
                        <Icon name="chevron-right" size={14} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {bundle.scores.some((s) => s.needsBandReview) && (
          <p className="evidence-note">
            The college needs to confirm the science GPA point range.
          </p>
        )}
        {bundle.score?.partial && (
          <p className="evidence-note">
            * Projected points assume A grades in remaining sciences. Final
            grades can change your score.
          </p>
        )}
      </div>
    );
  }
  function CourseLayer({ pdf, index, active, marks, focus }) {
    const [state, update] = useState(null);
    const root = useRef(null),
      lastFocus = useRef();
    const token = JSON.stringify(marks);
    useEffect(() => {
      if (!active || !marks?.some((m) => m.course.page === index)) return;
      let cancelled = false;
      pdf
        .getPage(index)
        .then((page) => pageMarks(page, marks))
        .then((results) => {
          if (!cancelled) update({ token, results });
        })
        .catch(() => {
          if (!cancelled)
            update({
              token,
              results: marks
                .filter((m) => m.course.page === index)
                .map((pick) => ({ pick })),
            });
        });
      return () => {
        cancelled = true;
      };
    }, [pdf, index, active, token]);
    useEffect(() => {
      if (!focus) {
        lastFocus.current = undefined;
        return;
      }
      const mark = root.current?.querySelector('[data-focus="true"]');
      if (!mark || lastFocus.current === focus) return;
      const container = mark.closest(".pt-pages");
      if (container) {
        container.scrollTop +=
          mark.getBoundingClientRect().top -
          container.getBoundingClientRect().top -
          container.clientHeight * 0.38;
        lastFocus.current = focus;
      }
    }, [state, focus]);
    if (!state || token !== state.token) return null;
    const missing = state.results.filter((m) => !m.box);
    return (
      <div className="course-overlay" ref={root}>
        {state.results.map(
          ({ pick, box }) =>
            box && (
              <mark
                key={JSON.stringify([
                  pick.requirement,
                  pick.course.code,
                  pick.course.term,
                  pick.course.campus,
                ])}
                data-focus={focus === pick.course.code}
                aria-label={
                  "Selected science course · " +
                  pick.course.code +
                  " · " +
                  pick.course.term
                }
                title={
                  pick.requirement +
                  " · " +
                  pick.course.code +
                  " · " +
                  pick.course.term
                }
                style={{
                  left: box.left * 100 + "%",
                  top: box.top * 100 + "%",
                  width: box.width * 100 + "%",
                  height: box.height * 100 + "%",
                }}
              />
            ),
        )}
        {missing.length > 0 && (
          <span className="course-note">
            Check {missing.map((m) => m.pick.course.code).join(", ")} on this
            page. Row unclear.
          </span>
        )}
      </div>
    );
  }
  return { Meter, PackageRows, CourseLayer };
}
