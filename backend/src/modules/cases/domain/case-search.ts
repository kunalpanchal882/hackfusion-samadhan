import type { Prisma } from '../../../generated/prisma/client.js';

/** Finds cases by number, place, kind of problem or words of an unprotected complaint. */
export function matching(search: string): Prisma.GrievanceWhereInput {
  const text = { contains: search, mode: 'insensitive' } as const;
  return {
    OR: [
      { reference: text },
      { taluka: text },
      { locality: text },
      { category: { OR: [{ category: text }, { subcategory: text }] } },
      // A match would reveal words of a protected complaint.
      { description: text, sensitive: false, identityHiding: false },
    ],
  };
}
