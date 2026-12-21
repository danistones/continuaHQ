import { BrandMark } from "./BrandMark";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { Landing } from "./landing";
import { client, useAdmissions } from "./data/client";
import type { Action } from "./data/model";
import { Student, nextSection } from "./student";
import { Staff, School } from "./team";
const AccessPreview = React.lazy(() =>
  import("./auth/AccessPreview").then((m) => ({ default: m.AccessPreview })),
);
const Gallery = React.lazy(() =>
  import("./gallery").then((m) => ({ default: m.Gallery })),
);
import {
  go,
  ui,
  Button,
  Panel,
  Icon,
  IconButton,
  Toast,
  DropdownMenu,
  SidebarNav,
  Dialog,
  Tooltip,
  AvatarGroup,
  Retry,
  Skeleton,
  Tile,
  type IconName,
} from "./ui";

const sides = {
  student: [
    ["overview", "Overview", "LayoutGridBulk"],
    ["application", "My application", "invoice"],
    ["prerequisites", "Prerequisites", "Checklist"],
    ["documents", "Documents", "folder"],
    ["status", "Application status", "Activity"],
    ["dates", "Important dates", "calendar"],
    ["updates", "Notifications", "bell"],
  ],
  school: [
    ["overview", "Overview", "LayoutGridBulk"],
    ["settings", "Program settings", "SettingsBulk"],
  ],
  staff: [
    ["queue", "Review queue", "FileSearch"],
    ["tasks", "My tasks", "Checklist"],
  ],
} as const;
type Role = keyof typeof sides;
const roles: Record<Role, [string, IconName, string, string, string]> = {
  student: ["Student view", "user", "Maya Chen", "Student", "overview"],
  school: [
    "School admin",
    "BuildingBankBulk",
    "Riley West",
    "Administrator",
    "overview",
  ],
  staff: ["Staff view", "Users", "Alex Rivera", "Reviewer", "queue"],
};
const extras = [
  ["gallery", "Component gallery", "layers"],
  ["guide", "Demo guide", "HelpCircleBulk"],
] as const;
const labels: Record<string, [string, string]> = {
  "student/overview": [
    "Welcome back, Maya",
    "Here’s an overview of your nursing application.",
  ],
  "school/overview": [
    "School overview",
    "Manage the Fall 2027 nursing admissions cycle.",
  ],
  "staff/queue": ["Review queue", "Long Beach City College · Fall 2027"],
  "staff/tasks": [
    "Staff workspace",
    "Your personal tasks for the Fall 2027 cycle.",
  ],
  "school/settings": [
    "Program settings",
    "Long Beach City College · Fall 2027",
  ],
  application: ["My application", "Associate Degree in Nursing · Fall 2027"],
  academic: ["Academic history", "Review your sample coursework and GPA."],
  personal: ["Personal information", "Manage your contact preferences."],
  prerequisites: ["Prerequisites", "Record your completed courses and grades."],
  documents: ["Documents", "Manage your application attachments."],
  review: [
    "Review & submit",
    "Check the details before submitting your application.",
  ],
  dates: ["Important dates", "Your timeline for Fall 2027."],
  status: ["Application status", "Associate Degree in Nursing · Fall 2027"],
  updates: ["Notifications", "Recent changes to your application."],
  guide: ["Demo guide", "Explore the workflow with fictional records."],
  gallery: [
    "Component gallery",
    "Test the controls and states used in Continua.",
  ],
};
function Guide({ reset }: { reset: () => void }) {
  const {
    records: [r],
    program,
  } = useAdmissions();
  const steps: [IconName, string, string, string, string][] = [
    [
      "user",
      "Student",
      "Add the missing course grade and attach the sample TEAS report. Review the application, check the confirmation box and submit it.",
      "Student view",
      "student/" + nextSection(r, program),
    ],
    [
      "BuildingBankBulk",
      "School admin",
      "Set the intake, dates and seat count or add General Psychology to draft applications. Save settings to see changes in the student view.",
      "School settings",
      "school/settings",
    ],
    [
      "Users",
      "Staff",
      "Use My tasks independently. In the review queue, open Maya Chen after submission and start the review. Approve both files or request a replacement.",
      "Review queue",
      "staff/queue",
    ],
    [
      "Activity",
      "Student and staff",
      "If a replacement is requested, switch to Student view, replace the file and resubmit. Staff can then finish the review and release a decision. Check the result as Maya.",
      "Application status",
      "student/status",
    ],
  ];
  return (
    <div className="two">
      <Panel title="Try the admissions workflow">
        <div className="rows">
          {steps.map(([icon, title, detail, action, path]) => (
            <div className="item top" key={title}>
              <Tile icon={icon} tone="violet" />
              <div>
                <h3>{title}</h3>
                <p className="hint">{detail}</p>
                <Button
                  variant="ghost"
                  className="link"
                  onClick={() => go(path)}
                >
                  {action}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="stack">
        <Panel title="About this demo">
          <p className="hint">
            Maya Chen · {r.id} · {r.status}
          </p>
          <p className="hint">
            This is a private simulation. All applicants, grades, dates and
            policies are examples. Only generated sample documents can be
            attached.
          </p>
          <p className="hint">
            Role switching simulates permissions. Data stays in this browser.
            Nothing goes to a college or an email address.
          </p>
          <div className="actions">
            <Button
              variant="secondary"
              onClick={reset}
              leading={<Icon name="Refresh" size={16} />}
            >
              Reset demo
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
const isDemo = (hash: string) => /^#\/?(staff|student|school)(\/|$)/.test(hash);
function App() {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    function change() {
      setRoute(location.hash);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (isDemo(route)) {
      window.scrollTo(0, 0);
      document.getElementById("workspace")?.focus({ preventScroll: true });
    }
  }, [route]);
  if (
    route === "#/student/gallery/access-sign-in" ||
    route === "#/student/gallery/access-sign-up"
  )
    return (
      <React.Suspense fallback={<Skeleton rows={2} />}>
        <AccessPreview
          key={route}
          full
          mode={route.endsWith("-up") ? "Sign up" : "Sign in"}
        />
      </React.Suspense>
    );
  return isDemo(route) ? (
    <Workspace route={route} />
  ) : (
    <Landing route={route} />
  );
}
function Workspace({ route }: { route: string }) {
  const db = useAdmissions(),
    student = db.records[0];
  const [drawer, setDrawer] = useState(false),
    [reset, setReset] = useState(false),
    [message, setMessage] = useState(""),
    [problem, setProblem] = useState("");
  const timer = useRef<number>(0);
  const [area, key, id] = route.replace(/^#\/?/, "").split("/");
  const role: Role = area === "school" || area === "staff" ? area : "student";
  const page =
    key &&
    ([...sides[role], ...extras].some((s) => s[0] === key) ||
      (role === "student" && ["review", "academic", "personal"].includes(key)))
      ? key
      : roles[role][4];
  const [title, subtitle] =
    page === "queue" && id
      ? ["Application review", "Long Beach City College · Fall 2027"]
      : labels[role + "/" + page] || labels[page];
  useEffect(() => {
    setDrawer(false);
  }, [route]);
  useEffect(() => {
    document.title = title + " · Continua";
  }, [title]);
  const notify = (v: string) => {
    setMessage(v);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 2400);
  };
  const save = async (a: Action, msg?: string, next?: string) => {
    try {
      await client.dispatch(a);
      if (msg) notify(msg);
      if (next) go(next);
      return true;
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Could not save changes.");
      return false;
    }
  };
  const unread = student.history.filter((e) => e.at > student.read).length;
  const navKey = ["review", "academic", "personal"].includes(page)
    ? "application"
    : page;
  const items = sides[role].map(([k, label, icon]) => ({
    label,
    icon,
    badge: k === "updates" && unread ? unread : undefined,
  }));
  const groups =
    role === "student"
      ? [
          { group: "Student portal", items: items.slice(0, 5) },
          { group: "Resources", items: items.slice(5) },
        ]
      : [
          {
            group: role === "staff" ? "Staff portal" : "Administration",
            items,
          },
        ];
  const current =
    [...sides[role], ...extras].find((a) => a[0] === navKey)?.[1] ?? "";
  const navigate = (label: string) => {
    const item = [...sides[role], ...extras].find((a) => a[1] === label);
    if (item) {
      go(role + "/" + item[0]);
      setDrawer(false);
    }
  };
  const [roleName, roleIcon, person, position] = roles[role];
  const logo = (
    <button
      className="brand"
      aria-label="Continua home"
      onClick={() => {
        location.hash = "top";
        setDrawer(false);
      }}
    >
      <BrandMark size={35} violet />
      Continua
    </button>
  );
  const side = (
    <div className="side">
      {logo}
      <SidebarNav current={current} onNavigate={navigate} groups={groups} />
      <div className="side-end">
        <SidebarNav
          ariaLabel="Demo tools"
          current={current}
          onNavigate={navigate}
          groups={[
            {
              group: "",
              items: extras.map(([k, label, icon]) => ({ label, icon })),
            },
          ]}
        />
        <DropdownMenu
          align="start"
          trigger={
            <button className="identity">
              <AvatarGroup names={[person]} size={37} />
              <span className="grow">
                <strong>{person}</strong>
                <small>{position}</small>
              </span>
              <Icon name="more-horizontal" />
            </button>
          }
          items={[
            {
              label: "Continua home",
              icon: "home",
              onSelect: () => {
                location.hash = "top";
              },
            },
            {
              label: "Demo guide",
              icon: "HelpCircleBulk",
              onSelect: () => navigate("Demo guide"),
            },
            {
              label: "Reset demo",
              icon: "Refresh",
              onSelect: () => {
                setDrawer(false);
                setReset(true);
              },
            },
          ]}
        />
      </div>
    </div>
  );
  return (
    <ui.Provider value={{ save, notify }}>
      <a
        className="skip"
        href="#workspace"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("workspace")?.focus();
        }}
      >
        Skip to content
      </a>
      <aside>{side}</aside>
      <main id="workspace" tabIndex={-1}>
        <div className="page-wrap">
          <header>
            <div className="head-title">
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            <div className="mobilebrand">
              <IconButton
                icon="LayoutGridBulk"
                label="Open navigation"
                onClick={() => setDrawer(true)}
              />
              {logo}
            </div>
            <div className="header-actions">
              <DropdownMenu
                trigger={
                  <Button
                    className="role"
                    variant="secondary"
                    leading={<Icon name={roleIcon} size={19} />}
                    trailing={<Icon name="chevron-down" size={18} />}
                  >
                    {roleName}
                  </Button>
                }
                items={(Object.keys(roles) as Role[]).map((k) => ({
                  label: roles[k][0],
                  icon: roles[k][1],
                  onSelect: () => go(k + "/" + roles[k][4]),
                }))}
              />
              {role === "student" ? (
                <Tooltip content="Notifications" side="bottom">
                  <IconButton
                    label="Open notifications"
                    icon="bell"
                    indicator={unread > 0}
                    onClick={() => go("student/updates")}
                  />
                </Tooltip>
              ) : (
                <IconButton
                  label="Open demo guide"
                  icon="HelpCircleBulk"
                  onClick={() => go(role + "/guide")}
                />
              )}
            </div>
          </header>
          <React.Suspense
            key={role + "/" + page + "/" + id}
            fallback={
              <Panel>
                <Skeleton rows={5} />
              </Panel>
            }
          >
            {page === "guide" ? (
              <Guide reset={() => setReset(true)} />
            ) : page === "gallery" ? (
              <Gallery access={id === "access"} />
            ) : role === "student" ? (
              <Student page={page} />
            ) : role === "school" ? (
              <School page={page} />
            ) : (
              <Staff page={page} id={id} />
            )}
          </React.Suspense>
          <footer>
            <span>Continua demo · Synthetic data</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReset(true)}
              leading={<Icon name="Refresh" size={15} />}
            >
              Reset demo
            </Button>
          </footer>
        </div>
      </main>
      {drawer && (
        <Dialog
          className="nav-modal"
          open
          title="Navigation"
          onOpenChange={setDrawer}
        >
          {side}
        </Dialog>
      )}
      {reset && (
        <Dialog
          open
          title="Reset demo?"
          description="This restores the original sample records, school settings and staff tasks in this browser."
          onOpenChange={setReset}
        >
          <div className="actions">
            <Button variant="secondary" onClick={() => setReset(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setReset(false);
                save({ type: "reset" }, "Demo reset", "student/overview");
              }}
            >
              Reset demo
            </Button>
          </div>
        </Dialog>
      )}
      {problem && (
        <Dialog
          title="Couldn’t save changes"
          description={problem}
          open
          onOpenChange={() => setProblem("")}
        >
          <div className="actions">
            <Button onClick={() => setProblem("")}>Dismiss</Button>
          </div>
        </Dialog>
      )}
      {message && (
        <div className="toast" role="status">
          <Toast message={message} />
        </div>
      )}
    </ui.Provider>
  );
}
class Boundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="p-6">
        <Retry retry={() => location.reload()} />
      </div>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
