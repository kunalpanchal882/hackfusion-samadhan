import { z } from "zod";

/** The secret in a private link sent on WhatsApp. */
export const continueLinkSchema = z.object({ token: z.string().min(20).max(100) });
