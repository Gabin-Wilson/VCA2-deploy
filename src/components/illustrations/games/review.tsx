import { Illustration } from "../illustration";

/** Review of mistakes: an open book with a circular retry arrow above it. */
export function ReviewIllustration() {
  return (
    <Illustration>
      <path d="M22 62 H78 V108 H22Z" strokeWidth="2" className="fill-card stroke-border-strong" />
      <path d="M82 62 H138 V108 H82Z" strokeWidth="2" className="fill-card stroke-border-strong" />
      <rect x="22" y="104" width="116" height="6" rx="2" className="fill-primary" />
      <rect x="32" y="74" width="36" height="4" rx="1" className="fill-border-strong" />
      <rect x="32" y="84" width="30" height="4" rx="1" className="fill-border-strong" />
      <rect x="92" y="74" width="36" height="4" rx="1" className="fill-border-strong" />
      <rect x="92" y="84" width="24" height="4" rx="1" className="fill-border-strong" />
      <circle cx="80" cy="34" r="22" className="fill-primary" />
      <circle cx="80" cy="34" r="12" className="fill-primary-soft" />
      <rect x="80" y="10" width="26" height="24" className="fill-primary-soft" />
      <path d="M96 14 L112 30 L92 34Z" className="fill-primary" />
    </Illustration>
  );
}
