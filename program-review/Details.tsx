import { Badge, Icon, Panel } from "../src/ui";
import { ofKind, type Path } from "./model.ts";
import { resourcesFor } from "./content";

const priority = [
  "portal",
  "equivalence-form",
  "worksheet",
  "schedule",
  "guide",
  "department",
  "outcomes",
];
const order = (key: string) =>
  priority.includes(key) ? priority.indexOf(key) : priority.length;
export function Details({ path }: { path: Path }) {
  const entries = ofKind(path, "detail");
  const facts = (type: string) =>
    entries
      .filter((e) => e.value.category === type)
      .map((e) => (
        <div className="docRow" key={e.key}>
          <b>{e.title}</b>
          <p>{e.value.text}</p>
        </div>
      ));
  return (
    <div className="columns detailsPage">
      <div className="stack">
        <Panel
          title="Program at a glance"
          action={<Badge tone="accent">{path.credential}</Badge>}
        >
          {facts("overview")}
        </Panel>
        <Panel title="Forms and resources">
          <div className="resourceList">
            {resourcesFor(path)
              .sort((a, b) => order(a.key) - order(b.key))
              .map(({ href: url, key: id, title, note, pdf }) => {
                return (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className={order(id) < 2 ? "priority" : ""}
                    key={id}
                  >
                    <span className="resourceIcon">
                      <Icon
                        name={
                          pdf
                            ? "FileTypePdfBulk"
                            : id === "schedule"
                              ? "CalendarCheckBulk"
                              : id === "portal"
                                ? "BuildingBankBulk"
                                : "BookBulk"
                        }
                        size={20}
                      />
                    </span>
                    <span>
                      <b>
                        {title}
                        {pdf ? " · PDF" : ""}
                      </b>
                      <small>{note}</small>
                    </span>
                    <Icon name="arrow-up-right" size={16} />
                  </a>
                );
              })}
          </div>
        </Panel>
      </div>
      <div className="stack">
        <Panel title="Who to contact">{facts("contact")}</Panel>
        <Panel title="Paths to a BSN">{facts("partner")}</Panel>
      </div>
    </div>
  );
}
