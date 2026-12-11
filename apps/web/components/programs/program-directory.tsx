"use client";

import { useMemo, useState } from "react";
import { FieldInput } from "@ingot/axon/FieldInput";
import { KPICard } from "@ingot/axon/KPICard";
import { Search } from "@ingot/axon/Search";
import { Icon } from "@ingot/icons";
import { CertificationBadge } from "./certification-badge";
import { ProgramStatus } from "./program-status";
import { formatDate, type DirectoryFacets, type DirectoryProgram, type ProgramViewState } from "./types";

export function ProgramDirectory({
  state,
  programs = [],
  facets = { fields: [], credentials: [], regions: [] },
  message,
  onRetry,
}: {
  state: ProgramViewState;
  programs?: DirectoryProgram[];
  facets?: DirectoryFacets;
  message?: string;
  onRetry?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [field, setField] = useState("");
  const [credential, setCredential] = useState("");
  const [region, setRegion] = useState("");
  const [cycleStatus, setCycleStatus] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return programs.filter((program) => {
      if (field && program.field !== field) return false;
      if (credential && program.credential !== credential) return false;
      if (region && program.region !== region) return false;
      if (cycleStatus && program.cycleStatus !== cycleStatus) return false;
      if (!needle) return true;
      return `${program.name} ${program.institutionName} ${program.field} ${program.credential}`
        .toLowerCase()
        .includes(needle);
    });
  }, [programs, search, field, credential, region, cycleStatus]);

  if (state === "loading") {
    return (
      <ProgramStatus state="loading">Loading the published program directory.</ProgramStatus>
    );
  }
  if (state === "error") {
    return (
      <ProgramStatus
        state="error"
        action={
          onRetry ? (
            <button type="button" className="rounded-fu-md bg-fu-accent px-3 py-2 text-sm text-fu-accent-ink" onClick={onRetry}>
              Try again
            </button>
          ) : null
        }
      >
        {message ?? "The directory could not be loaded. Published programs were not changed."}
      </ProgramStatus>
    );
  }
  if (state === "permission-denied") {
    return (
      <ProgramStatus state="permission-denied">
        {message ?? "This directory view is not available for this account."}
      </ProgramStatus>
    );
  }
  if (state === "not-found") {
    return (
      <ProgramStatus state="not-found">
        That program address is not a published program.
      </ProgramStatus>
    );
  }
  if (state === "empty" || (state === "success" && programs.length === 0)) {
    return (
      <ProgramStatus state="empty">
        No published programs match this directory yet. Draft programs stay hidden.
      </ProgramStatus>
    );
  }

  function toggle(slug: string) {
    setSelected((current) => {
      if (current.includes(slug)) return current.filter((item) => item !== slug);
      if (current.length >= 3) return current;
      return [...current, slug];
    });
  }

  return (
    <div className="program-enter flex flex-col gap-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <div aria-hidden="true">
            <Search />
          </div>
          <label htmlFor="program-search" className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
            Search programs
            <span className="relative">
              <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-3 text-fu-muted" />
              <input
                id="program-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-10 w-full rounded-fu-md border border-fu-line-strong bg-fu-surface py-2 pl-9 pr-3 text-sm font-normal text-fu-ink sm:w-80"
              />
            </span>
          </label>
        </div>
        <div className="max-w-full overflow-x-auto" aria-hidden="true">
          <KPICard />
        </div>
      </div>

      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Program filters">
        <FilterSelect id="filter-field" label="Field" value={field} onChange={setField} options={facets.fields} />
        <FilterSelect
          id="filter-credential"
          label="Credential"
          value={credential}
          onChange={setCredential}
          options={facets.credentials}
        />
        <FilterSelect id="filter-region" label="Region" value={region} onChange={setRegion} options={facets.regions} />
        <FilterSelect
          id="filter-cycle"
          label="Cycle status"
          value={cycleStatus}
          onChange={setCycleStatus}
          options={["open", "upcoming", "closed", "unknown"]}
        />
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-fu-muted">{visible.length} published programs</p>
        {selected.length >= 2 ? (
          <a
            href={`/programs/compare?slugs=${selected.join(",")}`}
            className="rounded-fu-md bg-fu-accent px-3 py-2 text-sm font-medium text-fu-accent-ink"
          >
            Compare {selected.length} programs
          </a>
        ) : (
          <p className="text-sm text-fu-muted">Select two or three programs to compare.</p>
        )}
      </div>

      {visible.length === 0 ? (
        <ProgramStatus state="empty">No published programs match these filters.</ProgramStatus>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {visible.map((program) => (
            <li key={program.slug} className="rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-medium text-fu-ink">
                    <a href={`/programs/${program.slug}`} className="hover:underline">
                      {program.name}
                    </a>
                  </h2>
                  <p className="mt-1 text-sm text-fu-muted">
                    {program.institutionName}, {program.field}, {program.credential}, {program.region}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm text-fu-body">
                  <input
                    type="checkbox"
                    className="h-6 w-6"
                    checked={selected.includes(program.slug)}
                    onChange={() => toggle(program.slug)}
                    aria-label={`Select ${program.name} for comparison`}
                  />
                  Compare
                </label>
              </div>
              <p className="mt-3 text-sm leading-6 text-fu-body">{program.summary}</p>
              <div className="mt-3">
                <FieldInput label="Cycle" value={`${program.cycleStatus}, ${program.selectionMethod.replaceAll("_", " ")}`} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <CertificationBadge label={program.badgeLabel} tone={program.badgeTone} />
                <span className="text-xs text-fu-muted">
                  Last verified {formatDate(program.lastVerifiedAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-sm font-medium text-fu-ink">
      {label}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-fu-md border border-fu-line-strong bg-fu-surface px-3 text-sm font-normal text-fu-ink"
      >
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
