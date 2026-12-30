import { arrivalCopy, arrivalSteps, exitMs, visibleTimer } from "./arrival.mjs";

const last = arrivalSteps.length - 1;

export function createArrival({ React, Icon, Button, Brand, arrivalFacts }) {
  const { useRef, useState, useLayoutEffect, useEffect, useMemo } = React;
  function Artwork({ phase, tasks }) {
    return (
      <div className="arrival-art" aria-hidden="true">
        <div className="arrival-light" />
        <div className="arrival-orbit">
          <span />
          <span />
          <span />
        </div>
        {arrivalSteps.slice(0, last).map(({ id, icon }) => (
          <span key={id} className={"arrival-page arrival-" + id}>
            <span className="arrival-tile">
              <Icon
                name={
                  phase === "saving" && id === "profile" ? "ClockBulk" : icon
                }
                size={53}
              />
            </span>
            {id === "tasks" && (
              <span className="arrival-count">
                {tasks ? (
                  Math.min(tasks, 99) + (tasks > 99 ? "+" : "")
                ) : (
                  <Icon name="check" size={16} />
                )}
              </span>
            )}
          </span>
        ))}
        {phase === "welcome" && (
          <span className="arrival-seal">
            <Icon name="check" size={62} />
          </span>
        )}
      </div>
    );
  }

  function Welcome({ profile, ready, onLeave, leaving }) {
    const motion = useMemo(
      () => window.matchMedia("(prefers-reduced-motion: reduce)"),
      [],
    );
    const [reduce, setReduce] = useState(motion.matches);
    const [index, setIndex] = useState(0);
    const stage = arrivalSteps[reduce ? last : index];
    const phase = ready ? stage.id : "saving";
    const facts = useMemo(
      () => (ready ? arrivalFacts(profile) : null),
      [ready, profile],
    );
    const copy = facts
      ? arrivalCopy(facts)
      : {
          saving: [
            "Saving your profile",
            "Waiting for confirmation from Continua.",
          ],
        };
    const container = useRef(null);
    const leave = useRef(onLeave);
    useLayoutEffect(() => {
      leave.current = onLeave;
    });
    useLayoutEffect(() => {
      container.current.focus({ preventScroll: true });
      function update() {
        setReduce(motion.matches);
        if (motion.matches) setIndex(last);
      }
      motion.addEventListener("change", update);
      return () => motion.removeEventListener("change", update);
    }, [motion]);

    useEffect(() => {
      if (!ready || leaving) return;
      return visibleTimer(stage.ms, () => {
        if (stage.id === "welcome") leave.current();
        else setIndex((value) => value + 1);
      });
    }, [stage, ready, leaving]);

    function keyDown(e) {
      if (!ready || leaving) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onLeave();
      }
      if (e.key === "Tab") {
        e.preventDefault();
        container.current.querySelector("button")?.focus();
      }
    }

    return (
      <div
        className="student-setup arrival"
        data-system="auton"
        data-phase={phase}
        data-leaving={leaving}
        ref={container}
        tabIndex={-1}
        onKeyDown={keyDown}
        role="dialog"
        aria-modal="true"
        aria-label="Finishing onboarding"
      >
        <div
          className="arrival-brand continua-wordmark flex items-center gap-2 text-xl text-fu-ink"
          aria-hidden="true"
        >
          <Brand size={26} />
          Continua
        </div>
        <div className="arrival-scene">
          <Artwork phase={phase} tasks={facts?.tasks} />
          <div
            className="arrival-caption"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {Object.entries(copy).map(([id, [title, detail]]) => (
              <div key={id} aria-hidden={id !== phase}>
                <h1>{title}</h1>
                <p>{detail}</p>
              </div>
            ))}
          </div>
          <div className="arrival-track" aria-hidden="true">
            {arrivalSteps.map(({ id, ms }, i) => (
              <span
                key={id}
                style={{ "--read": ms + "ms" }}
                data-progress={
                  !ready
                    ? "wait"
                    : i < index
                      ? "past"
                      : i === index
                        ? "reading"
                        : "future"
                }
              />
            ))}
          </div>
          <div className="arrival-action">
            {ready && (
              <Button
                type="button"
                onClick={onLeave}
                variant="ghost"
                size="sm"
                trailing={<Icon name="chevron-right" size={15} />}
              >
                Open portal
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Mount the actual portal while the summary is visible so lazy imports and
  // subscriptions start immediately. Keep underlying actions out of tab order.
  return function StudentShell({ route, profile, portal, children, ...props }) {
    const { visible, ready } = route.arrival;
    const [closing, setClosing] = useState(false);
    const main = useRef(null);
    const wasVisible = useRef(false);
    const dismiss = useRef(route.dismiss);
    useLayoutEffect(() => {
      dismiss.current = route.dismiss;
    });
    useLayoutEffect(() => {
      if (wasVisible.current && !visible) {
        setClosing(false);
        const target = main.current?.querySelector(
          portal ? ".student-portal" : ".setup-next",
        );
        target?.focus({ preventScroll: true });
      }
      wasVisible.current = visible;
    }, [visible, portal]);
    useEffect(() => {
      if (!closing || !ready) return;
      const timer = setTimeout(
        () => dismiss.current(),
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : exitMs,
      );
      return () => clearTimeout(timer);
    }, [closing, ready]);
    return (
      <>
        <main
          {...props}
          ref={main}
          inert={visible}
          data-portal={portal || undefined}
          data-covered={visible && !closing ? "true" : undefined}
        >
          {children}
        </main>
        {visible && (
          <Welcome
            profile={profile}
            ready={ready}
            leaving={closing}
            onLeave={() => {
              if (ready) setClosing(true);
            }}
          />
        )}
      </>
    );
  };
}
