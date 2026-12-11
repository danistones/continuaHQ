export type SessionViewState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "expired"
  | "reused"
  | "permission-denied"
  | "ready";

export type SessionCard = {
  id: string;
  title: string;
  programLabel: string;
  startsAt: number;
  endsAt: number;
  location: string;
  format: "in_person" | "online" | "hybrid";
  institutionName: string;
  checkInOpen: boolean;
};

export type RegistrationCard = {
  id: string;
  title: string;
  attendance: string;
  claimStatus: string;
  displayName: string;
};

export type RosterRow = {
  id: string;
  displayName: string;
  email: string;
  attendance: string;
  claimStatus: string;
};

export type StaffSessionCard = SessionCard & {
  status: string;
  registered: number;
  present: number;
};

export function formatWhen(value: number): string {
  if (!value) return "Time unknown";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function formatLabel(format: SessionCard["format"]): string {
  if (format === "in_person") return "In person";
  if (format === "online") return "Online";
  return "Hybrid";
}
