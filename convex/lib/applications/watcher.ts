import { DEADLINE_NOTICE_WINDOW_MS } from "./programs";

export type WatcherNotice = {
  dedupeKey: string;
  title: string;
  body: string;
};

/** In-app watcher notices. Nothing is emailed or sent by SMS. */
export function buildWatcherNotices(input: {
  applicationId: string;
  programName: string;
  closesAt: number | null;
  now: number;
  missingLabels: string[];
  openCorrection: boolean;
  submitted: boolean;
}): WatcherNotice[] {
  const notices: WatcherNotice[] = [];
  if (input.closesAt === null) {
    notices.push({
      dedupeKey: `${input.applicationId}:deadline-unknown`,
      title: "Cycle deadline is unknown",
      body: `${input.programName} does not have a published close date. No reminder date was invented.`,
    });
  } else if (!input.submitted && input.closesAt >= input.now && input.closesAt - input.now <= DEADLINE_NOTICE_WINDOW_MS) {
    notices.push({
      dedupeKey: `${input.applicationId}:deadline`,
      title: "Application window closes soon",
      body: `${input.programName} closes within 14 days. This notice stays in the app.`,
    });
  }
  if (!input.submitted && input.missingLabels.length > 0) {
    notices.push({
      dedupeKey: `${input.applicationId}:missing`,
      title: "Application items are still missing",
      body: `Still needed: ${input.missingLabels.join(", ")}.`,
    });
  }
  if (input.openCorrection) {
    notices.push({
      dedupeKey: `${input.applicationId}:correction`,
      title: "A correction was requested",
      body: "Upload the requested document and send the correction. The original submission stays frozen.",
    });
  }
  return notices;
}
