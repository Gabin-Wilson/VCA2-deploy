/** Settings for the public share code and the secret tokens. */

/** Characters allowed in a share code: no 0/O, 1/I/L, to avoid typing mistakes. */
export const SHARE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Length of a share code. */
export const SHARE_CODE_LENGTH = 8;

/** Random bytes in an admin or player token (256 bits). */
export const SECRET_TOKEN_BYTES = 32;
