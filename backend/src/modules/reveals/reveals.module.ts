import { Module } from '@nestjs/common';
import { RevealsController } from './controllers/reveals.controller.js';
import { RevealClosingService } from './services/reveal-closing.service.js';
import { RevealRequestsService } from './services/reveal-requests.service.js';
import { RevealVotesService } from './services/reveal-votes.service.js';

@Module({
  controllers: [RevealsController],
  providers: [RevealClosingService, RevealRequestsService, RevealVotesService],
  exports: [RevealClosingService],
})
export class RevealsModule {}
