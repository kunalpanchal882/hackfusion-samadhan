/** The API refuses larger files. Checked first, so nobody waits for a useless upload. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/** What the file picker offers. The API checks the content again. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/heic";
export const COMPLAINT_FILE_TYPES = `${PHOTO_TYPES},application/pdf,audio/*,video/mp4,video/webm,video/quicktime,video/3gpp`;

/** Browsers other than Safari cannot show HEIC, so those open as files. */
export const isShownAsPicture = (mimeType: string) =>
  mimeType.startsWith("image/") && mimeType !== "image/heic";
