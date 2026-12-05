import type { ButtonHTMLAttributes } from "react";

/** Visual style of a button. */
export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

/** Size of a button. Both keep a touch target of at least 44px. */
export type ButtonSize = "md" | "lg";

/** Options of {@link buttonClasses}. */
export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretches the button to the width of its container. */
  fullWidth?: boolean;
}

// Flat design: solid fills, 4px corners, no shadow; hover and press only shift the colour.
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-md font-bold transition-colors duration-150 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-strong active:bg-primary-strong",
  secondary: "border border-border-strong bg-card text-foreground hover:bg-muted",
  danger: "bg-danger text-on-danger hover:opacity-90",
  ghost: "text-foreground hover:bg-muted",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-base",
  lg: "min-h-14 px-6 text-lg",
};

/**
 * Returns the Tailwind classes of a button, so a link (`<Link>` or `<a>`) can
 * look like a button without nesting a button inside it.
 */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: ButtonStyleOptions = {}): string {
  return [BASE, VARIANTS[variant], SIZES[size], fullWidth ? "w-full" : ""]
    .filter(Boolean)
    .join(" ");
}

/** Props of {@link Button}: native button attributes plus the style options. */
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleOptions;

/**
 * A button with large touch target. Defaults to `type="button"` so it never
 * submits a form by accident; pass `type="submit"` to submit.
 */
export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = buttonClasses({ variant, size, fullWidth });
  return (
    <button type={type} className={className ? `${classes} ${className}` : classes} {...props} />
  );
}
