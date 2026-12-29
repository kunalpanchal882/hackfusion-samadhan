import type { User } from '@hackfusion/shared';
import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma, type User as UserRecord } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './create-user.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<User[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return users.map(toUser);
  }

  async create({ email, name }: CreateUserDto): Promise<User> {
    try {
      return toUser(await this.prisma.user.create({ data: { email, name } }));
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A user with this email already exists');
      }
      throw error;
    }
  }
}

function toUser({ id, email, name, createdAt }: UserRecord): User {
  return { id, email, name, createdAt: createdAt.toISOString() };
}
