/** The API refuses larger files. Checked first, so nobody waits for a useless upload. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
