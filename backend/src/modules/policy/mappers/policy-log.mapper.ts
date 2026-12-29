import type {
  PolicyImportSummary,
  PolicyLog,
  PolicyProblem,
} from '@hackfusion/shared';
import type { PolicyImport } from '../../../generated/prisma/client.js';

type Entry = Pick<
  PolicyImport,
  'id' | 'versionId' | 'status' | 'errors' | 'summary' | 'createdAt'
> & { importedBy: { id: string; name: string | null } | null };

/** The import service is the only writer of the two JSON columns. */
export const toLogEntry = (entry: Entry): PolicyLog['imports'][number] => ({
  id: entry.id,
  versionId: entry.versionId,
  status: entry.status,
  errors: entry.errors as unknown as PolicyProblem[],
  summary:
    entry.status === 'ACTIVATED'
      ? (entry.summary as unknown as PolicyImportSummary)
      : null,
  createdAt: entry.createdAt.toISOString(),
  importedBy: entry.importedBy,
});
