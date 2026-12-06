import { Illustration } from "../illustration";

const HEART = "M0 6 C-8 -2 -2 -10 0 -4 C2 -10 8 -2 0 6Z";

/** Survival: three lives as hearts, the last one lost, above a path of answers. */
export function SurvivalIllustration() {
  return (
    <Illustration>
      <g transform="translate(44 40) scale(3)" className="fill-danger">
        <path d={HEART} />
      </g>
      <g transform="translate(80 40) scale(3)" className="fill-danger">
        <path d={HEART} />
      </g>
      <g transform="translate(116 40) scale(3)" className="fill-border-strong">
        <path d={HEART} />
      </g>
      <rect x="10" y="74" width="140" height="4" rx="2" className="fill-border" />
      <rect x="14" y="88" width="40" height="22" rx="4" className="fill-success" />
      <rect x="60" y="88" width="40" height="22" rx="4" className="fill-success" />
      <rect x="106" y="88" width="40" height="22" rx="4" className="fill-danger-soft" />
      <rect x="116" y="96" width="20" height="6" rx="2" className="fill-danger" />
      <circle cx="34" cy="99" r="4" className="fill-card" />
      <circle cx="80" cy="99" r="4" className="fill-card" />
    </Illustration>
  );
}
