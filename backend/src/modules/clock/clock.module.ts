import { Global, Module } from '@nestjs/common';
import { ClockController } from './controllers/clock.controller.js';
import { ClockService } from './services/clock.service.js';

@Global()
@Module({
  controllers: [ClockController],
  providers: [ClockService],
  exports: [ClockService],
})
export class ClockModule {}
