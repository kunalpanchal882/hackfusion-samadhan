import { Module } from '@nestjs/common';
import { CatalogController } from './controllers/catalog.controller.js';
import { OversightController } from './controllers/oversight.controller.js';
import { CatalogService } from './services/catalog.service.js';
import { OversightService } from './services/oversight.service.js';

@Module({
  controllers: [CatalogController, OversightController],
  providers: [CatalogService, OversightService],
})
export class CatalogModule {}
