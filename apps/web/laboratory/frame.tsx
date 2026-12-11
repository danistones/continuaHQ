import type { ReactNode } from "react";

export function Frame({ children, width }: { children: ReactNode; width?: number }) {
  return (
    <div className="min-h-screen bg-fu-page p-6 text-fu-body" style={width ? { maxWidth: width } : undefined}>
      {children}
    </div>
  );
}
