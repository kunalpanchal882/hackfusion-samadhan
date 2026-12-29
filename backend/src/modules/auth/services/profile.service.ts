import type { updateProfileSchema, User } from '@hackfusion/shared';
import { Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { toUser } from '../mappers/user.mapper.js';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<User> {
    return toUser(
      await this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    );
  }

  async update(
    userId: string,
    { name, language }: z.output<typeof updateProfileSchema>,
  ): Promise<User> {
    return toUser(
      await this.prisma.user.update({
        where: { id: userId },
        data: { name, language },
      }),
    );
  }
}
