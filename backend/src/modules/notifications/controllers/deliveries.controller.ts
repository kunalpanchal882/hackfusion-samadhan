import { listDeliveriesSchema } from '@hackfusion/shared';
import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import type { z } from 'zod';
import { Roles } from '../../auth/decorators/actor.js';
import { DeliveryAdminService } from '../services/delivery-admin.service.js';

@Roles('ADMIN')
@Controller('admin/deliveries')
export class DeliveriesController {
  constructor(private readonly deliveries: DeliveryAdminService) {}

  @Get()
  list(
    @Query({ schema: listDeliveriesSchema })
    query: z.output<typeof listDeliveriesSchema>,
  ) {
    return this.deliveries.list(query);
  }

  @HttpCode(204)
  @Post(':id/retry')
  retry(@Param('id') id: string) {
    return this.deliveries.retry(id);
  }
}
