import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Badge, Button, Icon, Tabs } from "../src/ui";
import { dossier } from "./content";
import { Registry, Verification } from "./Verification";
import { Comparison } from "./Comparison";
import { DatabaseMap, MapPage } from "./DatabaseMap";
import { ProgramPage } from "./ProgramPage";
const { program } = dossier;
function App() {
  const [review, mode] = useState(false);
  const path =
    program.paths.find((p) => p.digest === dossier.log?.digest) ??
    program.paths[0];
  const [excluded, exclude] = useState<import("./record.ts").FileKind[]>([]);
  const [omitted, setOmitted] = useState(false);
  const [view, setView] = useState("sample");
  return (
    <ProgramPage
      preview
      path={path}
      actions={
        <div className="buttons">
          <Badge tone="neutral">
            {dossier.recordDocs ? "Private preview" : "Internal preview"}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            leading={<Icon size={16} name={review ? "Eye" : "FileSearch"} />}
            onClick={() => mode(!review)}
          >
            {review ? "Program page" : "Review data"}
          </Button>
        </div>
      }
      comparison={
        <Comparison
          path={path}
          omitted={omitted}
          setOmitted={setOmitted}
          excluded={excluded}
          exclude={exclude}
          view={view}
          setView={setView}
        />
      }
      review={
        review && (
          <div className="reviewTabs">
            <Tabs
              ariaLabel="Manage program"
              items={[
                {
                  label: "Confirm data",
                  value: "verify",
                  content: <Verification path={path} />,
                },
                {
                  label: "Sources",
                  value: "sources",
                  content: <Registry />,
                },
                {
                  label: "Database map",
                  value: "database",
                  content: <DatabaseMap />,
                },
              ]}
            />
          </div>
        )
      }
    />
  );
}
createRoot(document.getElementById("root")!).render(
  document.documentElement.dataset.view === "database" ? <MapPage /> : <App />,
);
