import type { Prisma } from '../../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

/** Serializes changes to one ticket, so tasks and transfers cannot race. */
export const lockCase = (tx: Tx, grievanceId: string) =>
  tx.$queryRaw`SELECT 1 FROM "Grievance" WHERE id = ${grievanceId} FOR UPDATE`;
