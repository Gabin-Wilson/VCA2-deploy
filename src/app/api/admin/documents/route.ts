import {
  createUploadRequestSchema,
  deleteDocumentRequestSchema,
  registerDocumentRequestSchema,
} from "@/lib/generation/api";
import { createDocumentUpload, deleteDocument, registerDocument } from "@/lib/generation/service";

import { handleAdminRequest } from "../admin-route";

/** Creates a signed upload URL for a new course document. */
export async function POST(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    createUploadRequestSchema,
    (course, body) => createDocumentUpload(course.id, body),
    "Document upload URL",
  );
}

/** Records a document once the browser has uploaded it. */
export async function PUT(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    registerDocumentRequestSchema,
    async (course, body) => ({ document: await registerDocument(course.id, body) }),
    "Document registration",
  );
}

/** Deletes a course document and its stored file. */
export async function DELETE(request: Request): Promise<Response> {
  return handleAdminRequest(
    request,
    deleteDocumentRequestSchema,
    (course, body) => deleteDocument(course.id, body.documentId),
    "Document deletion",
  );
}
