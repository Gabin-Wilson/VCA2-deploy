import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

const CONTROL =
  "w-full rounded-md border border-border-strong bg-card px-3 text-base text-foreground " +
  "placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-1 " +
  "focus-visible:outline-primary disabled:opacity-50";

function withClass(base: string, extra?: string): string {
  return extra ? `${base} ${extra}` : base;
}

/** Single-line text field, 48px tall at least. */
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={withClass(`${CONTROL} min-h-12`, className)} {...props} />;
}

/** Multi-line text field. */
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={withClass(`${CONTROL} min-h-24 py-2`, className)} {...props} />;
}

/** Native select, 48px tall at least. */
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={withClass(`${CONTROL} min-h-12`, className)} {...props} />;
}

/** Props of {@link Field}. */
export interface FieldProps {
  /** Visible label. */
  label: string;
  /** Id of the control the label points to. */
  htmlFor: string;
  /** Short help shown under the control. */
  hint?: string;
  children: ReactNode;
}

/** Label, control and optional hint stacked together. */
export function Field({ label, htmlFor, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-bold">
        {label}
      </label>
      {children}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
