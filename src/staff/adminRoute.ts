import type { IconName } from "../ui";

export type PortalPage = {
  label: string;
  icon: IconName;
  description: string;
  group: "Workspace" | "Programs" | "Admissions";
};

// Order, sections and hover text are shared by the sidebar and section picker.
export const adminPages = [
  {
    label: "Overview",
    hash: "#overview",
    group: "Workspace",
    icon: "ChartLineBulk",
    description: "Track onboarding, document failures and processing costs.",
  },
  {
    label: "Accounts",
    hash: "#accounts",
    group: "Workspace",
    icon: "ShieldBulk",
    description: "Find accounts, manage testers and review deletions.",
  },
  {
    label: "Staff",
    hash: "#staff",
    group: "Workspace",
    icon: "Users",
    description: "Invite staff and manage access to each program.",
  },
  {
    label: "Provider cleanup",
    hash: "#provider-cleanup",
    group: "Workspace",
    icon: "Refresh",
    description: "Check whether Reducto removed uploads and processing jobs.",
  },
  {
    label: "Program rules",
    hash: "#program-rules",
    group: "Programs",
    icon: "SettingsBulk",
    description:
      "Set eligibility requirements and scoring criteria by pathway.",
  },
  {
    label: "Cohorts",
    hash: "#cohorts",
    group: "Programs",
    icon: "CalendarCheckBulk",
    description: "Manage application dates, seats and confirmation deadlines.",
  },
  {
    label: "Info sessions",
    hash: "#info-sessions",
    group: "Programs",
    icon: "UserCheckBulk",
    description: "Schedule sessions, open QR check-in and review attendance.",
  },
  {
    label: "Brand kit",
    hash: "#brand-kit",
    group: "Programs",
    icon: "image",
    description: "Set the college logo, colors and photos for info sessions.",
  },
] as const satisfies readonly (PortalPage & { hash: string })[];

export const staffPages: PortalPage[] = [
  {
    label: "Applicant pool",
    group: "Admissions",
    icon: "Users",
    description:
      "Find applicants and review their progress, scores and records.",
  },
  {
    label: "Program rules",
    group: "Admissions",
    icon: "SettingsBulk",
    description: "Review eligibility requirements and scoring by pathway.",
  },
  {
    label: "Cohorts",
    group: "Admissions",
    icon: "CalendarCheckBulk",
    description: "Check application dates, capacity and seat availability.",
  },
  {
    label: "Session outcomes",
    group: "Admissions",
    icon: "ChartLineBulk",
    description: "See how attendees progress from onboarding to enrollment.",
  },
];

export function adminTab(hash: string) {
  if (hash === "#info-sessions/analytics") return "Info sessions";
  return adminPages.find((page) => page.hash === hash)?.label ?? "Overview";
}

export function adminHash(tab: string) {
  return adminPages.find((page) => page.label === tab)?.hash ?? "#overview";
}
