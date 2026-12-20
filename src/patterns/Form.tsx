import type { ReactNode } from "react";
import { Button, Icon } from "../ui";
import "./form.css";

/** A shared surface for a single task. The caller owns the form and its state. */
export function FormSurface({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="form-surface" data-ingot-surface="">
      <div className="form-body">{children}</div>
      {footer && <div className="form-foot">{footer}</div>}
    </section>
  );
}

export function FormIntro({
  title,
  children,
  level = 1,
}: {
  title: ReactNode;
  children: ReactNode;
  level?: 1 | 2 | 3;
}) {
  const Heading = level === 1 ? "h1" : level === 2 ? "h2" : "h3";
  return (
    <div className="form-intro">
      <Heading>{title}</Heading>
      <p>{children}</p>
    </div>
  );
}

export function FormAction({
  children,
  pending,
  disabled,
}: {
  children: ReactNode;
  pending?: string;
  disabled?: boolean;
}) {
  return (
    <Button
      type="submit"
      aria-live="polite"
      size="lg"
      className="form-action"
      disabled={disabled || !!pending}
      leading={
        pending && (
          <Icon name="Loader" className="motion-safe:animate-spin" size={18} />
        )
      }
    >
      {pending || children}
    </Button>
  );
}
