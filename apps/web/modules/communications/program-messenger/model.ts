export function trackLabel(trackKey: string | null | undefined): { missing: boolean; label: string } {
  const value = trackKey?.trim() ?? "";
  if (!value) return { missing: true, label: "Track label missing" };
  return { missing: false, label: value };
}

export function queueLabel(queue: "program" | "counselor" | "admissions"): string {
  if (queue === "counselor") return "Counseling";
  if (queue === "admissions") return "Admissions";
  return "Program";
}

export function authorLabel(kind: "student" | "staff" | "counselor" | "agent"): string {
  if (kind === "student") return "Student";
  if (kind === "counselor") return "Counselor";
  if (kind === "agent") return "Draft reply";
  return "Program staff";
}
