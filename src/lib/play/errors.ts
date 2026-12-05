/** HTTP statuses the play API answers with on a handled failure. */
export type PlayErrorStatus = 400 | 401 | 404 | 409;

/**
 * A failure the student can understand and that maps to an HTTP status. The
 * message is in French and safe to show; internal details never go in it.
 */
export class PlayError extends Error {
  readonly status: PlayErrorStatus;

  constructor(status: PlayErrorStatus, message: string) {
    super(message);
    this.name = "PlayError";
    this.status = status;
  }
}
