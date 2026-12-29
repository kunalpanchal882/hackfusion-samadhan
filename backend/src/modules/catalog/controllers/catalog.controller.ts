import { setThresholdSchema } from '@hackfusion/shared';
import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import type { z } from 'zod';
import {
  type Actor,
  CurrentActor,
  Public,
  Roles,
} from '../../auth/decorators/actor.js';
import { CatalogService } from '../services/catalog.service.js';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  /** Public, because guests fill in the complaint form too. */
  @Public()
  @Get('categories')
  categories() {
    return this.catalog.categories();
  }

  @Public()
  @Get('talukas')
  talukas() {
    return this.catalog.talukas();
  }

  @Public()
  @Get('departments')
  departments() {
    return this.catalog.departments();
  }

  @Roles('ADMIN')
  @Get('admin/categories')
  settings() {
    return this.catalog.settings();
  }

  @Roles('ADMIN')
  @Patch('admin/categories/:id')
  setThreshold(
    @CurrentActor() actor: Actor,
    @Param('id') id: string,
    @Body({ schema: setThresholdSchema })
    body: z.output<typeof setThresholdSchema>,
  ) {
    return this.catalog.setThreshold(actor, id, body);
  }
}
