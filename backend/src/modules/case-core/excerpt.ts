import type { Grievance } from '../../generated/prisma/client.js';

const LENGTH = 140;

/** The start of a complaint for lists. Nothing of a protected one, also not to its citizen. */
export function excerptOf({
  description,
  sensitive,
  identityHiding,
}: Pick<Grievance, 'description' | 'sensitive' | 'identityHiding'>):
  string | null {
  if (!description || sensitive || identityHiding) return null;
  const text = description.replace(/\s+/g, ' ').trim();
  return text.length > LENGTH ? `${text.slice(0, LENGTH).trimEnd()}…` : text;
}
