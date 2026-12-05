import type { HTMLAttributes } from "react";

/** A bordered surface that groups related content. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const base = "rounded-xl border border-border bg-card p-4 sm:p-6";
  return <div className={className ? `${base} ${className}` : base} {...props} />;
}
