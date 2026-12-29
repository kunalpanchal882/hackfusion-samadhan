import { Injectable } from '@nestjs/common';
import { URGENT_DRAFT_REASON } from '../../../constants/cases.js';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import { activeStaff, citizenOf } from '../../case-core/assignment.js';
import { notify } from '../../case-core/case-events.js';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';

@Injectable()
export class UrgentDraftsService {
  /**
   * Tells the responsible department, once, that someone started a very urgent complaint and did
   * not send it. Staff learn only the taluka: the citizen has not agreed to share the rest.
   */
  async alert(
    tx: Prisma.TransactionClient,
    rules: PolicyRules,
    item: Grievance,
    now: Date,
  ): Promise<boolean> {
    if (item.status !== 'DRAFT' || item.attentionFlaggedAt) return false;
    const policy = rules.find(item.categoryId!, item.taluka);
    if (!policy) return false;
    await tx.grievance.update({
      where: { id: item.id },
      data: { attentionFlaggedAt: now, attentionReason: URGENT_DRAFT_REASON },
    });

    const supervisors = await activeStaff(
      tx,
      'SUPERVISOR',
      policy.departmentId,
    );
    const staff =
      supervisors.length > 0
        ? supervisors
        : await activeStaff(tx, 'SENIOR_OFFICER');
    await notify(
      tx,
      staff.map(({ id }) => id),
      {
        topic: 'draft.very-urgent',
        key: item.id,
        variables: { taluka: item.taluka },
      },
    );
    const citizenId = await citizenOf(tx, item.id);
    if (citizenId) {
      await notify(tx, [citizenId], {
        topic: 'reminder.draft',
        key: `urgent:${item.id}`,
        grievanceId: item.id,
      });
    }
    return true;
  }
}
