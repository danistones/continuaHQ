"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ProgramDirectory } from "@/components/programs/program-directory";
import { ProgramStatus } from "@/components/programs/program-status";

export function DirectoryScreen() {
  const ensure = useMutation(api.programs.ensureSyntheticCatalog);
  const [seedError, setSeedError] = useState(false);
  const [seeded, setSeeded] = useState(false);
  const directory = useQuery(api.programs.directory, seeded ? {} : "skip");

  useEffect(() => {
    let cancelled = false;
    ensure({})
      .then(() => {
        if (!cancelled) setSeeded(true);
      })
      .catch(() => {
        if (!cancelled) setSeedError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [ensure]);

  if (seedError) {
    return (
      <ProgramDirectory
        state="error"
        message="The synthetic program catalog could not be prepared."
        onRetry={() => {
          setSeedError(false);
          setSeeded(false);
        }}
      />
    );
  }
  if (!seeded || directory === undefined) {
    return <ProgramDirectory state="loading" />;
  }
  if (directory.programs.length === 0) {
    return <ProgramDirectory state="empty" />;
  }
  return (
    <ProgramDirectory
      state="success"
      programs={directory.programs}
      facets={directory.facets}
    />
  );
}

export function DirectoryFallback() {
  return <ProgramStatus state="loading">Loading the published program directory.</ProgramStatus>;
}
