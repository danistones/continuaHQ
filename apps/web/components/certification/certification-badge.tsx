import { Icon } from "@ingot/icons";
import type { BadgeView } from "./model";

export function CertificationBadge({ badge }: { badge: BadgeView }) {
  const icon = badge.shield ? "check" : badge.kind === "invalidated" ? "x" : badge.sourceReviewed ? "search" : "lock";
  return (
    <p
      className="cert-badge inline-flex max-w-full items-center gap-2 rounded-fu-md border border-fu-line bg-fu-surface px-3 py-2 text-sm font-medium text-fu-ink"
      data-kind={badge.kind}
      data-shield={badge.shield ? "true" : "false"}
    >
      <Icon name={icon} size={18} />
      <span>{badge.label}</span>
      {badge.kind === "certified" ? <span className="font-normal text-fu-body">Institution certified</span> : null}
      {badge.kind === "invalidated" && badge.sourceReviewed ? (
        <span className="font-normal text-fu-body">Source reviewed</span>
      ) : null}
      {badge.kind === "source-reviewed" ? (
        <span className="font-normal text-fu-body">Not institution certified</span>
      ) : null}
    </p>
  );
}
