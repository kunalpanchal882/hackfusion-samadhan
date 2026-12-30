import { z } from 'zod';

const level = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

/** Optional values are nullable, because strict structured output needs every field present. */
export const assessmentSchema = z.object({
  summary: z.string(),
  problem: z.string(),
  sentiment: z.enum(['CALM', 'WORRIED', 'UPSET', 'ANGRY']),
  severity: level,
  urgency: level,
  categoryFits: z.boolean(),
  betterCategoryId: z.string().nullable(),
  confidence: z.number(),
  sensitive: z.boolean(),
  needsSiteVisit: z.boolean(),
  embeddedInstructions: z.boolean(),
  otherWork: z.array(
    z.object({
      categoryId: z.string(),
      title: z.string(),
      waitsForMain: z.boolean(),
      priority: level,
      reason: z.string(),
    }),
  ),
});
export type Assessment = z.infer<typeof assessmentSchema>;

export const draftReplySchema = z.object({
  answerable: z.boolean(),
  reply: z.string(),
});
