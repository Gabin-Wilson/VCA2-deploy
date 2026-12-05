/**
 * Error raised by document handling and question generation when the cause
 * can be told to the teacher. Its message is in French, free of secrets and
 * internal details, so routes may return it as is; the technical cause, if
 * any, stays in `cause` for the server logs.
 */
export class GenerationError extends Error {
  /**
   * @param message - User-facing message, in French.
   * @param status - HTTP status the route should answer with.
   * @param cause - Underlying error, logged on the server only.
   */
  constructor(
    message: string,
    public readonly status: number = 400,
    cause?: unknown,
  ) {
    super(message, { cause });
    this.name = "GenerationError";
  }
}
