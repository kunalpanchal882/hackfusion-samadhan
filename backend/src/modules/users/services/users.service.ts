import type {
  CreateStaffResponse,
  createStaffSchema,
  ListUsersQuery,
  Page,
  updateStaffSchema,
  User,
  UserRole,
} from '@hackfusion/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { z } from 'zod';
import type { Actor } from '../../auth/decorators/actor.js';
import { SessionsService } from '../../auth/services/sessions.service.js';
import { StaffAuthService } from '../../auth/services/staff-auth.service.js';
import { toUser } from '../../auth/mappers/user.mapper.js';
import { isPrismaError } from '../../../common/errors.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionsService,
    private readonly staffAuth: StaffAuthService,
  ) {}

  async list({
    role,
    departmentId,
    search,
    cursor,
    limit,
  }: ListUsersQuery): Promise<Page<User>> {
    const users = await this.prisma.user.findMany({
      where: {
        role,
        departmentId,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const items = users.slice(0, limit);
    return {
      items: items.map(toUser),
      nextCursor: users.length > limit ? items[items.length - 1].id : null,
    };
  }

  async create(
    actor: Actor,
    input: z.output<typeof createStaffSchema>,
  ): Promise<CreateStaffResponse> {
    assertDepartment(input.role, input.departmentId);
    const user = await this.prisma
      .$transaction(async (tx) => {
        const created = await tx.user.create({ data: input });
        await audit(tx, actor, 'STAFF_CREATED', created.id, {
          role: input.role,
          departmentId: input.departmentId,
        });
        return created;
      })
      .catch(rethrowConflict);

    try {
      await this.staffAuth.sendPasswordLink(user, 'invite');
      return { user: toUser(user), inviteSent: true };
    } catch (error) {
      this.logger.error(`Staff invite not sent: ${String(error)}`);
      return { user: toUser(user), inviteSent: false };
    }
  }

  async update(
    actor: Actor,
    id: string,
    { disabled, ...changes }: z.output<typeof updateStaffSchema>,
  ): Promise<User> {
    const current = await this.prisma.user.findUnique({ where: { id } });
    if (!current || current.role === 'CITIZEN') {
      throw new NotFoundException('Staff account not found');
    }
    // Prevents an admin from locking everyone out by accident.
    if (id === actor.userId && (disabled || changes.role)) {
      throw new BadRequestException(
        'Ask another admin to change your role or disable your account',
      );
    }
    assertDepartment(
      changes.role ?? current.role,
      changes.departmentId === undefined
        ? current.departmentId
        : changes.departmentId,
    );

    const updated = await this.prisma
      .$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id },
          data: {
            ...changes,
            ...(disabled !== undefined && {
              disabledAt: disabled ? (current.disabledAt ?? new Date()) : null,
            }),
          },
        });
        if (disabled) await this.sessions.revokeAll(id, tx);
        await audit(tx, actor, 'STAFF_UPDATED', id, { ...changes, disabled });
        return user;
      })
      .catch(rethrowConflict);
    return toUser(updated);
  }
}

function assertDepartment(role: UserRole, departmentId: string | null) {
  const needsDepartment = role === 'OFFICER' || role === 'SUPERVISOR';
  if (needsDepartment !== (departmentId !== null)) {
    throw new BadRequestException(
      needsDepartment
        ? 'Choose a department for this role'
        : 'Senior officers and admins do not belong to a department',
    );
  }
}

function rethrowConflict(error: unknown): never {
  if (isPrismaError(error, 'P2002')) {
    throw new ConflictException('An account with this email already exists');
  }
  if (isPrismaError(error, 'P2003')) {
    throw new ConflictException(
      'The department does not exist, or this person still has assigned cases there',
    );
  }
  throw error;
}

function audit(
  tx: Prisma.TransactionClient,
  actor: Actor,
  action: string,
  entityId: string,
  metadata: Prisma.InputJsonObject,
) {
  return tx.auditLog.create({
    data: {
      actor: 'HUMAN_OFFICER',
      userId: actor.userId,
      action,
      entityType: 'User',
      entityId,
      summary: `${action} by an admin`,
      metadata,
    },
  });
}
