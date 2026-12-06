import type { ReactElement, ReactNode } from "react";

/** A flat illustration: a component without props that returns an `Illustration`. */
export type IllustrationComponent = () => ReactElement;

/**
 * Shared frame of the flat illustrations: a 160 x 120 SVG with a rounded,
 * tinted background. Decorative only, so hidden from assistive technologies.
 * No shadow or gradient (ADR 0011): depth comes from flat layers and from
 * `opacity` on the theme colours.
 *
 * @param props.className - Extra classes for the `svg` element (size, colour).
 * @param props.background - Fill class of the background (a soft tint of the theme).
 * @param props.dark - Draws with the dark tokens whatever the site theme (night scenes).
 * @param props.children - The shapes drawn over the background.
 */
export function Illustration({
  className,
  background = "fill-muted",
  dark = false,
  children,
}: {
  className?: string;
  background?: string;
  dark?: boolean;
  children?: ReactNode;
}): ReactElement {
  return (
    <svg
      viewBox="0 0 160 120"
      aria-hidden="true"
      focusable="false"
      className={className}
      data-theme={dark ? "dark" : undefined}
    >
      <rect width="160" height="120" rx="4" className={background} />
      {children}
    </svg>
  );
}

/**
 * A four-branch sparkle, the decorative accent shared by the illustrations.
 *
 * @param props.x - Centre, horizontally.
 * @param props.y - Centre, vertically.
 * @param props.size - Half the width of the sparkle.
 * @param props.className - Fill class (defaults to the accent colour).
 */
export function Sparkle({
  x,
  y,
  size,
  className = "fill-accent",
}: {
  x: number;
  y: number;
  size: number;
  className?: string;
}): ReactElement {
  return (
    <path
      d={`M${x} ${y - size} Q${x} ${y} ${x + size} ${y} Q${x} ${y} ${x} ${y + size} Q${x} ${y} ${x - size} ${y} Q${x} ${y} ${x} ${y - size} Z`}
      className={className}
    />
  );
}

/**
 * A large soft disc behind the main object of an illustration, giving the
 * scene a focal point.
 */
export function Halo({
  cx = 80,
  cy = 60,
  r = 46,
  className = "fill-card",
}: {
  cx?: number;
  cy?: number;
  r?: number;
  className?: string;
}): ReactElement {
  return <circle cx={cx} cy={cy} r={r} className={`${className} opacity-70`} />;
}
