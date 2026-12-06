import type { ReactElement, ReactNode } from "react";

/** A flat illustration: a component without props that returns an `Illustration`. */
export type IllustrationComponent = () => ReactElement;

/**
 * Shared frame of the flat illustrations: a 160 x 120 SVG with a rounded
 * background. Decorative only, so hidden from assistive technologies. No
 * shadow or gradient (ADR 0011).
 *
 * @param props.className - Extra classes for the `svg` element (size, colour).
 * @param props.children - The shapes drawn over the background.
 */
export function Illustration({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}): ReactElement {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" focusable="false" className={className}>
      <rect width="160" height="120" rx="4" className="fill-muted" />
      {children}
    </svg>
  );
}
