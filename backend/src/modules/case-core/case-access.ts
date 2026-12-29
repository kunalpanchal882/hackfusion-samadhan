import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Actor } from '../auth/decorators/actor.js';

/** Which tickets a person may open. Any department with a task on the ticket can see it. */
export function caseScope(actor: Actor): Prisma.GrievanceWhereInput {
  switch (actor.role) {
    case 'CITIZEN':
      return { identity: { conversation: { citizenId: actor.userId } } };
    case 'OFFICER':
    case 'SUPERVISOR': {
      const departmentId = requireDepartment(actor);
      return {
        submittedAt: { not: null },
        OR: [{ departmentId }, { tasks: { some: { departmentId } } }],
      };
    }
    case 'SENIOR_OFFICER':
      return { submittedAt: { not: null } };
    case 'ADMIN':
      return { id: { in: [] } };
  }
}

export function requireDepartment(actor: Actor): string {
  if (!actor.departmentId) {
    throw new ForbiddenException('Your account has no department');
  }
  return actor.departmentId;
}

/** Answers 404, not 403, so nobody learns which case IDs exist. */
export async function assertCaseVisible(
  prisma: PrismaService,
  id: string,
  scope: Prisma.GrievanceWhereInput,
) {
  const found = await prisma.grievance.findFirst({
    where: { AND: [{ id }, scope] },
    select: { id: true },
  });
  if (!found) throw new NotFoundException('Case not found');
}
