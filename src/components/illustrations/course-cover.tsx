import { getPublicConfig } from "@/lib/config/public";
import { coverPublicUrl } from "@/lib/library/cover";

import { SubjectIllustration } from "./subject-illustration";

/** Props of {@link CourseCover}. */
export interface CourseCoverProps {
  /** Path of the cover image in the course-covers bucket, if the owner chose one. */
  coverPath?: string | null;
  /** Subject key of the course, for the illustration shown without a cover. */
  subject: string | null;
  /** A local image to show instead (the preview of a file being chosen). */
  previewUrl?: string | null;
  /** Width classes of the frame (the height follows the 4:3 ratio). */
  className?: string;
}

/**
 * Picture of a course on its cards: the cover image chosen by its owner, or
 * else the flat illustration of its subject. Always a 4:3 frame, so cards keep
 * the same shape with or without a cover. Decorative: the title is next to it.
 */
export function CourseCover({
  coverPath,
  subject,
  previewUrl,
  className = "w-full",
}: CourseCoverProps) {
  const url = previewUrl ?? coverPublicUrl(getPublicConfig().NEXT_PUBLIC_SUPABASE_URL, coverPath);
  if (!url) return <SubjectIllustration subject={subject} className={className} />;
  return (
    <div className={`aspect-[4/3] overflow-hidden rounded-md bg-muted ${className}`}>
      {/* A user image from the public bucket or a local preview: next/image would need
          the Supabase host in the config and adds nothing for a single small image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="size-full object-cover" />
    </div>
  );
}
