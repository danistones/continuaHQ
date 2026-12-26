import { useState } from "react";
import { Button, Icon, Tabs, type IconName } from "../src/ui";
import { BrandMark } from "../src/BrandMark";
import { ofKind, type Path } from "./model.ts";
import { cost, dossier, useDossier, first, range, Attention } from "./content";
import { Highlights, CourseTable } from "./Prerequisites";
import { Selection, type Answers } from "./Selection";
import { Application, useDraft } from "./Application";
import { Details } from "./Details";
import "./review.css";
import "./comparison.css";
import { Articulation } from "./Articulation.tsx";
import "./courseCheck.css";
import { Notes } from "./Notes";
import { useCatalog } from "./catalogData";
function today(zone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
function Metric({
  icon,
  label,
  value,
  note,
}: {
  icon: IconName;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="metric">
      <div>
        <Icon name={icon} size={16} />
        {label}
      </div>
      <strong>{value}</strong>
      <p>{note}</p>
    </div>
  );
}
function Overview({ path }: { path: Path }) {
  const method = first(path, "selection"),
    budget = first(path, "cost"),
    exam = first(path, "outcome");
  const window = first(path, "window")?.value;
  const now = today(path.zone);
  return (
    <div className="metrics">
      <Metric
        icon="CalendarCheckBulk"
        label="Application window"
        value={range(path)}
        note={
          window
            ? path.cohort +
              " · " +
              (now < window.opensOn
                ? "Upcoming"
                : now > window.closesOn
                  ? "Past"
                  : "Check portal for status")
            : "Awaiting published dates"
        }
      />
      <Metric
        icon="chart-capsule"
        label="Selection"
        value={method?.title ?? "Pending"}
        note={
          method?.value.maxPoints
            ? method.value.maxPoints +
              " points · " +
              ofKind(path, "factor").length +
              " criteria"
            : "See pathway guidance"
        }
      />
      {exam && (
        <Metric
          icon="BookBulk"
          label={exam.title}
          value={exam.value.percent + "%"}
          note={
            exam.value.period +
            " · " +
            exam.value.sample +
            " first-time testers"
          }
        />
      )}
      {budget && (
        <Metric
          icon="wallet"
          label="Estimated total cost"
          value={cost(budget.value)}
          note="Program estimate"
        />
      )}
    </div>
  );
}
export function ProgramPage({
  path,
  actions,
  review,
  comparison,
  preview = false,
  initialTab,
  onCompare,
}: {
  path: Path;
  preview?: boolean;
  initialTab?: string;
  onCompare?: () => void;
  actions: React.ReactNode;
  review?: React.ReactNode;
  comparison: React.ReactNode;
}) {
  const { program, sources } = useDossier();
  const catalog = useCatalog();
  const draft = useDraft(path, preview);
  const [tab, setTab] = useState(
      initialTab ?? (dossier.recordDocs ? "comparison" : "courses"),
    ),
    [answers, set] = useState<Answers>({});
  function go(t: string) {
    if (t === "comparison" && onCompare) return onCompare();
    setTab(t);
    requestAnimationFrame(() => {
      const btn = document.querySelector<HTMLElement>(
        "[role=tab][aria-selected=true]",
      );
      btn?.focus({ preventScroll: true });
      btn?.scrollIntoView({ block: "nearest" });
    });
  }
  const sections = [
    {
      label: "Prerequisites",
      value: "courses",
      content: (
        <div className="columns">
          <CourseTable path={path} />
          <Highlights path={path} go={go} />
        </div>
      ),
    },
    {
      label: "Selection",
      value: "selection",
      content: <Selection path={path} answers={answers} set={set} />,
    },
    {
      label: "Application",
      value: "application",
      content: (
        <Application go={go} draft={draft} now={today(path.zone)} path={path} />
      ),
    },
    {
      label: "Comparison",
      value: "comparison",
      content: comparison,
    },
    { label: "Details", value: "details", content: <Details path={path} /> },
    ...(catalog.guidance || path.code === "adn"
      ? [
          {
            label: "Articulation",
            value: "articulation",
            content: <Articulation path={path} />,
          },
          { label: "Notes", value: "notes", content: <Notes path={path} /> },
        ]
      : []),
  ];
  const date = sources.find((s) => s.capturedAt)?.capturedAt;
  return (
    <div className={preview ? "shell" : "shell studentGuide"}>
      <header>
        <div className="wrap between">
          <div className="brand">
            <BrandMark size={29} />
            Continua <span>Program explorer</span>
          </div>
          {actions}
        </div>
      </header>
      <main className="wrap">
        <div className="intro between">
          <div className="identity">
            <div className="seal">
              <Icon name="BuildingBankBulk" size={32} />
            </div>
            <div>
              <h1>{program.school}</h1>
              <p>
                {program.program} · {path.name} · {program.location}
              </p>
            </div>
          </div>
          {!review && draft.added && (
            <Button
              variant="secondary"
              size="sm"
              leading={<Icon name="check" size={16} />}
              onClick={() => go("application")}
            >
              In my applications
            </Button>
          )}
        </div>
        {path.gaps.length > 0 && (
          <Attention>Pending review · {path.gaps.join(", ")}</Attention>
        )}
        {review ? (
          review
        ) : (
          <>
            <Overview path={path} />
            <Tabs
              ariaLabel="Program sections"
              items={sections}
              value={tab}
              onValueChange={go}
            />
          </>
        )}
        <footer>
          <span>
            Sources checked ·{" "}
            {date &&
              new Date(date).toLocaleDateString("en-US", {
                dateStyle: "medium",
                timeZone: path.zone,
              })}
          </span>
          <span>
            Planning guide · Confirm details with{" "}
            {catalog.guidance?.shortName ?? program.school}
          </span>
        </footer>
      </main>
    </div>
  );
}
