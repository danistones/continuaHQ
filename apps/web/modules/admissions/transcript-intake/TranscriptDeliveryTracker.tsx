"use client";

import { FieldInput } from "@ingot/axon/FieldInput";
import { CardHeader } from "@ingot/axon/CardHeader";
import { Icon } from "@ingot/icons";
import { StatusPanel } from "@/components/auth/status-panel";
import type { DeliveryItem, HistoryItem, IntakeState, NoticeItem } from "./contract";
import "./intake.css";

export function TranscriptDeliveryTracker({
  state,
  deliveries = [],
  history = [],
  notifications = [],
  message,
}: {
  state: IntakeState;
  deliveries?: DeliveryItem[];
  history?: HistoryItem[];
  notifications?: NoticeItem[];
  message?: string;
}) {
  if (state === "loading") {
    return (
      <StatusPanel state="loading" title="Loading transcript deliveries">
        Reading deliveries attached to this account.
      </StatusPanel>
    );
  }
  if (state === "permission-denied") {
    return (
      <StatusPanel state="permission-denied" title="These deliveries belong to another account">
        A student can open only their own transcript deliveries.
      </StatusPanel>
    );
  }
  if (state === "error") {
    return (
      <StatusPanel state="error" title="Deliveries could not be loaded">
        {message ?? "Try again."}
      </StatusPanel>
    );
  }
  if (state === "incomplete") {
    return (
      <StatusPanel state="incomplete" title="Finish the account before tracking deliveries">
        Complete account setup, then return to transcript deliveries.
      </StatusPanel>
    );
  }
  if (state === "empty" || deliveries.length === 0) {
    return (
      <div className="intake-enter flex flex-col gap-4">
        <StatusPanel state="empty" title="No official deliveries yet">
          Unofficial upload remains the student path until an approved channel delivers a transcript.
        </StatusPanel>
      </div>
    );
  }

  return (
    <div className="intake-enter flex flex-col gap-4">
      <div className="max-w-full overflow-x-auto">
        <CardHeader />
      </div>
      {state === "success" || deliveries.some((item) => item.documentKind === "official") ? (
        <StatusPanel state="success" title="A transcript delivery is on file">
          Official and unofficial documents stay labeled separately.
        </StatusPanel>
      ) : null}
      {state === "quarantine" ? (
        <StatusPanel state="error" title="A delivery is still unresolved">
          Unmatched items stay quarantined and do not appear as official records.
        </StatusPanel>
      ) : null}
      <ul className="flex flex-col gap-2">
        {deliveries.map((item) => (
          <li key={item.id} className="rounded-fu-lg border border-fu-line bg-fu-surface p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-fu-ink">
              <Icon name="invoice" size={16} />
              {item.subject}
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <FieldInput
                label="Document kind"
                value={item.documentKind === "official" && item.officialProven ? "Official" : "Unofficial"}
              />
              <FieldInput label="Institution" value={item.institutionName} />
            </div>
            <p className="mt-2 text-sm text-fu-muted">{item.attachmentName}</p>
          </li>
        ))}
      </ul>
      {history.length > 0 ? (
        <section aria-labelledby="delivery-history">
          <h2 id="delivery-history" className="text-base font-medium text-fu-ink">
            Provenance history
          </h2>
          <ol className="mt-2 flex flex-col gap-2">
            {history.map((event) => (
              <li key={event.id} className="text-sm text-fu-body">
                <span className="font-medium text-fu-ink">{event.action}</span>
                <span className="block">{event.detail}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {notifications.length > 0 ? (
        <section aria-labelledby="delivery-notices">
          <h2 id="delivery-notices" className="text-base font-medium text-fu-ink">
            In-app notices
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {notifications.map((notice) => (
              <li key={notice.id} className="text-sm text-fu-body">
                {notice.title}. {notice.body}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
