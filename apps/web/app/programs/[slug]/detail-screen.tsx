"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { ProgramDetailView } from "@/components/programs/program-detail";

export function DetailScreen({ slug }: { slug: string }) {
  const result = useQuery(api.programs.bySlug, { slug });
  if (result === undefined) return <ProgramDetailView state="loading" />;
  if (result.status === "not-found") return <ProgramDetailView state="not-found" />;
  return <ProgramDetailView state="success" program={result.program} />;
}
