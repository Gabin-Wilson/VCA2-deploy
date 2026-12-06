import { Illustration } from "../illustration";

/** Default flat illustration, used when the subject is missing or unknown. */
export function FallbackIllustration() {
  return (
    <Illustration>
      <circle cx="46" cy="44" r="26" className="fill-answer-a" />
      <rect x="84" y="20" width="52" height="52" rx="4" className="fill-answer-b" />
      <polygon points="46,106 82,70 118,106" className="fill-answer-c" />
      <circle cx="132" cy="94" r="12" className="fill-answer-d" />
    </Illustration>
  );
}
