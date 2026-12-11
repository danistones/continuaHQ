"use client";

import { useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { api } from "../../../../../convex/_generated/api";
import { ProgramCompareView } from "@/components/programs/program-compare";

export function CompareScreen() {
  const params = useSearchParams();
  const slugs = (params.get("slugs") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean);
  const result = useQuery(api.programs.compare, slugs.length >= 2 ? { slugs } : "skip");

  if (slugs.length < 2) {
    return <ProgramCompareView state="empty" />;
  }
  if (result === undefined) {
    return <ProgramCompareView state="loading" />;
  }
  if (result.status === "invalid") {
    return <ProgramCompareView state="not-found" message={result.message} />;
  }
  return <ProgramCompareView state="success" result={result} />;
}
