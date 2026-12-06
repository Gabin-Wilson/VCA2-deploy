import {
  coverDeleteRequestSchema,
  coverRegisterRequestSchema,
  coverUploadRequestSchema,
} from "@/lib/library/cover";
import { createCoverUpload, deleteCover, registerCover } from "@/lib/library/covers";

import { handleAdminRequest } from "../admin-route";

/** Creates a signed upload URL for a new cover image of the course. */
export async function POST(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    coverUploadRequestSchema,
    (course, body) => createCoverUpload(course.id, body.mimeType),
    "Cover upload URL",
  );
}

/** Makes an uploaded image the cover of the course. */
export async function PUT(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    coverRegisterRequestSchema,
    (course, body) => registerCover(course, body.path),
    "Cover registration",
  );
}

/** Removes the cover of the course. */
export async function DELETE(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    coverDeleteRequestSchema,
    (course) => deleteCover(course),
    "Cover deletion",
  );
}
