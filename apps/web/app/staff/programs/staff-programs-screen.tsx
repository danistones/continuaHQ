"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { StaffProgramList } from "@/components/programs/staff-program-editor";

export function StaffProgramsScreen() {
  const result = useQuery(api.programStaff.listEditable);
  if (result === undefined) return <StaffProgramList state="loading" />;
  if (result.status === "unauthenticated" || result.status === "incomplete") {
    return <StaffProgramList state="permission-denied" message="Sign in with a staff account to edit programs." />;
  }
  if (result.status === "permission-denied") {
    return <StaffProgramList state="permission-denied" />;
  }
  if (result.programs.length === 0) return <StaffProgramList state="empty" />;
  return <StaffProgramList state="success" programs={result.programs} />;
}
