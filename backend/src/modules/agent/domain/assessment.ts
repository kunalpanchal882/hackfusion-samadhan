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
    }),
  ),
});
export type Assessment = z.infer<typeof assessmentSchema>;
type Level = z.infer<typeof level>;

const LEVELS = level.options;

/** The model can raise a priority. It can never lower one that the policy set. */
export const highestPriority = (...levels: Level[]): Level =>
  LEVELS[Math.max(...levels.map((item) => LEVELS.indexOf(item)))];

export const draftReplySchema = z.object({
  answerable: z.boolean(),
  reply: z.string(),
});
