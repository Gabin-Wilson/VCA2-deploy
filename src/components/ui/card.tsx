import type { HTMLAttributes } from "react";

/** A flat bordered surface that groups related content. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const base = "rounded-md border border-border bg-card p-4 sm:p-6";
  return <div className={className ? `${base} ${className}` : base} {...props} />;
}
