import { Module } from '@nestjs/common';
import { HotspotsController } from './controllers/hotspots.controller.js';
import { HotspotScanService } from './services/hotspot-scan.service.js';
import { HotspotsService } from './services/hotspots.service.js';
import { ReportHistoryService } from './services/report-history.service.js';

@Module({
  controllers: [HotspotsController],
  providers: [HotspotScanService, HotspotsService, ReportHistoryService],
})
export class HotspotsModule {}
