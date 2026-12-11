import type { CompletenessResult } from "./completeness";

export type AssistantNote = {
  summary: string;
  gaps: string[];
  simulated: true;
  modelCalled: false;
};

/** Simulated application assistant. No model is called. */
export function simulateApplicationAssistant(input: {
  programName: string;
  trackLabel: string;
  completeness: CompletenessResult;
  frozen: boolean;
}): AssistantNote {
  if (input.frozen) {
    return {
      summary: `This ${input.programName} application is frozen. The assistant can explain the receipt and cannot change the snapshot.`,
      gaps: [],
      simulated: true,
      modelCalled: false,
    };
  }
  if (input.completeness.totalCount === 0) {
    return {
      summary: "The checklist is empty for this track, so there is nothing to review yet.",
      gaps: [],
      simulated: true,
      modelCalled: false,
    };
  }
  const gaps = input.completeness.gaps.map((gap) => `${gap.label}: ${gap.reason}`);
  if (input.completeness.cycleReason) {
    gaps.unshift(input.completeness.cycleReason);
  }
  const summary =
    gaps.length === 0
      ? `${input.trackLabel} looks complete against the published checklist. Submit stays a student action. This note is simulated and is not an admission decision.`
      : `${input.trackLabel} still has ${gaps.length} item${gaps.length === 1 ? "" : "s"} to review. This note is simulated from the checklist and does not call a model.`;
  return { summary, gaps, simulated: true, modelCalled: false };
}
