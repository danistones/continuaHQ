import { applicationDates } from "../src/onboarding/window";
import { useState, useEffect } from "react";
import type { FunctionReturnType } from "convex/server";
import { api } from "../convex/_generated/api";
import { publicGuides } from "./useGuide";
import { BrandMark } from "../src/BrandMark";
import { Badge, Panel, Skeleton } from "../src/ui";
import "./review.css";

export function BridgeGuide() {
  const [data, show] = useState<FunctionReturnType<typeof api.guides.bridge>>();
  useEffect(() => {
    document.title = "LBCC LVN to RN · Continua";
    const off = publicGuides().onUpdate(api.guides.bridge, {}, show, () =>
      show(null),
    );
    return () => {
      off();
    };
  }, []);
  if (data === undefined)
    return (
      <main className="wrap" role="status">
        Loading program requirements…
        <Skeleton />
      </main>
    );
  if (!data)
    return (
      <main className="wrap">
        <Panel title="Program unavailable">
          The published requirements could not be loaded. Please try again
          later.
        </Panel>
      </main>
    );
  return (
    <main className="mx-auto max-w-4xl px-5 py-9">
      <BrandMark size={32} />
      <header className="my-8">
        <p className="mb-2 text-sm text-fu-muted">
          Long Beach City College · Nursing
        </p>
        <h1 className="mb-3 text-3xl font-semibold tracking-tight">
          {data.name}
        </h1>
        {data.window && <p>{applicationDates(data.window)}</p>}
      </header>
      {(["application", "afterOffer"] as const).map((due) => {
        const items = data.requirements.filter((r) => r.due === due);
        return (
          !!items.length && (
            <Panel
              key={due}
              title={
                due === "application"
                  ? "Application requirements"
                  : "After an offer"
              }
            >
              <ul className="divide-y divide-fu-line">
                {items.map((r) => (
                  <li key={r.title} className="py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong>{r.title}</strong>
                      {r.conditional && <Badge>If applicable</Badge>}
                    </div>
                    <p className="mt-1 text-sm font-medium text-fu-accent-text">
                      {[
                        r.courses,
                        r.minimum != null ? "Minimum " + r.minimum : "",
                        r.grade === "Pass"
                          ? "Passing grade"
                          : r.grade
                            ? "Grade " + r.grade + " or higher"
                            : "",
                        r.years ? "Within " + r.years + " years" : "",
                        r.inPersonLab ? "In-person lab" : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-1 text-sm text-fu-body">{r.evidence}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )
        );
      })}
      {!!data.criteria.length && (
        <Panel title="Selection criteria">
          {data.criteria.map((c) => (
            <div key={c.title} className="py-3">
              <strong>
                {c.title} · {c.maximum} points possible
              </strong>
              <p>{c.proof}</p>
              {c.bands.map((b) => (
                <p key={b.label}>
                  {b.label} · {b.points} pts
                </p>
              ))}
            </div>
          ))}
        </Panel>
      )}
      <footer className="mt-6 flex flex-wrap gap-4 text-sm">
        <a className="underline" href={data.source}>
          LBCC application instructions
        </a>
        <a className="underline" href="/programs/lbcc/adn/">
          View Generic ADN
        </a>
      </footer>
    </main>
  );
}
