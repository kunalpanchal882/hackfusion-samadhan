import { Module } from '@nestjs/common';
import { InsightsController } from './controllers/insights.controller.js';
import { MapService } from './services/map.service.js';
import { ReportsService } from './services/reports.service.js';

@Module({
  controllers: [InsightsController],
  providers: [MapService, ReportsService],
})
export class InsightsModule {}
