import { Badge, Panel } from "../src/ui";
import { useCatalog } from "./catalogData";
import { guidanceFor } from "./transfer";
import type { Path } from "./model";

export function Notes({ path }: { path: Path }) {
  const guide = guidanceFor(useCatalog());
  const groups = new Map<string, typeof guide.notes>();
  for (const item of guide.notes) {
    const items = groups.get(item.category) ?? [];
    items.push(item);
    groups.set(item.category, items);
  }
  const questions = path.entries
    .filter((e) => e.issue)
    .sort((a, b) => a.title.localeCompare(b.title));
  return (
    <div className="columns programNotes">
      <Panel
        title={guide.shortName + " program notes"}
        action={<Badge tone="accent">{path.name}</Badge>}
      >
        {[...groups].map(([category, items]) => (
          <section key={category} className="noteGroup">
            <h3>{category}</h3>
            {items
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((n) => (
                <div key={n.title} className="noteItem">
                  <div className="between">
                    <b>{n.title}</b>
                    <Badge
                      tone={n.status === "confirmed" ? "positive" : "warning"}
                    >
                      {n.status === "confirmed"
                        ? "College confirmed"
                        : "Pending confirmation"}
                    </Badge>
                  </div>
                  <p>{n.text}</p>
                </div>
              ))}
          </section>
        ))}
        {!groups.size && <p>No program notes yet.</p>}
      </Panel>
      {!!questions.length && (
        <Panel
          title="Questions for the college"
          action={<Badge>{questions.length}</Badge>}
        >
          {questions.map((q) => (
            <details key={q.key}>
              <summary>{q.title}</summary>
              <p>{q.issue}</p>
            </details>
          ))}
        </Panel>
      )}
    </div>
  );
}
