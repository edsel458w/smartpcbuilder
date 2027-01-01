import type { ReactNode } from "react";

const VARIANTS = {
  default: "border-border bg-surface",
  neutral: "border-border bg-surface-muted",
  selected: "border-link bg-surface ring-1 ring-link",
};

export function Card({
  variant = "default",
  children,
}: {
  variant?: keyof typeof VARIANTS;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-card border p-4 sm:p-5 ${VARIANTS[variant]}`}>
      {children}
    </div>
  );
}
