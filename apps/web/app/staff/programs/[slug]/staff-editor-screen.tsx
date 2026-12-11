"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../../convex/_generated/api";
import { StaffProgramEditor } from "@/components/programs/staff-program-editor";

const METHODS = ["points", "lottery", "first_come", "multi_criteria", "blend"] as const;

export function StaffEditorScreen({ slug }: { slug: string }) {
  const result = useQuery(api.programStaff.editor, { slug });
  const saveDraft = useMutation(api.programStaff.saveDraft);
  const publishDraft = useMutation(api.programStaff.publishDraft);
  const saveCycle = useMutation(api.programStaff.saveCycle);
  const registerSource = useMutation(api.programStaff.registerSource);
  const reviewSource = useMutation(api.programStaff.reviewSource);
  const saveRestriction = useMutation(api.programStaff.saveRestriction);
  const saveCriterion = useMutation(api.programStaff.saveCriterion);

  if (result === undefined) return <StaffProgramEditor state="loading" />;
  if (result.status === "unauthenticated" || result.status === "incomplete" || result.status === "permission-denied") {
    return <StaffProgramEditor state="permission-denied" />;
  }
  if (result.status === "not-found") return <StaffProgramEditor state="not-found" />;

  const program = result.program;
  return (
    <StaffProgramEditor
      key={`${program.slug}-${program.draftVersionNumber ?? "none"}-${program.publishedVersionNumber ?? "none"}`}
      state="success"
      program={program}
      onSave={(input) => {
        const method = METHODS.find((item) => item === input.selectionMethod) ?? "multi_criteria";
        void saveDraft({
          slug,
          summary: input.summary,
          selectionMethod: method,
          selectionNotes: input.selectionNotes,
        });
      }}
      onPublish={() => {
        void publishDraft({ slug });
      }}
      onSaveCycle={(input) => {
        void saveCycle({ slug, name: input.name, timezone: input.timezone, capacity: input.capacity });
      }}
      onRegisterSource={(input) => {
        void registerSource({
          slug,
          title: input.title,
          kind: "web",
          url: input.url,
          locator: input.locator,
          originalWording: input.originalWording,
        });
      }}
      onReviewSource={(sourceId, decision) => {
        void reviewSource({ sourceId: sourceId as never, decision });
      }}
      onSaveRestriction={(input) => {
        void saveRestriction({
          slug,
          key: input.key,
          summary: input.summary,
          severity: "warn",
          sourceExcerpt: input.summary,
          namingTemplate: input.namingTemplate || undefined,
          ruleKind: "staff",
        });
      }}
      onSaveCriterion={(input) => {
        void saveCriterion({
          slug,
          key: input.key,
          label: input.label,
          evidenceKind: input.evidenceKind,
          maxPoints: input.maxPoints,
        });
      }}
    />
  );
}
