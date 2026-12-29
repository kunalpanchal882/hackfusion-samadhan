import {
  type CreateStaffResponse,
  createStaffSchema,
  type ListUsersQuery,
  listUsersSchema,
  type Page,
  updateStaffSchema,
  type User,
} from '@hackfusion/shared';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { z } from 'zod';
import { type Actor, CurrentActor, Roles } from '../auth/actor.js';
import { AdminUsersService } from './admin-users.service.js';

@Roles('ADMIN')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  list(
    @Query({ schema: listUsersSchema }) query: ListUsersQuery,
  ): Promise<Page<User>> {
    return this.users.list(query);
  }

  @Post()
  create(
    @CurrentActor() actor: Actor,
    @Body({ schema: createStaffSchema })
    body: z.output<typeof createStaffSchema>,
  ): Promise<CreateStaffResponse> {
    return this.users.create(actor, body);
  }

  @Patch(':id')
  update(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: updateStaffSchema })
    body: z.output<typeof updateStaffSchema>,
  ): Promise<User> {
    return this.users.update(actor, id, body);
  }
}
