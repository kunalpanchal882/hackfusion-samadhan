import type { Topic } from '../../../constants/notifications/topics.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Grievance, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Actor } from '../../auth/decorators/actor.js';
import { citizenOf } from '../../case-core/assignment.js';
import { assertCaseVisible } from '../../case-core/case-access.js';
import { notify, recordAudit } from '../../case-core/case-events.js';
import { lockCase } from '../../case-core/case-lock.js';
import { isFinished } from '../../case-core/case-status.js';
import { ClockService } from '../../clock/services/clock.service.js';
import type { PolicyRules } from '../../policy/domain/policy-rules.js';
import { PolicyService } from '../../policy/services/policy.service.js';
import { isStaff, type Viewer, visibleCases } from '../decorators/viewer.js';

type Tx = Prisma.TransactionClient;

/** The one way to change a case: check access, lock, reload, then apply in one transaction. */
@Injectable()
export class CaseChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly clock: ClockService,
  ) {}

  /** For the citizen or guest who owns the case. */
  async asOwner(
    viewer: Viewer,
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    if (isStaff(viewer)) throw new NotFoundException('Case not found');
    await assertCaseVisible(this.prisma, id, visibleCases(viewer));
    await this.change(id, apply);
  }

  /** For the lead department, and for a senior officer on any case. */
  async asLead(
    actor: Actor,
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    await assertCaseVisible(this.prisma, id, visibleCases({ actor }));
    await this.change(id, async (tx, rules, item) => {
      if (
        actor.role !== 'SENIOR_OFFICER' &&
        item.departmentId !== actor.departmentId
      ) {
        throw new ForbiddenException('Another department leads this case');
      }
      if (
        actor.role === 'OFFICER' &&
        item.assigneeId &&
        item.assigneeId !== actor.userId
      ) {
        throw new ForbiddenException('This case is assigned to someone else');
      }
      if (isFinished(item.status)) {
        throw new ConflictException('This case is not open');
      }
      await apply(tx, rules, item);
    });
  }

  /** For background work. The caller must check everything it relies on. */
  async bySystem(
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    await this.change(id, apply);
  }

  async notifyCitizen(
    tx: Tx,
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

  audit(
    tx: Tx,
    actor: Actor,
    action: string,
    grievanceId: string,
    metadata: Prisma.InputJsonObject = {},
  ) {
    return recordAudit(tx, {
      actor,
      action,
      entityType: 'Grievance',
      entityId: grievanceId,
      grievanceId,
      metadata,
      now: this.clock.now(),
    });
  }

  private async change(
    id: string,
    apply: (tx: Tx, rules: PolicyRules, item: Grievance) => Promise<void>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      // Same order everywhere: policy lock first, then the case.
      const rules = await this.policy.activeRules(tx);
      await lockCase(tx, id);
      await apply(
        tx,
        rules,
        await tx.grievance.findUniqueOrThrow({ where: { id } }),
      );
    });
  }
}
