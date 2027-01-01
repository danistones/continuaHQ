import { arrivalCopy, arrivalSteps, exitMs, visibleTimer } from "./arrival.mjs";
import { portraits } from "./cast/index.js";

const last = arrivalSteps.length - 1;

export function createArrival({ React, Icon, Button, Brand, arrivalFacts }) {
  const { useRef, useState, useLayoutEffect, useEffect, useMemo, useId } =
    React;

  function Sticker({ portrait, shown }) {
    const { id, src, viewBox, edge } = portrait;
    const clip = useId();
    const [, , width, height] = viewBox.split(" ");
    const [failed, setFailed] = useState(false);
    return (
      <span
        className={"arrival-sticker position-" + id}
        data-shown={shown}
        style={{ aspectRatio: width + " / " + height }}
      >
        <span className="arrival-paper">
          {failed ? (
            <Shape kind="flower" />
          ) : (
            <svg viewBox={viewBox} className="arrival-photo">
              <defs>
                <clipPath id={clip}>
                  <path d={edge} clipRule="evenodd" />
                </clipPath>
              </defs>
              <path
                d={edge}
                stroke="white"
                strokeWidth="58"
                fill="white"
                fillRule="evenodd"
                strokeLinejoin="round"
              />
              <image
                width="896"
                height="1344"
                href={src}
                clipPath={"url(#" + clip + ")"}
                onError={() => setFailed(true)}
              />
            </svg>
          )}
        </span>
      </span>
    );
  }

  function Shape({ kind }) {
    const petals = kind === "flower" ? 5 : 9;
    return (
      <svg viewBox="0 0 100 100" fill="currentColor">
        {kind === "heart" ? (
          <path d="M50 91C20 70 4 55 4 34C4 7 34 1 50 22C66 1 96 7 96 34C96 55 80 70 50 91Z" />
        ) : kind === "cross" ? (
          <>
            <rect x="33" y="3" width="34" height="94" rx="10" />
            <rect y="33" x="3" height="34" width="94" rx="10" />
          </>
        ) : kind === "burst" ? (
          Array.from({ length: 6 }, (_, i) => (
            <rect
              key={i}
              x="44"
              y="1"
              width="12"
              height="98"
              rx="6"
              transform={"rotate(" + i * 30 + " 50 50)"}
            />
          ))
        ) : (
          Array.from({ length: petals }, (_, i) => (
            <circle
              key={i}
              cx="50"
              cy={petals === 5 ? 22 : 16}
              r={petals === 5 ? 22 : 16}
              transform={"rotate(" + (i * 360) / petals + " 50 50)"}
            />
          )).concat(<circle key="core" cx="50" cy="50" r="27" />)
        )}
      </svg>
    );
  }

  function Artwork({ beat }) {
    return (
      <div className="arrival-art" aria-hidden="true">
        {[
          "flower",
          "cross",
          "burst",
          "heart",
          "scallop",
          "burst",
          "cross",
          "flower",
          "scallop",
          "burst",
        ].map((kind, i) => (
          <span key={i} className={"arrival-shape shape-" + i}>
            <Shape kind={kind} />
          </span>
        ))}
        {portraits.map((portrait, i) => (
          <Sticker
            key={portrait.id}
            portrait={portrait}
            shown={i < (beat + 1) * 2}
          />
        ))}
      </div>
    );
  }

  function Welcome({ profile, ready, onLeave, leaving, replay }) {
    const motion = useMemo(
      () => window.matchMedia("(prefers-reduced-motion: reduce)"),
      [],
    );
    const [index, setIndex] = useState(() => (motion.matches ? last : 0));
    const [hidden, setHidden] = useState(document.hidden);
    const container = useRef(null);
    const stage = arrivalSteps[index];
    const complete = ready && index === last;
    const phase = ready ? stage.id : "saving";
    const copy = useMemo(
      () =>
        ready
          ? arrivalCopy(arrivalFacts(profile))
          : {
              saving: [
                "Saving your profile",
                "Keep this page open while we finish.",
              ],
            },
      [ready, profile],
    );

    useLayoutEffect(() => {
      container.current.focus({ preventScroll: true });
      function update() {
        if (motion.matches) setIndex(last);
      }
      function pause() {
        setHidden(document.hidden);
      }
      document.addEventListener("visibilitychange", pause);
      motion.addEventListener("change", update);
      return () => {
        document.removeEventListener("visibilitychange", pause);
        motion.removeEventListener("change", update);
      };
    }, [motion]);

    useEffect(() => {
      if (!ready || leaving || !stage.ms) return;
      return visibleTimer(stage.ms, () =>
        setIndex((value) => Math.min(value + 1, last)),
      );
    }, [stage, ready, leaving]);

    function keyDown(event) {
      if (event.key === "Tab") {
        event.preventDefault();
        const buttons = [...container.current.querySelectorAll("button")];
        const active = buttons.indexOf(document.activeElement);
        if (!buttons.length) return;
        const next =
          active < 0
            ? 0
            : (active + (event.shiftKey ? -1 : 1)) % buttons.length;
        buttons.at(next)?.focus();
      }
      if (event.key === "Escape" && ready && !leaving) {
        event.preventDefault();
        onLeave();
      }
    }

    return (
      <div
        className="arrival"
        data-system="auton"
        data-phase={phase}
        data-leaving={leaving}
        data-paused={hidden}
        ref={container}
        tabIndex={-1}
        onKeyDown={keyDown}
        role="dialog"
        aria-modal="true"
        aria-label={complete ? "Onboarding complete" : "Finishing onboarding"}
      >
        <div className="arrival-stage">
          <div className="arrival-brand continua-wordmark" aria-hidden="true">
            <Brand size={26} />
            Continua
          </div>
          <Artwork beat={ready ? index : -1} />
          <div className="arrival-scene">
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
            <div className="arrival-action">
              {ready && (
                <Button
                  type="button"
                  onClick={onLeave}
                  variant={complete ? "primary" : "ghost"}
                  size={complete ? "lg" : "sm"}
                  trailing={
                    <Icon name="chevron-right" size={complete ? 18 : 15} />
                  }
                >
                  {complete ? "Open student portal" : "Skip intro"}
                </Button>
              )}
            </div>
          </div>
          {complete && replay && (
            <Button
              type="button"
              className="arrival-replay"
              variant="ghost"
              size="sm"
              leading={<Icon name="reload" size={16} />}
              onClick={replay}
            >
              Replay
            </Button>
          )}
        </div>
      </div>
    );
  }

  // Mount the actual portal while the summary is visible so lazy imports and
  // subscriptions start immediately. Keep underlying actions out of tab order.
  return function StudentShell({ route, profile, portal, children, ...props }) {
    const { visible, ready } = route.arrival;
    // Start fetching during Review, before the student chooses Finish.
    const preload = route.step === "review" && !visible;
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
        {preload &&
          portraits.map(({ src }) => (
            <link key={src} rel="preload" as="image" href={src} />
          ))}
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
            replay={route.replay}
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
