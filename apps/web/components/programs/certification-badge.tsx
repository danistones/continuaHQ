import { Icon } from "@ingot/icons";

export function CertificationBadge({
  label,
  tone,
  reviewStatus,
  certificationStatus,
}: {
  label: string;
  tone: string;
  reviewStatus?: string;
  certificationStatus?: string;
}) {
  const certified = certificationStatus === "institution_certified" && tone !== "source";
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {certified ? (
        <span className="inline-flex items-center gap-1 rounded-fu-md bg-fu-positive-soft px-2 py-1 text-xs font-medium text-fu-positive-text">
          <Icon name="check" size={14} />
          {label}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-fu-md bg-fu-accent-soft px-2 py-1 text-xs font-medium text-fu-accent-text">
          <Icon name="invoice" size={14} />
          {label}
        </span>
      )}
      {reviewStatus === "source_reviewed" && certificationStatus !== "institution_certified" ? (
        <span className="text-xs text-fu-muted">Source review is not program certification.</span>
      ) : null}
      {tone === "simulated" ? (
        <span className="text-xs text-fu-warning-text">Simulated confirmation for demonstration.</span>
      ) : null}
    </span>
  );
}
