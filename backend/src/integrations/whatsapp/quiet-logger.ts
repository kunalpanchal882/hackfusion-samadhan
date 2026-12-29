import type { ILogger } from 'baileys/lib/Utils/logger.js';

const ignore = () => undefined;

/** Baileys logs message content and phone numbers, so nothing it logs is kept. */
export const quietLogger: ILogger = {
  level: 'silent',
  child: () => quietLogger,
  trace: ignore,
  debug: ignore,
  info: ignore,
  warn: ignore,
  error: ignore,
};
