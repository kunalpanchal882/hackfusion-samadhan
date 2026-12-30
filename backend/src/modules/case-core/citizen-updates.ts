import type { Topic } from '../../constants/notifications/topics.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { citizenOf } from './assignment.js';
import { notify } from './case-events.js';

/** Tells the citizen about one change of their case. A guest has no inbox, so nothing is sent. */
export async function notifyCitizen(
  tx: Prisma.TransactionClient,
  grievanceId: string,
  topic: Topic,
  key: string,
  variables?: Prisma.InputJsonObject,
) {
  const citizenId = await citizenOf(tx, grievanceId);
  if (citizenId) {
    await notify(tx, [citizenId], { topic, key, grievanceId, variables });
  }
}
