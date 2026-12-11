"use client";

import type { InputHTMLAttributes } from "react";
import { Button } from "@ingot/button";
import { Input } from "@ingot/input";

export function AuthField({
  id,
  label,
  className,
  ...props
}: { id: string; label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <Input id={id} label={label} className={className ?? "w-full"} {...props} />;
}

export function AuthButton({
  children,
  disabled,
  type = "submit",
  onClick,
}: {
  children: string;
  disabled?: boolean;
  type?: "submit" | "button";
  onClick?: () => void;
}) {
  return (
    <Button type={type} disabled={disabled} onClick={onClick} variant="accent" className="w-full">
      {children}
    </Button>
  );
}
