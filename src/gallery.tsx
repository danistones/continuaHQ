import { useState } from "react";
import { SchoolPicker } from "./onboarding/SchoolPicker";
import { AccessPreview } from "./auth/AccessPreview";
import { iconNames } from "./ingot/icons";
import { seed, type Applicant, type Status } from "./data/model";
import { ApplicationChecklist, Sample } from "./student";
import { Queue, IntakeChart } from "./team";
import {
  Panel,
  State,
  Select,
  Switch,
  SegmentedControl,
  Input,
  SearchField,
  Button,
  Checkbox,
  Icon,
  IconButton,
  Dialog,
  Tabs,
  SidebarNav,
  EmptyState,
  Tooltip,
  DropdownMenu,
  PillMeter,
  Timeline,
  Dates,
  Retry,
  Skeleton,
  Activity,
  AvatarGroup,
  useUI,
  color,
  options,
  type IconName,
} from "./ui";
const db = seed(),
  r = db.records[0];
const kind = ["Ingot UI", "Adapted", "Composed", "Custom"];
const cases = ["Default", "Loading", "Empty", "Error"];
const components: [string, string[], number, string][] = [
  [
    "Application checklist",
    cases.concat("Complete"),
    2,
    "Checklist, PillMeter and Badge with linked admissions steps.",
  ],
  [
    "Review queue",
    cases,
    1,
    "DataTable with sorting, SearchField and Select filters.",
  ],
  [
    "Document preview",
    ["Transcript", "TEAS", "Loading", "Empty", "Error"],
    2,
    "Sample PDF content in a panel with Ingot Icons.",
  ],
  [
    "Status timeline",
    ["Draft", "Submitted", "Review", "Changes", "Admitted"],
    1,
    "Payout timeline adapted to admissions milestones.",
  ],
  [
    "Upcoming dates",
    cases,
    2,
    "Date tiles use Loopo tokens and the panel layout.",
  ],
  ["Activity list", cases, 2, "Application updates with Loopo icon tiles."],
  [
    "Donut chart",
    ["Default", "Filtered", "Empty", "Loading", "Error"],
    0,
    "Hover a segment or its legend to inspect the count.",
  ],
  [
    "Schools of interest",
    ["Empty", "Selected"],
    1,
    "Search California ADN schools, add schools to your list and remove them.",
  ],
  [
    "Student access",
    [
      "Sign in",
      "Sign up",
      "Sending",
      "Code",
      "Incorrect",
      "Expired",
      "Verified",
    ],
    2,
    "Try the email and verification screens with demo code 123456. Use fictional information. No email is sent.",
  ],
  [
    "Button",
    ["Primary", "Secondary", "Ghost", "Disabled", "Loading"],
    1,
    "Try a button to see its press transition and a toast.",
  ],
  [
    "Icon button",
    ["Default", "Indicator", "Disabled"],
    0,
    "The bell supports an unread indicator.",
  ],
  [
    "Icons",
    ["Small", "Medium", "Large"],
    0,
    "Choose any icon used here from the Loopo foundations and blocks.",
  ],
  [
    "Input",
    ["Default", "Filled", "Error", "Disabled"],
    1,
    "Enter a sample GPA to test validation.",
  ],
  [
    "Search field",
    ["Default", "Filled", "Disabled"],
    0,
    "Try filtering the fictional names.",
  ],
  [
    "Select",
    ["Default", "Selected", "Disabled"],
    1,
    "Choose a letter grade from the dropdown.",
  ],
  [
    "Checkbox",
    ["Default", "Checked", "Disabled"],
    1,
    "Toggle the selection with a click or Space.",
  ],
  [
    "Switch",
    ["Off", "On", "Disabled"],
    1,
    "Toggle the switch to test its thumb transition.",
  ],
  [
    "Segmented control",
    ["All", "Open", "Done"],
    0,
    "Change the active segment to test the sliding highlight.",
  ],
  [
    "Tabs",
    ["Documents", "History"],
    1,
    "Switch between panels with the keyboard or pointer.",
  ],
  [
    "Sidebar navigation",
    ["Overview", "Documents"],
    1,
    "Click either entry to change the active page here.",
  ],
  [
    "Dropdown menu",
    ["Default", "Disabled"],
    1,
    "Open the menu and choose a workspace.",
  ],
  [
    "Dialog",
    ["Default", "Confirmation"],
    1,
    "Open, dismiss or confirm the dialog. Escape closes it.",
  ],
  [
    "Tooltip",
    ["Above", "Below"],
    0,
    "Hover or focus the icon to display the tooltip.",
  ],
  [
    "Badge",
    ["Complete", "In progress", "Replace", "Submitted", "Not started"],
    1,
    "Test the status colors used in the checklist.",
  ],
  [
    "Avatar group",
    ["Single", "Group", "Overflow"],
    0,
    "Initials represent synthetic applicants.",
  ],
  [
    "Progress meter",
    ["Empty", "Partial", "Complete"],
    1,
    "Increment or reset the five application segments.",
  ],
  [
    "Toast",
    ["Saved", "Approved"],
    1,
    "Trigger the notification to see it dismiss automatically.",
  ],
  [
    "Loading skeleton",
    ["Single row", "Three rows", "Five rows"],
    3,
    "No dedicated Loopo skeleton was available. These placeholders use its color and radius tokens with a CSS pulse.",
  ],
  [
    "Empty state",
    ["Documents", "Search"],
    0,
    "Use the action to populate a sample result.",
  ],
  [
    "Error state",
    ["Request", "Validation"],
    2,
    "No full-page retry component was available in Loopo. The retry panel combines EmptyState and Button. Input provides native validation styling.",
  ],
];
function SchoolPreview({ mode }: { mode: string }) {
  const [ids, setIds] = useState<string[]>(
    mode === "Selected" ? ["long-beach-city-college", "la-city-college"] : [],
  );
  return <SchoolPicker selected={ids} onChange={setIds} />;
}

function StateDemo({
  name,
  mode,
  reset,
}: {
  name: string;
  mode: string;
  reset: () => void;
}) {
  const { notify } = useUI();
  const [n, change] = useState(
      mode === "Partial" ? 2 : mode === "Complete" ? 5 : 0,
    ),
    [value, set] = useState(
      mode === "Filled"
        ? name === "Input"
          ? "3.72"
          : "Maya"
        : mode === "Error" || mode === "Validation"
          ? "5.1"
          : "",
    );
  const [icon, choose] = useState<IconName>("BookBulk"),
    [detail, open] = useState<Applicant | null>(null);
  const [checked, toggle] = useState(mode === "On" || mode === "Checked"),
    [filled, fill] = useState(false);
  const disabled = mode === "Disabled";
  const labels: Record<string, Status> = {
    Draft: "In progress",
    Review: "Under review",
    Changes: "Changes requested",
    Submitted: "Submitted",
    Admitted: "Admitted",
  };
  const validation = (
    <Input
      label="Sample GPA"
      value={value}
      disabled={disabled}
      onChange={(e) => set(e.target.value)}
      error={
        value && !/^([0-3](\.\d{1,2})?|4(\.0{1,2})?)$/.test(value)
          ? "Enter a GPA from 0 to 4."
          : undefined
      }
      placeholder="0.00"
    />
  );
  const cards = [
    "Application checklist",
    "Review queue",
    "Document preview",
    "Upcoming dates",
    "Activity list",
    "Donut chart",
  ];
  if (cards.includes(name)) {
    if (mode === "Loading") return <Skeleton />;
    if (mode === "Error") return <Retry retry={reset} />;
    if (mode === "Empty")
      return (
        <EmptyState
          title="No results"
          description="There’s nothing here yet."
          icon="folder"
          action={<Button onClick={reset}>Load sample data</Button>}
        />
      );
  }
  switch (name) {
    case "Application checklist":
      return (
        <ApplicationChecklist
          r={mode === "Complete" ? db.records[1] : r}
          p={db.program}
          jump={(s) => notify("Selected " + s.split("/")[1])}
        />
      );
    case "Review queue":
      return (
        <>
          <Queue rows={db.records.slice(1)} onOpen={open} />
          {detail && (
            <Dialog
              title={detail.name}
              description={detail.id}
              open
              onOpenChange={() => open(null)}
            >
              <Timeline record={detail} />
            </Dialog>
          )}
        </>
      );
    case "Document preview":
      return <Sample r={db.records[1]} index={Number(mode === "TEAS")} />;
    case "Status timeline":
      return <Timeline record={{ ...r, status: labels[mode] }} />;
    case "Upcoming dates":
      return <Dates p={db.program} full />;
    case "Activity list":
      return <Activity events={r.history} />;
    case "Donut chart":
      return (
        <IntakeChart records={db.records.slice(mode === "Filtered" ? 3 : 0)} />
      );
    case "Schools of interest":
      return <SchoolPreview mode={mode} />;
    case "Student access":
      return <AccessPreview mode={mode} />;
    case "Button":
      return (
        <Button
          variant={
            mode === "Secondary"
              ? "secondary"
              : mode === "Ghost"
                ? "ghost"
                : "primary"
          }
          disabled={disabled || mode === "Loading"}
          leading={mode === "Loading" ? <Icon name="Loader" size={16} /> : null}
          onClick={() => notify("Sample saved")}
        >
          {mode === "Loading" ? "Saving…" : "Save changes"}
        </Button>
      );
    case "Icon button":
      return (
        <IconButton
          label="Sample notifications"
          icon="bell"
          indicator={mode === "Indicator"}
          disabled={disabled}
          onClick={() => notify("Notifications opened")}
        />
      );
    case "Icons":
      return (
        <div className="fields">
          <Select
            ariaLabel="Icon name"
            options={options(iconNames)}
            value={icon}
            onValueChange={(v) => choose(v as IconName)}
          />
          <Icon
            name={icon}
            size={mode === "Small" ? 16 : mode === "Medium" ? 24 : 40}
          />
        </div>
      );
    case "Input":
      return validation;
    case "Search field":
      return (
        <div className="fields">
          <SearchField
            aria-label="Search samples"
            placeholder="Search applicants"
            shortcut=""
            disabled={disabled}
            value={value}
            onChange={(e) => set(e.target.value)}
          />
          <p>
            {db.records
              .filter((d) => d.name.toLowerCase().includes(value.toLowerCase()))
              .map((d) => d.name)
              .join(" · ") || "No results"}
          </p>
        </div>
      );
    case "Select":
      return (
        <Select
          ariaLabel="Sample grade"
          options={options(["A", "B", "C", "D", "F"])}
          defaultValue={mode === "Selected" ? "B" : "A"}
          onValueChange={(v) => notify("Grade " + v)}
          disabled={disabled}
        />
      );
    case "Checkbox":
      return (
        <Checkbox
          disabled={disabled}
          checked={checked}
          label="Record verified"
          onCheckedChange={toggle}
        />
      );
    case "Switch":
      return (
        <Switch
          disabled={disabled}
          checked={checked}
          label={checked ? "Intake open" : "Intake paused"}
          onCheckedChange={toggle}
        />
      );
    case "Segmented control":
      return (
        <SegmentedControl
          options={["All", "Open", "Done"]}
          defaultValue={mode}
          onChange={(v) => notify(v + " selected")}
        />
      );
    case "Tabs":
      return (
        <Tabs
          defaultValue={mode}
          items={[
            {
              label: "Documents",
              value: "Documents",
              content: "One sample file is attached.",
            },
            {
              label: "History",
              value: "History",
              content: "Transcript attached.",
            },
          ]}
        />
      );
    case "Sidebar navigation":
      return (
        <SidebarNav
          current={value || mode}
          onNavigate={set}
          groups={[
            {
              group: "Student portal",
              items: [
                { icon: "LayoutGridBulk", label: "Overview" },
                { icon: "folder", label: "Documents" },
              ],
            },
          ]}
        />
      );
    case "Dropdown menu":
      return (
        <DropdownMenu
          align="start"
          trigger={
            <Button
              disabled={disabled}
              variant="secondary"
              trailing={<Icon name="chevron-down" />}
            >
              {value || "Student view"}
            </Button>
          }
          items={["Student view", "School admin", "Staff view"].map(
            (label) => ({ label, onSelect: () => set(label) }),
          )}
        />
      );
    case "Dialog":
      return (
        <>
          <Button onClick={() => toggle(true)}>Open dialog</Button>
          <Dialog
            open={checked}
            onOpenChange={toggle}
            title={
              mode === "Default" ? "Document preview" : "Confirm attachment?"
            }
            description="This sample won’t change your application."
          >
            {mode === "Default" ? (
              <Sample r={r} index={0} />
            ) : (
              <div className="actions">
                <Button
                  onClick={() => {
                    toggle(false);
                    notify("Sample confirmed");
                  }}
                >
                  Confirm
                </Button>
              </div>
            )}
          </Dialog>
        </>
      );
    case "Tooltip":
      return (
        <Tooltip
          content="Sample notification"
          side={mode === "Above" ? "top" : "bottom"}
        >
          <IconButton
            icon="bell"
            label="Notification sample"
            onClick={() => notify("Notification selected")}
          />
        </Tooltip>
      );
    case "Badge":
      return <State label={mode} />;
    case "Avatar group":
      return (
        <AvatarGroup
          names={db.records
            .slice(0, mode === "Single" ? 1 : mode === "Group" ? 3 : 7)
            .map((x) => x.name)}
          size={40}
        />
      );
    case "Progress meter":
      return (
        <div className="fields">
          <PillMeter max={5} value={n} pills={5} label="Steps" color={color} />
          <Button onClick={() => change((n + 1) % 6)}>
            {n === 5 ? "Start over" : "Complete next step"}
          </Button>
          <small>{n} of 5 complete</small>
        </div>
      );
    case "Toast":
      return (
        <Button
          onClick={() =>
            notify(mode === "Saved" ? "Sample saved" : "Document approved")
          }
        >
          Show toast
        </Button>
      );
    case "Loading skeleton":
      return (
        <Skeleton
          rows={mode === "Single row" ? 1 : mode === "Three rows" ? 3 : 5}
        />
      );
    case "Empty state":
      return filled ? (
        <Button onClick={() => fill(false)}>Clear sample</Button>
      ) : (
        <EmptyState
          icon={mode === "Search" ? "search" : "folder"}
          title={mode === "Search" ? "No matches" : "No documents"}
          description="Try the sample action below."
          action={<Button onClick={() => fill(true)}>Show sample</Button>}
        />
      );
    case "Error state":
      return mode === "Validation" ? (
        validation
      ) : filled ? (
        <div className="fields">
          <State label="Complete" />
          <Button onClick={() => fill(false)}>Simulate error</Button>
        </div>
      ) : (
        <Retry retry={() => fill(true)} />
      );
  }
}
export function Gallery({ section }: { section?: string }) {
  const initial =
    section === "schools"
      ? "Schools of interest"
      : section === "access"
        ? "Student access"
        : components[0][0];
  const [index, change] = useState(() =>
      components.findIndex(([name]) => name === initial),
    ),
    [mode, set] = useState(0),
    [q, search] = useState(""),
    [tick, restart] = useState(0);
  const [name, modes, k, description] = components[index];
  const choose = (id: number) => {
    change(id);
    set(0);
    restart(tick + 1);
  };
  const found = components
    .map((v, i) => ({ value: String(i), label: v[0] }))
    .filter((x) => x.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack">
      <div className="gallery">
        <Panel cls="component-list">
          <div className="between">
            <h2>Components</h2>
            <span className="small">
              {found.length} of {components.length}
            </span>
          </div>
          <SearchField
            shortcut=""
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder="Find component"
            aria-label="Find component"
          />
          <div className="catalog" aria-label="Component examples">
            {found.map((item) => (
              <Button
                key={item.value}
                aria-pressed={index === Number(item.value)}
                onClick={() => choose(Number(item.value))}
                variant="ghost"
              >
                {item.label}
              </Button>
            ))}
            {!found.length && (
              <Button variant="secondary" onClick={() => search("")}>
                Clear search
              </Button>
            )}
          </div>
        </Panel>
        <div className="stack">
          <Panel title={name} action={<State label={kind[k]} />}>
            <p className="hint">{description}</p>
            <div className="modes" role="group" aria-label="Preview state">
              {modes.map((s, i) => (
                <Button
                  key={s}
                  size="sm"
                  variant={i === mode ? "primary" : "secondary"}
                  aria-pressed={i === mode}
                  onClick={() => {
                    set(i);
                    restart(tick + 1);
                  }}
                >
                  {s}
                </Button>
              ))}
            </div>
            <div className="stage">
              <div>
                <StateDemo
                  name={name}
                  key={index + "-" + mode + "-" + tick}
                  mode={modes[mode]}
                  reset={() => choose(index)}
                />
              </div>
            </div>
            <div className="between">
              <small>Isolated preview · No record changes</small>
              <Button
                variant="ghost"
                className="link"
                onClick={() => restart(tick + 1)}
              >
                Replay
              </Button>
            </div>
          </Panel>
          <Panel title="Component sources">
            <p className="hint">
              Continua uses the{" "}
              <a
                href="https://github.com/jubayer910/Loopo/tree/191a4bcad8d17500ba97513cd3cbe34ffbbfeac4"
                target="_blank"
                rel="noreferrer"
              >
                Ingot UI Loopo source
              </a>{" "}
              with Geist, shared colors and Ingot Icons. Schools of interest
              combines the Loopo search field with an adapted{" "}
              <a
                href="https://ingotui.com/components/spendix-queue-list-3632222"
                target="_blank"
                rel="noreferrer"
              >
                Spendix queue list
              </a>{" "}
              from Ingot UI.
            </p>
            <p className="hint">
              Loopo includes hover, press, menu, switch, tab and dialog
              transitions. Its source lacked a standalone skeleton and a
              page-level error panel. The skeleton and pulse are custom. Retry
              uses EmptyState and Button. Validation uses Input.
            </p>
            <small>
              Original Continua branding, campus illustration and admissions
              layouts.{" "}
              <a href="/licenses/loopo.txt" target="_blank">
                MIT license
              </a>{" "}
              ·{" "}
              <a href="/licenses/THIRD_PARTY_LICENSES.md" target="_blank">
                Icon credits
              </a>
            </small>
          </Panel>
        </div>
      </div>
    </div>
  );
}
