"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { TranscriptDeliveryTracker } from "@/modules/admissions/transcript-intake/TranscriptDeliveryTracker";

export function DeliveriesScreen() {
  const deliveries = useQuery(api.transcripts.ownDeliveries);
  if (deliveries === undefined) return <TranscriptDeliveryTracker state="loading" />;
  if (deliveries.status === "unauthenticated") return <TranscriptDeliveryTracker state="permission-denied" />;
  if (deliveries.status === "incomplete") return <TranscriptDeliveryTracker state="incomplete" />;
  if (deliveries.status === "permission-denied") return <TranscriptDeliveryTracker state="permission-denied" />;
  return (
    <TranscriptDeliveryTracker
      state={deliveries.deliveries.length === 0 ? "empty" : "ready"}
      deliveries={deliveries.deliveries}
      history={deliveries.history}
      notifications={deliveries.notifications}
    />
  );
}
