import { useRef, useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { schools, selectedSchools, type School } from "../../convex/adnSchools";
import { Badge, Button, Icon, SearchField, Tile } from "../ui";
import { matchesSchool } from "./schoolSearch";
import "./schools.css";

type Props = {
  selected: string[];
  onChange: (ids: string[]) => void;
};

export function SchoolPicker({ selected, onChange }: Props) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLDivElement>(null);
  const chosen = selectedSchools(selected);
  return (
    <div ref={input} className="school-picker">
      <p className="school-intro">
        Choose from {schools.length} California schools with an ADN program.
        Adding a college shows its staff your name, Continua ID and progress.
        When you complete setup, staff in your selected pathways get read-only
        access to your record. Removing a college ends live sharing. Session
        attendance and signed applications stay on file.
      </p>
      <CollegeSearch
        items={schools}
        chosen={chosen}
        query={query}
        setQuery={setQuery}
        onSelect={(s) => onChange([...selected, s.id])}
      />
      <div role="status" className="sr-only" aria-atomic="true">
        {chosen.length} {chosen.length === 1 ? "school" : "schools"} selected
      </div>
      {chosen.length > 0 && (
        <section className="school-selections" aria-label="Selected schools">
          <h2>
            Selected schools <Badge tone="accent">{chosen.length}</Badge>
          </h2>
          {/* Ingot UI Spendix Queue list (3632222). Keep the tile, title and
              one action. Only schools with a published guide get a program link. */}
          <ul data-slot="queue-list" className="flex flex-col gap-2.5">
            {chosen.map((school) => (
              <li
                key={school.id}
                className="flex items-center gap-3 rounded-[10px] bg-fu-surface p-[15px] ring-1 ring-inset ring-fu-line"
              >
                <Tile icon="BuildingBankBulk" />
                <span className="min-w-0 flex-1 text-sm font-medium leading-[18px]">
                  {school.name}
                  <SchoolGuide school={school} />
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label={"Remove " + school.name}
                  onClick={() => {
                    onChange(selected.filter((id) => id !== school.id));
                    input.current
                      ?.querySelector("input")
                      ?.focus({ preventScroll: true });
                  }}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function SchoolGuide({ school }: { school: School }) {
  return (
    school.id === "long-beach-city-college" && (
      <>
        <a
          className="school-guide"
          href="/programs/lbcc/adn/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View LBCC Generic ADN program (opens in a new tab)"
        >
          View Generic ADN <Icon name="arrow-up-right" size={14} />
        </a>
        <a
          className="school-guide"
          href="/programs/lbcc/lvn-rn/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View LBCC LVN to RN program (opens in a new tab)"
        >
          View LVN to RN <Icon name="arrow-up-right" size={14} />
        </a>
      </>
    )
  );
}

export function CollegeSearch({
  items,
  chosen,
  query,
  setQuery,
  onSelect,
  remote = false,
  label = "Search schools",
}: {
  items?: School[];
  chosen: School[];
  query: string;
  setQuery: (s: string) => void;
  onSelect: (s: School) => void;
  remote?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const available = (items ?? []).filter(
    (s) =>
      !chosen.some(
        (c) => s.id === c.id || s.name.toLowerCase() === c.name.toLowerCase(),
      ),
  );
  return (
    <Combobox.Root<School>
      open={open}
      onOpenChange={setOpen}
      items={available}
      itemToStringLabel={(school) => school.name}
      filter={remote ? null : matchesSchool}
      openOnInputClick
      autoHighlight
      value={null}
      inputValue={query}
      onInputValueChange={(value, details) =>
        setQuery(details.reason === "item-press" ? "" : value)
      }
      onValueChange={(school) => {
        if (school && available.some((s) => s.id === school.id)) {
          setQuery("");
          onSelect(school);
        }
      }}
    >
      <Combobox.InputGroup
        className="school-search"
        onKeyDown={(event) => {
          if (event.key === "Tab") setOpen(false);
          // An unmatched search must never advance the onboarding form.
          if (event.target === input.current && event.key === "Enter")
            event.preventDefault();
        }}
      >
        <Combobox.Input
          ref={input}
          render={<SearchField shortcut="" placeholder={label} />}
          aria-label={label}
        />
        {query && (
          <Combobox.Clear keepMounted aria-label="Clear search">
            <Icon name="x" size={17} />
          </Combobox.Clear>
        )}
        <Combobox.Trigger
          aria-label={remote ? "Browse colleges" : "Browse schools"}
        >
          <Icon name="chevron-down" size={20} />
        </Combobox.Trigger>
      </Combobox.InputGroup>
      {/* Keep the anchored list nonmodal. The standard popup hides the form
            from assistive technology while its buttons are still tabbable. */}
      {open && (
        <Combobox.Portal>
          <Combobox.Positioner className="school-options" sideOffset={6}>
            <div className="school-popup">
              <Combobox.Empty className="school-empty">
                {!items
                  ? "Searching…"
                  : remote && !available.length
                    ? items.length
                      ? "Already on your list."
                      : "No match. Try the full college name or city."
                    : !available.length
                      ? "All schools are selected."
                      : chosen.some((school) => matchesSchool(school, query))
                        ? "Already on your list."
                        : "No matching schools. Try a different name."}
              </Combobox.Empty>
              <Combobox.List
                aria-label={
                  remote ? "College directory" : "California ADN schools"
                }
              >
                {(school: School) => (
                  <Combobox.Item key={school.id} value={school}>
                    {school.name}
                    <Icon name="plus" size={18} />
                  </Combobox.Item>
                )}
              </Combobox.List>
            </div>
          </Combobox.Positioner>
        </Combobox.Portal>
      )}
    </Combobox.Root>
  );
}
