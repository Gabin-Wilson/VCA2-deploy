import { Illustration } from "../illustration";

/** Flat illustration for life and earth sciences: a leaf and a cell. */
export function SvtIllustration() {
  return (
    <Illustration>
      <path d="M20 96 C20 40 60 20 104 24 C108 70 76 100 20 96 Z" className="fill-success" />
      <path
        d="M22 94 L84 44"
        strokeWidth="4"
        strokeLinecap="round"
        className="stroke-success-soft"
        fill="none"
      />
      <circle cx="122" cy="82" r="26" className="fill-secondary" />
      <circle cx="122" cy="82" r="22" className="fill-card" />
      <circle cx="128" cy="76" r="9" className="fill-accent" />
      <circle cx="114" cy="92" r="4" className="fill-danger" />
    </Illustration>
  );
}
